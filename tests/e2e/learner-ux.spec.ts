import { expect, test, type Page } from "@playwright/test";
import { learningEvidence, stepEvents } from "./learning-evidence";
import type { ExecutionResult } from "../../lib/contracts/runtime";

type UXAudit = { workers: number; executions: number; terminated: number; results: ExecutionResult[] };
type AuditWindow = Window & { uxAudit: UXAudit };
const canonical = "a=5\nb=10\nresult=a+b\nprint(result)\n";
const next = (page: Page) => page.getByRole("button", { name: "Next Step", exact: true });
const replay = (page: Page) => page.getByTestId("debug-replay");
async function source(page: Page) { return page.evaluate(async () => { const url = "/vendor/monaco/editor.js", m = await import(url) as typeof import("monaco-editor"); return m.editor.getEditors()[0].getModel()!.getValue(); }); }
async function fixture(page: Page, code: string) { await page.evaluate(async (code) => { const url = "/vendor/monaco/editor.js", m = await import(url) as typeof import("monaco-editor"), e = m.editor.getEditors()[0]; e.getModel()!.setValue(code); e.setSelection(new m.Selection(1, 1, 1, 1)); }, code); }
async function audit(page: Page) { return page.evaluate(() => (window as unknown as AuditWindow).uxAudit); }
async function run(page: Page, code = canonical, status = "finished") { await fixture(page, code); await page.getByRole("button", { name: "Run", exact: true }).click(); await expect(page.getByTestId("runtime-state")).toHaveText(status, { timeout: 70_000 }); }
async function step(page: Page, code = canonical) { await fixture(page, code); await page.getByRole("button", { name: "Step Through", exact: true }).click(); await expect(replay(page)).toHaveAttribute("data-state", "ready", { timeout: 70_000 }); }
async function pressNext(page: Page) { await next(page).click(); await expect(next(page)).toBeEnabled(); }
async function highlights(page: Page) { return page.evaluate(async () => { const url = "/vendor/monaco/editor.js", m = await import(url) as typeof import("monaco-editor"); return m.editor.getEditors()[0].getModel()!.getAllDecorations().filter((d) => d.options.className === "trace-source-line").map((d) => d.range.startLineNumber); }); }

test.beforeEach(async ({ page, context }) => {
  await context.addInitScript(() => {
    const Native = window.Worker, value: UXAudit = { workers: 0, executions: 0, terminated: 0, results: [] };
    (window as unknown as AuditWindow).uxAudit = value;
    window.Worker = class extends Native {
      private python = false;
      constructor(url: string | URL, options?: WorkerOptions) { super(url, options); this.python = String(url).includes("python.worker.js"); if (this.python) { value.workers++; this.addEventListener("message", (event) => { if (event.data.type === "result") value.results.push(event.data.result); }); } }
      postMessage(message: unknown, options?: StructuredSerializeOptions | Transferable[]) { if (this.python && (message as { type: string }).type === "execute") value.executions++; if (Array.isArray(options)) super.postMessage(message, options); else super.postMessage(message, options); }
      terminate() { if (this.python) value.terminated++; super.terminate(); }
    };
  });
  await page.goto("/problem/add-two-numbers"); await expect(page.getByTestId("editor-status")).toHaveAttribute("data-state", "ready"); await expect(next(page)).toBeEnabled();
});

