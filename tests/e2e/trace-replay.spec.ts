import { menuItem, menuItems } from "./workspace-menu";
import { learningEvidence } from "./learning-evidence";
import { expect, test, type Page } from "@playwright/test";
import type { ExecutionResult } from "../../lib/contracts/runtime";
type Audit = { terminated: boolean; executions: number; result: ExecutionResult | null };
type AuditWindow = typeof window & { traceAudit: Audit[] };
const canonical = "a = 5\nb = 10\nresult = a + b\nprint(result)\n";
const panel = (p: Page) => p.getByTestId("debug-replay");
async function source(page: Page) { return page.evaluate(async () => { const url = "/vendor/monaco/editor.js", m = await import(url); return (m as typeof import("monaco-editor")).editor.getEditors()[0].getModel()!.getValue(); }); }
async function fixture(page: Page, code: string) { await page.evaluate(async (code) => { const url = "/vendor/monaco/editor.js", m = await import(url) as typeof import("monaco-editor"); m.editor.getEditors()[0].getModel()!.setValue(code); }, code); expect(await source(page)).toBe(code); }
async function audit(page: Page) { return page.evaluate(() => (window as AuditWindow).traceAudit); }
async function ready(page: Page) { await expect(page.getByText("Python editor ready")).toBeVisible(); await expect(page.getByRole("button", { name: "Next Step", exact: true })).toBeEnabled(); }
async function debug(page: Page, code = canonical, status = "ready") { await fixture(page, code); await page.getByRole("button", { name: "Step Through", exact: true }).press("Enter"); await expect(panel(page)).toHaveAttribute("data-state", status, { timeout: 70_000 }); expect(await source(page)).toBe(code); }
async function moveTo(page: Page, predicate: (event: ExecutionResult["trace"][number]) => boolean) { const events = (await audit(page)).at(-1)!.result!.trace, index = events.findIndex(predicate); expect(index).toBeGreaterThanOrEqual(0); const current = Number(await panel(page).getAttribute("data-index")); for (let i = current; i < index; i++) await page.getByRole("button", { name: "Next", exact: true }).press("Enter"); for (let i = current; i > index; i--) await page.getByRole("button", { name: "Previous", exact: true }).press("Enter"); await expect(panel(page)).toHaveAttribute("data-index", String(index)); }
async function highlights(page: Page) { return page.evaluate(async () => { const url = "/vendor/monaco/editor.js", m = await import(url) as typeof import("monaco-editor"); return m.editor.getEditors()[0].getModel()!.getAllDecorations().filter((d) => d.options.className === "trace-source-line").map((d) => ({ start: d.range.startLineNumber, end: d.range.endLineNumber })); }); }
async function action(page: Page, name: string, confirm: string) { await (menuItems.includes(name) ? await menuItem(page, name) : page.getByRole("button", { name, exact: true })).press("Enter"); await page.getByRole("button", { name: confirm, exact: true }).press("Enter"); await expect(page.getByRole("dialog")).not.toBeVisible(); }
test.beforeEach(async ({ page, context }) => {
  await context.addInitScript(() => {
    const NativeWorker = window.Worker; (window as AuditWindow).traceAudit = [];
    window.Worker = class extends NativeWorker {
      private audit: Audit | null = null;
      constructor(url: string | URL, options?: WorkerOptions) {
        super(url, options);
        if (String(url).includes("python.worker.js")) { this.audit = { terminated: false, executions: 0, result: null }; (window as AuditWindow).traceAudit.push(this.audit); this.addEventListener("message", (event) => { if (event.data.type === "result" && this.audit) this.audit.result = event.data.result; }); }
      }
      postMessage(message: unknown, options?: StructuredSerializeOptions | Transferable[]) { if ((message as { type: string }).type === "execute" && this.audit) this.audit.executions++; if (Array.isArray(options)) super.postMessage(message, options); else super.postMessage(message, options); }
      terminate() { if (this.audit) this.audit.terminated = true; super.terminate(); }
    };
  });
  await page.goto("/problem/add-two-numbers"); await ready(page);
});
test("real Debug replays actual ordered pre-line states, exact highlight and authored reverse mapping without changing source", async ({ page }) => {
  await debug(page); const record = (await audit(page))[0], events = record.result!.trace;
  expect(record.executions).toBe(1); expect(record.terminated).toBe(true); expect(record.result!.mode).toBe("trace"); expect(record.result!.source).toBe(canonical); expect(record.result!.stdout).toBe("15\n");
  expect(events.filter((e) => e.event === "line").map((e) => e.line)).toEqual([1, 2, 3, 4]); await expect(panel(page)).toHaveAttribute("data-index", String(events.findIndex((e) => e.event === "line"))); await page.getByRole("button", { name: "Previous", exact: true }).press("Enter"); await expect(panel(page)).toHaveAttribute("data-index", "0"); await expect(page.getByRole("button", { name: "Previous", exact: true })).toBeDisabled();
  await moveTo(page, (e) => e.event === "line" && e.line === 3); await expect(page.getByTestId("trace-position")).toContainText("Before this line executes"); await expect(page.getByTestId("trace-variable-result")).toContainText("Not created yet"); await expect(page.getByTestId("trace-variable-a")).toContainText("5"); await expect(page.getByTestId("trace-variable-b")).toContainText("10"); expect(await highlights(page)).toEqual([{ start: 3, end: 3 }]);
  await page.getByRole("button", { name: "Show related meaning: Store the sum in a new variable", exact: true }).press("Enter"); await expect(page.getByTestId("add_map_store")).toHaveAttribute("aria-pressed", "true");
  await panel(page).screenshot({ path: "test-results/unit-11-trace-panel.png" }); await page.getByTestId("monaco-editor").screenshot({ path: "test-results/unit-11-trace-editor.png" });
  await page.getByRole("button", { name: "Next", exact: true }).press("Enter"); await expect(page.getByTestId("trace-variable-result")).toContainText("15"); expect(await highlights(page)).toEqual([{ start: 4, end: 4 }]); await page.getByRole("button", { name: "Previous", exact: true }).press("Enter"); await expect(page.getByTestId("trace-variable-result")).toContainText("Not created yet"); expect(await source(page)).toBe(canonical);
});
test("Play/Pause navigate existing recorded events only, keyboard accessible and automatically finish", async ({ page }) => {
  await debug(page); const id = await panel(page).getAttribute("data-run-id"); await page.getByRole("button", { name: "Play", exact: true }).press("Enter"); await expect.poll(async () => Number(await panel(page).getAttribute("data-index"))).toBeGreaterThan(0);
  const pause = page.getByRole("button", { name: "Pause", exact: true }); await page.getByRole("button", { name: "Next", exact: true }).focus(); await page.keyboard.press("Tab"); await expect(pause).toBeFocused(); await pause.press("Enter"); const index = await panel(page).getAttribute("data-index"); await page.waitForTimeout(1700); await expect(panel(page)).toHaveAttribute("data-index", index!); expect(await source(page)).toBe(canonical);
  await page.getByRole("button", { name: "Play", exact: true }).press("Enter"); await expect(panel(page)).toHaveAttribute("data-playing", "false", { timeout: 20_000 }); await expect(page.getByRole("button", { name: "Next", exact: true })).toBeDisabled(); expect((await audit(page))).toHaveLength(1); expect((await audit(page))[0].executions).toBe(1); await expect(panel(page)).toHaveAttribute("data-run-id", id!); expect(await source(page)).toBe(canonical);
});
test("None differs from absent variables and all real call/return/exception kinds remain labelled", async ({ page }) => {
  const code = 'value = None\ndef double(n):\n    return n * 2\nvalue = double(3)\nraise ValueError("trace error")\n'; await debug(page, code);
  const events = (await audit(page))[0].result!.trace; expect(new Set(events.map((e) => e.event))).toEqual(new Set(["call", "line", "return", "exception"]));
  await moveTo(page, (e) => e.event === "line" && e.line === 1); await expect(page.getByTestId("trace-variable-value")).toContainText("Not created yet"); await moveTo(page, (e) => e.event === "line" && e.line === 2); await expect(page.getByTestId("trace-variable-value")).toContainText("None"); await expect(page.getByTestId("trace-variable-value")).not.toContainText("Not created yet");
  await moveTo(page, (e) => e.event === "call" && e.line === 2); await expect(page.getByTestId("trace-position")).toContainText("Entering a Python frame"); await expect(page.getByTestId("trace-mapping")).toContainText("No confident"); await moveTo(page, (e) => e.event === "exception"); await expect(page.getByTestId("trace-outcome")).toContainText("failed"); await expect(page.getByTestId("trace-position")).toContainText("An exception was raised"); await expect(page.getByTestId("python-error")).toContainText("ValueError: trace error"); expect(await source(page)).toBe(code);
});
test("manual edit including Undo stales replay and removes decoration without reviving old authority", async ({ page }) => {
  await debug(page); await moveTo(page, (e) => e.event === "line" && e.line === 3); await page.evaluate(async () => { const url = "/vendor/monaco/editor.js", m = await import(url) as typeof import("monaco-editor"), editor = m.editor.getEditors()[0]; editor.pushUndoStop(); editor.executeEdits("manual fixture", [{ range: new m.Range(1, 1, 1, 1), text: "# changed\n" }]); editor.pushUndoStop(); });
  await expect(panel(page)).toHaveAttribute("data-state", "stale"); expect(await highlights(page)).toEqual([]); await page.getByRole("textbox", { name: "Python source" }).focus(); await page.getByRole("textbox", { name: "Python source" }).press("ControlOrMeta+Z"); expect(await source(page)).toBe(canonical); await expect(panel(page)).toHaveAttribute("data-state", "stale"); expect(await highlights(page)).toEqual([]); await expect(page.getByRole("button", { name: "Play", exact: true })).toHaveCount(0);
});
test("Next Step and its exact Undo invalidate trace rather than reusing it", async ({ page }) => {
  const code = "x=5\ny=10\n"; await debug(page, code); await page.getByRole("button", { name: "Next Step", exact: true }).press("Enter"); await expect(page.getByRole("button", { name: "Next Step", exact: true })).toBeEnabled(); await expect(panel(page)).toHaveAttribute("data-state", "stale"); await page.getByRole("button", { name: "Undo Next Step", exact: true }).press("Enter"); await expect.poll(() => source(page)).toBe(code); await expect(panel(page)).toHaveAttribute("data-state", "stale"); expect(await highlights(page)).toEqual([]);
});
test("Debug stays separate from functional/concept assessment and never records code-revealing assistance", async ({ page }) => {
  await debug(page); await expect.poll(async () => (await learningEvidence(page)).assessment?.functional?.status).toBe("unavailable"); await expect.poll(async () => (await learningEvidence(page)).assessment?.concept?.status).toBe("pass"); await expect.poll(async () => (await learningEvidence(page)).classification?.revealingRequestCount).toBe(0);
  await page.getByRole("button", { name: "Run", exact: true }).press("Enter"); await expect.poll(async () => (await learningEvidence(page)).assessment?.functional?.status).toBe("pass"); await expect.poll(async () => (await learningEvidence(page)).classification?.status).toBe("independent"); await expect(panel(page)).toHaveAttribute("data-state", "idle");
  await page.getByRole("button", { name: "Step Through", exact: true }).press("Enter"); await expect(panel(page)).toHaveAttribute("data-state", "ready"); await expect.poll(async () => (await learningEvidence(page)).assessment?.functional?.status).toBe("unavailable"); await expect.poll(async () => (await learningEvidence(page)).classification?.revealingRequestCount).toBe(0); await page.getByRole("button", { name: "Run", exact: true }).press("Enter"); await expect.poll(async () => (await learningEvidence(page)).classification?.status).toBe("independent"); expect(await source(page)).toBe(canonical);
});
test("reload restores exact source but never trace, raw trace is absent from local export", async ({ page }) => {
  await debug(page); await expect(page.getByTestId("local-save")).toHaveAttribute("data-state", "saved");
  const download = page.waitForEvent("download"); await (await menuItem(page, "Download this task's data")).press("Enter"); const file = await download; const { readFile } = await import("node:fs/promises"); const text = await readFile((await file.path())!, "utf8"); expect(text).not.toContain('"trace"'); expect(text).not.toContain('"locals"'); expect(text).not.toContain('"events"');
  await page.reload(); await ready(page); expect(await source(page)).toBe(canonical); await expect(panel(page)).toHaveAttribute("data-state", "idle"); expect(await highlights(page)).toEqual([]); await expect(page.getByRole("button", { name: "Next", exact: true })).toHaveCount(0);
});
test("Reset and native Undo clear trace, preserving exact prior source without trace revival", async ({ page }) => {
  await debug(page); await action(page, "Reset code", "Yes, reset my code"); await expect(panel(page)).toHaveAttribute("data-state", "stale"); expect(await source(page)).toBe(""); await page.getByRole("textbox", { name: "Python source" }).focus(); await page.getByRole("textbox", { name: "Python source" }).press("ControlOrMeta+Z"); expect(await source(page)).toBe(canonical); await expect(panel(page)).toHaveAttribute("data-state", "stale"); expect(await highlights(page)).toEqual([]);
});
for (const [name, confirm] of [["Start this task again", "Yes, start again"]]) test(`${name} creates a fresh attempt with no trace`, async ({ page }) => {
  await debug(page); const old = await page.getByTestId("local-attempt").getAttribute("data-attempt-id"); await action(page, name, confirm); await expect(page.getByTestId("local-attempt")).not.toHaveAttribute("data-attempt-id", old!); await ready(page); expect(await source(page)).toBe(""); await expect(panel(page)).toHaveAttribute("data-state", "idle"); expect(await highlights(page)).toEqual([]);
});
test("capped real trace stays bounded with honest status and source remains exact", async ({ page }) => {
  const code = "total=0\nfor i in range(6000):\n    total += i\nprint(total)\n"; await debug(page, code); const result = (await audit(page))[0].result!; expect(result.trace).toHaveLength(10000); expect(result.traceTruncated).toBe(true); await expect(page.getByTestId("trace-outcome")).toContainText("not necessarily the program end"); await page.getByRole("button", { name: "Next", exact: true }).press("Enter"); await page.getByRole("button", { name: "Previous", exact: true }).press("Enter"); expect(await source(page)).toBe(code);
});
test("bounded deep values stay captured representations, unsupported lines have no fabricated authored mapping", async ({ page }) => {
  const code = 'deep=[[[1]]]\nlong="x" * 200\nprint(deep)\n'; await debug(page, code); await moveTo(page, (e) => e.event === "line" && e.line === 3); await expect(page.getByTestId("trace-variable-deep")).toContainText("<depth limit>"); await expect(page.getByTestId("trace-variable-long")).toContainText("..."); await expect(page.getByTestId("trace-mapping")).toContainText("No confident"); expect(await source(page)).toBe(code);
});
test("empty and invalid source produce safe statuses with no false line mapping", async ({ page }) => {
  await debug(page, ""); await expect(panel(page)).toContainText("no reliable source-line mapping"); expect(await highlights(page)).toEqual([]);
  await debug(page, "result =", "empty"); await expect(panel(page)).toContainText("No trace events were captured"); await expect(page.getByRole("button", { name: "Next", exact: true })).toHaveCount(0); await expect(page.getByTestId("python-error")).toContainText("SyntaxError"); expect(await source(page)).toBe("result =");
});
test("infinite Debug remains editable, Stop terminates worker and normal Run/new Debug succeed cleanly", async ({ page }) => {
  await fixture(page, "while True:\n    pass\n"); await page.getByRole("button", { name: "Step Through", exact: true }).press("Enter"); await expect(page.getByTestId("runtime-state")).toHaveText("running", { timeout: 70_000 }); const old = (await audit(page)).length;
  const editor = page.getByRole("textbox", { name: "Python source" }); await editor.focus(); await editor.press("ControlOrMeta+End"); await page.keyboard.insertText("# still responsive"); await expect.poll(() => source(page)).toContain("# still responsive"); await page.getByRole("button", { name: "Stop", exact: true }).press("Enter"); await expect(page.getByTestId("runtime-state")).toHaveText("stopped"); expect((await audit(page)).at(-1)!.terminated).toBe(true); expect(await highlights(page)).toEqual([]);
  await fixture(page, canonical); await page.getByRole("button", { name: "Run", exact: true }).press("Enter"); await expect(page.getByTestId("runtime-state")).toHaveText("finished", { timeout: 70_000 }); await expect(page.getByTestId("stdout")).toHaveText("15\n"); expect((await audit(page)).length).toBe(old + 1); await debug(page); expect((await audit(page)).length).toBe(old + 2); expect((await audit(page)).at(-1)!.result!.trace.length).toBeGreaterThan(0);
});
test("hard timeout during Debug reports unavailable replay and fresh Debug can follow", async ({ page }) => {
  await fixture(page, "while True:\n    pass\n"); await page.getByRole("button", { name: "Step Through", exact: true }).press("Enter"); await expect(page.getByTestId("runtime-state")).toHaveText("timeout", { timeout: 70_000 }); await expect(panel(page)).toHaveAttribute("data-state", "unavailable"); expect((await audit(page))[0].terminated).toBe(true); expect((await audit(page))[0].result).toBeNull(); await debug(page); await expect(page.getByTestId("stdout")).toHaveText("15\n");
});
test("reduced motion replay uses a readable slower interval without animations or source mutation", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" }); await debug(page); const initialIndex = Number(await panel(page).getAttribute("data-index")); await page.getByRole("button", { name: "Play", exact: true }).press("Enter"); await page.waitForTimeout(1700); await expect(panel(page)).toHaveAttribute("data-index", String(initialIndex)); await expect.poll(() => panel(page).getAttribute("data-index"), { timeout: 5000 }).toBe(String(initialIndex + 1)); await page.getByRole("button", { name: "Pause", exact: true }).press("Enter"); expect(await source(page)).toBe(canonical);
});
test("conflict recovery clears an existing trace even when saved source text is identical", async ({ page, context }) => {
  await expect(page.getByTestId("local-save")).toHaveAttribute("data-state", "saved"); const second = await context.newPage(); await second.goto("/problem/add-two-numbers"); await ready(second); await expect(second.getByTestId("local-save")).toHaveAttribute("data-state", "saved");
  await fixture(page, canonical); await expect(page.getByTestId("local-save")).toHaveAttribute("data-state", "saved"); await debug(second); await expect(second.getByTestId("local-save")).toHaveAttribute("data-state", "conflict");
  const id = await panel(second).getAttribute("data-run-id"); expect(id).not.toBe(""); await action(second, "Reload saved attempt", "Confirm reload saved attempt"); await expect(panel(second)).toHaveAttribute("data-state", "idle"); await ready(second); expect(await source(second)).toBe(canonical); expect(await highlights(second)).toEqual([]); await expect(panel(second)).toHaveAttribute("data-run-id", ""); await second.close();
});
test("failed initialization offers unavailable replay; retry starts a new real worker and recovers", async ({ page }) => {
  await page.route("**/vendor/pyodide/pyodide.asm.wasm", (route) => route.abort("failed")); await fixture(page, canonical); await page.getByRole("button", { name: "Step Through", exact: true }).press("Enter"); await expect(page.getByTestId("runtime-state")).toHaveText("failed", { timeout: 70_000 }); await expect(panel(page)).toHaveAttribute("data-state", "unavailable"); expect((await audit(page))[0].terminated).toBe(true);
  await page.unroute("**/vendor/pyodide/pyodide.asm.wasm"); await debug(page); expect((await audit(page))).toHaveLength(2); expect((await audit(page))[1].result!.stdout).toBe("15\n"); expect(await source(page)).toBe(canonical);
});
