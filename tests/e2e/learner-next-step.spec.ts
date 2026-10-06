import { stepEvents } from "./learning-evidence";
import { expect, test, type Page } from "@playwright/test";
import { addTwoNumbers as problem } from "../../content/variables/add-two-numbers";

const next = (page: Page) => page.getByRole("button", { name: "Next Step", exact: true });
async function source(page: Page) {
  return page.evaluate(async () => { const url = "/vendor/monaco/editor.js"; const monaco = await import(url) as typeof import("monaco-editor"); return monaco.editor.getEditors()[0].getModel()!.getValue(); });
}
async function fixture(page: Page, code: string) {
  await page.evaluate(async (code) => {
    const url = "/vendor/monaco/editor.js"; const monaco = await import(url) as typeof import("monaco-editor"), editor = monaco.editor.getEditors()[0];
    editor.getModel()!.setValue(code); // Initial fixture only; Next Step never uses setValue.
    editor.setSelection(new monaco.Selection(1, 1, 1, 1));
  }, code);
}
async function keyboardNext(page: Page) {
  await next(page).focus(); await page.keyboard.press("Enter"); await expect(next(page)).toBeEnabled();
}
test.beforeEach(async ({ page }) => {
  await page.goto("/problem/add-two-numbers"); await expect(page.getByText("Python editor ready")).toBeVisible(); await expect(next(page)).toBeEnabled();
});

test("keyboard Next Step advances one action per press with authored Why and exact overlays", async ({ page }) => {
  const snapshots = ["", "first_number = 5\n", "first_number = 5\nsecond_number = 10\n", "first_number = 5\nsecond_number = 10\nresult = first_number + second_number\n", "first_number = 5\nsecond_number = 10\nresult = first_number + second_number\nprint(result)\n"];
  const ids = ["add_step_first", "add_step_second", "add_step_sum", "add_step_output"];
  for (let i = 0; i < 4; i++) {
    await keyboardNext(page); await expect.poll(() => source(page)).toBe(snapshots[i + 1]);
    await expect(page.getByTestId("step-explanation")).toHaveAttribute("data-step-id", ids[i]);
    await expect(page.getByTestId("next-step-context").getByTestId("step-explanation")).toBeVisible();
    await expect(page.getByTestId("step-explanation")).toContainText(problem.steps[i].why);
    await expect(page.locator(".next-step-code").first()).toBeVisible();
    await expect.poll(async () => (await stepEvents(page, "next_step_applied")).length).toBe(i + 1);
    const mapId = i < 2 ? "add_map_inputs" : i === 2 ? "add_map_store" : "add_map_output";
    await expect(page.getByTestId(mapId)).toHaveAttribute("aria-pressed", "true");
  }
  const summary = page.getByTestId("step-explanation").locator("summary"); await summary.focus(); await page.keyboard.press("Enter");
  await expect(page.getByTestId("step-explanation")).not.toHaveAttribute("open", ""); await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "Show related problem phrase" }).press("Enter");
  await keyboardNext(page); expect(await source(page)).toBe(snapshots[4]); await expect(page.getByTestId("next-step-status")).toContainText("No further structural step");
  await expect(page.getByTestId("next-step-status")).toHaveAttribute("aria-live", "polite");
  expect((await stepEvents(page, "next_step_applied")).length).toBe(4); expect(new Set((await stepEvents(page)).filter((e) => e.codeRevealing).map((e) => e.requestId)).size).toBe(4);
  expect((await stepEvents(page, "proposal_resolved")).at(-1)?.resolution).toBe("none");
});