test("initial density is compact and primary code/action surfaces are discoverable", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  expect((await page.locator("main").innerText()).split(/\s+/).length).toBeLessThan(300);
  await expect(page.getByTestId("monaco-editor")).toBeInViewport();
  await expect(page.getByRole("button", { name: "Run", exact: true })).toBeInViewport();
  await expect(next(page)).toBeInViewport();
  await page.screenshot({ path: "test-results/unit-13-initial.png", fullPage: true });
});
test("authored semantic flow is concise, mapped and visually distinct", async ({ page }) => {
  const flow = page.getByRole("list", { name: "Programming logic" });
  await expect(flow.locator("li")).toHaveCount(5);
  for (const role of ["input", "process", "store", "output"]) await expect(flow.locator(`.flow-${role}`).first()).toBeVisible();
  await page.getByTestId("add_logic_store").press("Enter"); await expect(page.getByTestId("add_map_store")).toHaveAttribute("aria-pressed", "true"); expect(await source(page)).toBe("");
});
test("compact pseudocode preserves authored reverse mappings without executable answer", async ({ page }) => {
  await expect(page.getByTestId("add_plan_first")).toHaveText("first_number ← the first number");
  await expect(page.getByTestId("add_plan_sum")).toHaveText("result ← first_number + second_number");
  await page.getByTestId("add_plan_output").press("Enter"); await expect(page.getByTestId("add_map_output")).toHaveAttribute("aria-pressed", "true"); expect(await source(page)).toBe("");
});
test("Next Step event timeline is not rendered while evidence remains inspectable", async ({ page }) => {
  await pressNext(page); await expect(page.getByTestId("next-step-evidence")).toHaveCount(0);
  expect((await stepEvents(page, "next_step_applied"))).toHaveLength(1);
  expect(await page.locator("main").innerText()).not.toMatch(/Requested one step|Checked the current source/);
});
test("Hint metadata remains internal and counters do not occupy the learner UI", async ({ page }) => {
  await page.getByRole("button", { name: "Hint", exact: true }).click(); await page.getByRole("button", { name: "Variables needed", exact: true }).click();
  expect((await learningEvidence(page)).hints[0]).toMatchObject({ category: "variables", strength: 2, codeRevealing: false });
  await expect(page.getByTestId("hint-evidence")).toHaveCount(0); await expect(page.getByTestId("next-step-counts")).toHaveCount(0);
  expect(await page.locator("main").innerText()).not.toMatch(/Applied actions|Requests revealing code|Includes saved help/);
});
test("before Run the runtime is quiet and has no current grades/output", async ({ page }) => {
  await expect(page.getByTestId("runtime-view")).toHaveAttribute("data-state", "idle"); await expect(page.getByTestId("context-pane")).toBeHidden(); // R2: the results panel appears with the first Run.
  for (const id of ["stdout", "output-comparison", "functional-result", "concept-result"]) await expect(page.getByTestId(id)).toHaveCount(0);
});
test("real keyboard typing updates internal recognition without running Python", async ({ page }) => {
  await page.getByRole("textbox", { name: "Python source" }).focus(); await page.getByRole("textbox", { name: "Python source" }).pressSequentially(canonical, { delay: 1 });
  await expect.poll(async () => (await learningEvidence(page)).assessment?.concept.status).toBe("pass");
  expect((await audit(page)).executions).toBe(0); expect((await audit(page)).workers).toBe(0); await expect(page.getByTestId("stdout")).toHaveCount(0); await expect(page.getByTestId("output-comparison")).toHaveCount(0);
});
test("real Run makes output and the expected/observed comparison primary", async ({ page }) => {
  await run(page); await expect(page.getByTestId("stdout")).toHaveText("15\n"); await expect(page.getByTestId("output-comparison")).toBeVisible();
  await expect(page.getByTestId("functional-result")).toHaveAttribute("data-status", "pass"); await expect(page.getByTestId("concept-result")).toHaveAttribute("data-status", "pass");
  const y = await Promise.all(["stdout", "output-comparison", "functional-result", "concept-result"].map(async (id) => (await page.getByTestId(id).boundingBox())!.y)); expect(y).toEqual([...y].sort((a, b) => a - b));
  await page.screenshot({ path: "test-results/unit-13-run.png", fullPage: true });
});
test("Python errors stay raw and visibly alongside relevant authored help", async ({ page }) => {
  await run(page, "a=5\nb=10\nresult=a+missing\nprint(result)\n", "failed");
  await expect(page.getByTestId("python-error")).toBeVisible(); await expect(page.getByTestId("python-error")).toContainText("NameError"); await expect(page.getByTestId("teaching-error-text")).toBeVisible();
  await expect(page.getByTestId("functional-result")).toHaveAttribute("data-status", "fail");
});
test("source edits collapse earlier stdout and remove current findings without autoexecution", async ({ page }) => {
  await run(page); await fixture(page, canonical + "# changed");
  await expect(page.getByText("Code changed — Run again to check this version.")).toBeVisible(); await expect(page.getByTestId("stdout")).not.toBeVisible(); await expect(page.getByTestId("functional-result")).toHaveCount(0); await expect(page.getByTestId("output-comparison")).toHaveCount(0);
  expect((await audit(page)).executions).toBe(1); await page.getByText("Earlier result", { exact: true }).click(); await expect(page.getByTestId("stdout")).toHaveText("15\n");
});
test("Next Step from empty source repairs the reproduced offscreen explanation defect", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 }); await pressNext(page);
  expect(await source(page)).toBe("first_number = 5\n"); await expect(page.getByTestId("next-step-status")).toHaveText("Next step added");
  // Do not scroll/focus the explanation before checking its viewport position.
  await expect(page.getByTestId("step-explanation").locator("summary")).toBeInViewport(); await expect(page.locator(".next-step-code").first()).toBeInViewport();
  await page.screenshot({ path: "test-results/unit-13-next-step.png", fullPage: true });
});
test("one-input Next Step visibly applies only one action", async ({ page }) => {
  await fixture(page, "first_number = 5\n"); await pressNext(page);
  expect(await source(page)).toBe("first_number = 5\nsecond_number = 10\n"); await expect(page.getByTestId("step-explanation")).toHaveAttribute("data-step-id", "add_step_second"); await expect(page.getByTestId("next-step-status")).toHaveText("Next step added");
});
test("complete source returns concise completion feedback without an event log", async ({ page }) => {
  await fixture(page, canonical); await pressNext(page); await expect(page.getByTestId("next-step-status")).toHaveText("No further structural step. Run to check."); expect(await source(page)).toBe(canonical); expect(await stepEvents(page, "code_revealed")).toHaveLength(0);
});
test("repair remains visible, explicitly accepted and exactly undoable", async ({ page }) => {
  const code = "x=5\ny=10\nanswer=x+ # keep  \n"; await fixture(page, code); await pressNext(page);
  await expect(page.getByTestId("repair-proposal")).toBeVisible(); expect(await source(page)).toBe(code);
  await page.getByRole("button", { name: "Accept repair", exact: true }).press("Enter"); await expect.poll(() => source(page)).toBe("x=5\ny=10\nanswer=x+ y # keep  \n");
  await page.getByRole("button", { name: "Undo Next Step", exact: true }).press("Enter"); await expect.poll(() => source(page)).toBe(code);
});
test("uncertainty opens relevant authored Hint and visibly preserves source", async ({ page }) => {
  const code = "a,b=5,10\n"; await fixture(page, code); await pressNext(page); await expect(page.getByTestId("next-step-status")).toContainText("cannot be chosen safely"); await expect(page.getByTestId("hint-content")).toBeVisible(); expect(await source(page)).toBe(code);
});
test("failed Next Step bundle loading exposes Retry and recovers without regeneration", async ({ page }) => {
  await page.route("**/vendor/analysis/learner.js*", (route) => route.abort("failed")); await page.reload(); await expect(page.getByTestId("next-step-status")).toContainText("could not load");
  await expect(page.getByRole("button", { name: "Retry Next Step", exact: true })).toBeVisible(); await page.unroute("**/vendor/analysis/learner.js*");
  await page.getByRole("button", { name: "Retry Next Step", exact: true }).click(); await expect(next(page)).toBeEnabled(); await pressNext(page); expect(await source(page)).toBe("first_number = 5\n");
});
test("Undo appears only for an eligible receipt and disappears after exact Undo", async ({ page }) => {
  const undo = page.getByRole("button", { name: "Undo Next Step", exact: true }); await expect(undo).toHaveCount(0); await pressNext(page); await expect(undo).toBeEnabled(); await undo.click(); await expect.poll(() => source(page)).toBe(""); await expect(undo).toHaveCount(0); await expect(next(page)).toBeFocused(); expect(await stepEvents(page, "next_step_undone")).toHaveLength(1);
});
test("a manual change hides ineligible Undo without deleting assistance", async ({ page }) => {
  await pressNext(page); await fixture(page, (await source(page)) + "# manual"); await expect(page.getByRole("button", { name: "Undo Next Step", exact: true })).toHaveCount(0); expect(await stepEvents(page, "code_revealed")).toHaveLength(1);
});
test("manual edits after a step do not scroll the page back to old assistance", async ({ page }) => {
  await pressNext(page); await page.evaluate(() => window.scrollTo(0, 0));
  await fixture(page, (await source(page)) + "# my own edit");
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  await expect(page.getByRole("button", { name: "Undo Next Step", exact: true })).toHaveCount(0);
});
// Decision 0010: Stop is always shown, and enabled only during real active execution.
test("Stop is enabled only during real active execution and restart succeeds", async ({ page }) => {
  const stop = page.getByRole("button", { name: "Stop", exact: true }); await expect(stop).toBeDisabled();
  await fixture(page, "while True:\n    pass\n"); await page.getByRole("button", { name: "Run", exact: true }).click(); await expect(stop).toBeEnabled(); await expect(page.getByTestId("runtime-state")).toHaveText("running", { timeout: 70_000 });
  await page.getByRole("textbox", { name: "Python source" }).focus(); await page.getByRole("textbox", { name: "Python source" }).press("ControlOrMeta+End"); await page.keyboard.insertText("# responsive"); expect(await source(page)).toContain("# responsive");
  await stop.click(); await expect(stop).toBeDisabled(); expect((await audit(page)).terminated).toBe(1); await run(page); await expect(page.getByTestId("stdout")).toHaveText("15\n"); expect((await audit(page)).workers).toBe(2);
});
test("learner controls describe replay without live debugger/breakpoint affordances", async ({ page }) => {
  await expect(page.getByRole("button", { name: "Debug", exact: true })).toHaveCount(0); await expect(page.getByRole("button", { name: "Step Through", exact: true })).toBeVisible();
  await expect(page.locator(".breakpoint, .breakpoint-dot")).toHaveCount(0); expect(await page.locator("main").innerText()).not.toMatch(/step into|step over|watches/i);
});
test("Step Through opens a real line highlight and variables immediately", async ({ page }) => {
  await step(page); const events = (await audit(page)).results[0].trace, first = events.findIndex((e) => e.event === "line");
  await expect(replay(page)).toHaveAttribute("data-index", String(first)); expect(await highlights(page)).toEqual([events[first].line]); await expect(page.getByTestId("trace-line")).toBeVisible(); await expect(page.getByRole("table")).toBeVisible();
  expect((await audit(page)).results[0].mode).toBe("trace"); expect(await source(page)).toBe(canonical);
  await page.screenshot({ path: "test-results/unit-13-step-through.png", fullPage: true });
});
test("Previous and Next move one actual event with corresponding highlight and values", async ({ page }) => {
  await step(page); const initial = Number(await replay(page).getAttribute("data-index")); await page.getByRole("button", { name: "Next", exact: true }).press("Enter");
  await expect(replay(page)).toHaveAttribute("data-index", String(initial + 1)); expect(await highlights(page)).toEqual([2]); await expect(page.getByTestId("trace-variable-a")).toContainText("5"); await expect(page.getByTestId("trace-variable-b")).toContainText("Not created yet");
  await page.getByRole("button", { name: "Previous", exact: true }).press("Enter"); await expect(replay(page)).toHaveAttribute("data-index", String(initial)); expect(await highlights(page)).toEqual([1]); await expect(page.getByTestId("trace-variable-a")).toContainText("Not created yet"); expect(await source(page)).toBe(canonical);
});
test("table distinguishes actual None from missing captured values", async ({ page }) => {
  await step(page, "value=None\nprint(value)\n"); await expect(page.getByTestId("trace-variable-value")).toContainText("Not created yet"); await page.getByRole("button", { name: "Next", exact: true }).click(); await expect(page.getByTestId("trace-variable-value").locator("code")).toHaveText("None");
});
test("Play/Pause navigate recorded data without rerunning or modifying source", async ({ page }) => {
  await step(page); const initial = Number(await replay(page).getAttribute("data-index")); await page.getByRole("button", { name: "Play", exact: true }).click(); await expect.poll(async () => Number(await replay(page).getAttribute("data-index"))).toBeGreaterThan(initial); await page.getByRole("button", { name: "Pause", exact: true }).click();
  const paused = await replay(page).getAttribute("data-index"); await page.waitForTimeout(1700); await expect(replay(page)).toHaveAttribute("data-index", paused!); expect((await audit(page)).executions).toBe(1); expect(await source(page)).toBe(canonical);
});
test("keyboard mappings, actions and Why remain accessible", async ({ page }) => {
  await page.getByTestId("add_map_inputs").focus(); await page.keyboard.press("Enter"); await expect(page.getByTestId("add_logic_first")).toHaveAttribute("aria-pressed", "true");
  await next(page).focus(); await page.keyboard.press("Enter"); await expect(next(page)).toBeEnabled(); await expect(page.getByTestId("next-step-status")).toHaveAttribute("aria-live", "polite");
  const why = page.getByTestId("step-explanation").locator("summary"); await why.focus(); await page.keyboard.press("Enter"); await expect(page.getByTestId("step-explanation")).not.toHaveAttribute("open", ""); await page.keyboard.press("Enter"); await expect(page.getByTestId("step-explanation")).toHaveAttribute("open", "");
});
test("Step Through does not change assistance counts or produce normal-Run completion", async ({ page }) => {
  await step(page); await expect.poll(async () => (await learningEvidence(page)).assessment?.concept.status).toBe("pass"); expect((await learningEvidence(page)).classification?.revealingRequestCount).toBe(0); expect((await learningEvidence(page)).assessment?.functional.status).toBe("unavailable"); await expect(page.getByTestId("functional-result")).toHaveCount(0);
  await page.getByRole("button", { name: "Run", exact: true }).click(); await expect(page.getByTestId("runtime-state")).toHaveText("finished", { timeout: 70_000 }); await expect(page.getByTestId("attempt-result")).toHaveAttribute("data-status", "independent"); expect((await learningEvidence(page)).classification?.revealingRequestCount).toBe(0);
});