test("one-input, alternate-name, Unicode and direct-print actions preserve all other source", async ({ page }) => {
  const fixtures = [
    ["first_number = 5", "first_number = 5\nsecond_number = 10\n", "add_step_second"],
    ["x = 5\ny = 10\n", "x = 5\ny = 10\nresult = x + y\n", "add_step_sum"],
    ["x=5\ny=10\nanswer=x+y\n", "x=5\ny=10\nanswer=x+y\nprint(answer)\n", "add_step_output"],
    ["# 🌏 keep  \n\nα=5 # first\nβ=10\n\n", "# 🌏 keep  \n\nα=5 # first\nβ=10\nresult = α + β\n\n", "add_step_sum"],
    ["a = 5\nb = 10\nprint(a + b)\n", "a = 5\nb = 10\nresult = a + b\nprint(a + b)\n", "add_step_sum"],
  ];
  for (const [before, after, id] of fixtures) {
    await fixture(page, before); await keyboardNext(page); await expect.poll(() => source(page)).toBe(after);
    await expect(page.getByTestId("step-explanation")).toHaveAttribute("data-step-id", id);
    await page.getByRole("button", { name: "Undo Next Step" }).press("Enter"); await expect.poll(() => source(page)).toBe(before);
  }
});

test("exact UI undo, fresh subsequent request and manual keyboard edit preserve assistance evidence", async ({ page }) => {
  await fixture(page, "x=5\ny=10\n"); await keyboardNext(page); const after = await source(page);
  await page.getByRole("button", { name: "Undo Next Step" }).focus(); await page.keyboard.press("Enter"); await expect.poll(() => source(page)).toBe("x=5\ny=10\n");
  await keyboardNext(page); await expect.poll(() => source(page)).toBe(after);
  const textbox = page.getByRole("textbox", { name: "Python source" });
  await page.evaluate(async () => { const url = "/vendor/monaco/editor.js"; const m = await import(url) as typeof import("monaco-editor"); m.editor.getEditors()[0].focus(); });
  await textbox.press("ControlOrMeta+A"); await textbox.press("Backspace"); await textbox.pressSequentially("a=5\nb=10\nanswer=a+b", { delay: 1 });
  await keyboardNext(page); await expect.poll(() => source(page)).toContain("print(answer)");
  await expect.poll(async () => (await stepEvents(page, "next_step_applied")).length).toBe(3); await expect.poll(async () => (await stepEvents(page, "next_step_undone")).length).toBe(1);
  expect((await stepEvents(page, "next_step_applied")).length).toBe(3); expect(new Set((await stepEvents(page)).filter((e) => e.codeRevealing).map((e) => e.requestId)).size).toBe(3);
});

test("four successive native/UI undo and native redo track known assistance without deleting history", async ({ page }) => {
  const snapshots = [""];
  for (let i = 0; i < 4; i++) { await keyboardNext(page); snapshots.push(await source(page)); }
  const textbox = page.getByRole("textbox", { name: "Python source" });
  await page.evaluate(async () => { const url = "/vendor/monaco/editor.js"; const m = await import(url) as typeof import("monaco-editor"); m.editor.getEditors()[0].focus(); });
  await textbox.press("ControlOrMeta+Z"); await expect.poll(() => source(page)).toBe(snapshots[3]);
  await textbox.press("ControlOrMeta+Shift+Z"); await expect.poll(() => source(page)).toBe(snapshots[4]);
  for (let i = 3; i >= 0; i--) {
    await expect(page.getByRole("button", { name: "Undo Next Step" })).toBeEnabled(); await page.getByRole("button", { name: "Undo Next Step" }).press("Enter");
    await expect.poll(() => source(page)).toBe(snapshots[i]); await expect(next(page)).toBeEnabled();
  }
  await expect.poll(async () => (await stepEvents(page, "next_step_undone")).length).toBe(5); await expect.poll(async () => (await stepEvents(page, "next_step_redone")).length).toBe(1);
  await keyboardNext(page); await expect.poll(() => source(page)).toBe(snapshots[1]);
});

test("keyboard repair Cancel preserves source and Accept adds only the constrained operand", async ({ page }) => {
  const unfinished = "x=5\ny=10\nanswer=x+ # keep  \n"; await fixture(page, unfinished);
  await keyboardNext(page); await expect(page.getByTestId("repair-code")).toHaveText("answer=x+ y # keep  "); expect(await source(page)).toBe(unfinished);
  await expect(page.getByTestId("next-step-context").getByTestId("repair-proposal")).toBeVisible();
  await expect(page.getByRole("button", { name: "Accept repair" })).toBeEnabled(); await page.getByRole("button", { name: "Cancel", exact: true }).press("Enter");
  expect(await source(page)).toBe(unfinished); await expect.poll(async () => (await stepEvents(page, "repair_cancelled")).length).toBe(1); await expect.poll(async () => (await stepEvents(page, "next_step_applied")).length).toBe(0);
  await keyboardNext(page); await page.getByRole("button", { name: "Accept repair" }).press("Enter"); await expect.poll(() => source(page)).toBe("x=5\ny=10\nanswer=x+ y # keep  \n");
  await expect.poll(async () => (await stepEvents(page, "repair_accepted")).length).toBe(1); await expect.poll(async () => (await stepEvents(page, "next_step_applied")).length).toBe(1);
  await page.getByRole("button", { name: "Undo Next Step" }).press("Enter"); await expect.poll(() => source(page)).toBe(unfinished);
  expect((await stepEvents(page, "next_step_applied")).length).toBe(1); expect(new Set((await stepEvents(page)).filter((e) => e.codeRevealing).map((e) => e.requestId)).size).toBe(2);
});

test("changing source invalidates visible repair; uncertain source opens authored Hint without editing", async ({ page }) => {
  await fixture(page, "x=5\ny=10\nanswer=x+"); await keyboardNext(page);
  const changed = "x=5\ny=10\nanswer=x+ # manual"; await fixture(page, changed);
  await expect(page.getByRole("button", { name: "Accept repair" })).toBeDisabled(); await expect(page.getByTestId("next-step-status")).toContainText("Your code changed"); expect(await source(page)).toBe(changed);
  await page.getByRole("button", { name: "Cancel", exact: true }).press("Enter");
  for (const code of ["a,b=5,10\n", "a=5\nb=", "print("]) {
    await fixture(page, code); await keyboardNext(page); expect(await source(page)).toBe(code);
    await expect(page.getByTestId("next-step-status")).toContainText("cannot be chosen safely"); await expect(page.getByTestId("hint-content")).toBeVisible();
  }
  await expect.poll(async () => (await stepEvents(page, "next_step_applied")).length).toBe(0);
});

test("pending real browser parsing exposes busy state, blocks duplicates and rejects manual-edit race", async ({ page }) => {
  let release!: () => void, intercepted!: () => void;
  const gate = new Promise<void>((r) => { release = r; }), started = new Promise<void>((r) => { intercepted = r; });
  await page.route("**/vendor/parser/tree-sitter-python.wasm", async (route) => { intercepted(); await gate; await route.continue(); });
  await page.reload(); await expect(next(page)).toBeEnabled(); await started;
  await next(page).click(); await expect(next(page)).toBeDisabled(); await expect(next(page)).toHaveAttribute("aria-busy", "true");
  await page.evaluate(() => { const button = [...document.querySelectorAll("button")].find((b) => b.textContent === "Next Step")!; button.click(); button.click(); });
  const manual = "x=5\ny=10\n"; await fixture(page, manual); release();
  await expect(next(page)).toBeEnabled(); expect(await source(page)).toBe(manual); await expect.poll(async () => (await stepEvents(page, "next_step_requested")).length).toBe(1); await expect.poll(async () => (await stepEvents(page, "next_step_applied")).length).toBe(0);
  await expect.poll(async () => (await stepEvents(page, "application_rejected")).length).toBe(1); await expect(page.getByTestId("next-step-status")).toContainText("changed");
  await keyboardNext(page); await expect.poll(() => source(page)).toBe("x=5\ny=10\nresult = x + y\n");
});

test("the four applied actions run as real Python with correct stdout without a completion label", async ({ page }) => {
  for (let i = 0; i < 4; i++) await keyboardNext(page);
  await page.getByRole("button", { name: "Run", exact: true }).press("Enter");
  await expect(page.getByTestId("runtime-state")).toHaveText("finished", { timeout: 70_000 });
  await expect(page.getByTestId("stdout")).toHaveText("15\n");
  await expect(page.getByTestId("step-explanation")).toHaveAttribute("data-step-id", "add_step_output");
  await expect.poll(async () => (await stepEvents(page, "next_step_applied")).length).toBe(4);
  await keyboardNext(page); await expect(page.getByTestId("next-step-status")).toContainText("No further structural step");
});
