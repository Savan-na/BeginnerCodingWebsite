import { learningEvidence, stepEvents } from "./learning-evidence";
import { expect, test, type Page } from "@playwright/test";
import { hintLabels } from "../../features/hints/evidence";

const canonical = "a=5\nb=10\nresult=a+b\nprint(result)\n";
const stored = "a=5\nb=10\nresult=a+b\n";
const attempt = (page: Page) => page.getByTestId("attempt-result");
async function source(page: Page) {
  return page.evaluate(async () => { const url = "/vendor/monaco/editor.js"; const m = await import(url) as typeof import("monaco-editor"); return m.editor.getEditors()[0].getModel()!.getValue(); });
}
async function fixture(page: Page, code: string) {
  await page.evaluate(async (code) => {
    const url = "/vendor/monaco/editor.js"; const m = await import(url) as typeof import("monaco-editor"), editor = m.editor.getEditors()[0];
    editor.getModel()!.setValue(code); editor.setSelection(new m.Selection(1, 1, 1, 1));
  }, code);
}
async function focusEditor(page: Page) {
  await page.evaluate(async () => { const url = "/vendor/monaco/editor.js"; const m = await import(url) as typeof import("monaco-editor"); m.editor.getEditors()[0].focus(); });
}
async function next(page: Page) {
  const button = page.getByRole("button", { name: "Next Step", exact: true });
  await button.press("Enter"); await expect(button).toBeEnabled();
}
async function run(page: Page) {
  await page.getByRole("button", { name: "Run", exact: true }).press("Enter");
  await expect(page.getByTestId("runtime-state")).toHaveText("finished", { timeout: 70_000 });
}
async function classification(page: Page, status: string, count: number) {
  await expect.poll(async () => (await learningEvidence(page)).classification?.status).toBe(status);
  await expect.poll(async () => (await learningEvidence(page)).classification?.revealingRequestCount).toBe(count);
  if (status !== "incomplete") {
    await expect(attempt(page)).toHaveAttribute("data-status", status);
    await expect(attempt(page)).toHaveAttribute("data-revealing-requests", String(count));
  }
}
test.beforeEach(async ({ page }) => {
  await page.goto("/problem/add-two-numbers"); await expect(page.getByText("Python editor ready")).toBeVisible();
  await expect(page.getByRole("button", { name: "Next Step", exact: true })).toBeEnabled();
});

test("keyboard-written correct code is Independent with readable, focusable attempt feedback", async ({ page }) => {
  const eol = await page.evaluate(async () => { const url = "/vendor/monaco/editor.js"; const m = await import(url) as typeof import("monaco-editor"); return m.editor.getEditors()[0].getModel()!.getEOL(); });
  const expected = canonical.replace(/\n/g, eol); // Keyboard Enter preserves the model's native EOL.
  await focusEditor(page); await page.getByRole("textbox", { name: "Python source" }).pressSequentially(canonical, { delay: 1 });
  expect(await source(page)).toBe(expected); await classification(page, "incomplete", 0);
  await expect(page.getByTestId("runtime-state")).toHaveText("idle"); await run(page); await classification(page, "independent", 0);
  const region = page.getByRole("region", { name: "Current attempt", exact: true });
  await region.focus(); await expect(region).toBeFocused(); await expect(region.getByRole("status")).toHaveAttribute("aria-live", "polite");
  await expect(region).toContainText("without code-revealing help"); await expect(region).toContainText("not skill mastery");
  expect(await source(page)).toBe(expected); await page.screenshot({ path: "test-results/unit-8-independent.png", fullPage: true });
});

test("exactly one applied request gives Guided Independent", async ({ page }) => {
  await fixture(page, stored); await next(page); await classification(page, "incomplete", 1);
  await run(page); await classification(page, "guided-independent", 1); await expect(attempt(page)).toContainText("one code-revealing help request");
});

test("two requests give Supported", async ({ page }) => {
  await fixture(page, "a=5\nb=10\n"); await next(page); await next(page); await run(page); await classification(page, "supported", 2);
  await expect(attempt(page)).toContainText("multiple code-revealing help requests");
});

test("four steps from empty source give Supported without erasing event rows", async ({ page }) => {
  for (let i = 0; i < 4; i++) await next(page);
  await run(page); await classification(page, "supported", 4);
  await expect.poll(async () => (await stepEvents(page, "next_step_applied")).length).toBe(4);
  await expect.poll(async () => (await stepEvents(page, "code_revealed")).length).toBe(4);
});

test("direct print and hard-coded output remain Incomplete despite functional success", async ({ page }) => {
  for (const code of ["a=5\nb=10\nprint(a+b)", "print(15)"]) {
    await fixture(page, code); await run(page); await classification(page, "incomplete", 0);
    await expect(page.getByTestId("functional-result")).toHaveAttribute("data-status", "pass");
    await expect.poll(async () => (await learningEvidence(page)).assessment?.concept?.status).toBe("fail"); expect(await source(page)).toBe(code);
  }
});

test("one Next Step plus Undo plus manual completion retains Guided Independent", async ({ page }) => {
  await fixture(page, stored); await next(page); await page.getByRole("button", { name: "Undo Next Step" }).press("Enter");
  await expect.poll(() => source(page)).toBe(stored); await fixture(page, canonical); await run(page); await classification(page, "guided-independent", 1);
  await expect.poll(async () => (await stepEvents(page, "next_step_undone")).length).toBe(1);
});

test("all non-code-revealing authored Hints leave an otherwise independent attempt Independent", async ({ page }) => {
  await fixture(page, canonical); await page.getByRole("button", { name: "Hint", exact: true }).press("Enter");
  for (const name of Object.values(hintLabels)) await page.getByRole("button", { name, exact: true }).press("Enter");
  await run(page); await classification(page, "independent", 0); expect(await source(page)).toBe(canonical);
  await expect.poll(async () => (await learningEvidence(page)).hints.length).toBe(5);
});

test("editing a completed attempt returns Incomplete until a fresh successful Run", async ({ page }) => {
  await fixture(page, canonical); await run(page); await classification(page, "independent", 0);
  await fixture(page, canonical + "# changed"); await classification(page, "incomplete", 0);
  await expect.poll(async () => (await learningEvidence(page)).assessment?.functional?.status).toBe("stale");
  await fixture(page, canonical); await classification(page, "incomplete", 0); await run(page); await classification(page, "independent", 0);
});

test("cancelled exact repair preview remains one revealing request after manual completion", async ({ page }) => {
  const unfinished = "x=5\ny=10\nanswer=x+"; await fixture(page, unfinished); await next(page);
  await expect(page.getByTestId("repair-code")).toBeVisible(); await classification(page, "incomplete", 1);
  await page.getByRole("button", { name: "Cancel", exact: true }).press("Enter"); expect(await source(page)).toBe(unfinished);
  await fixture(page, canonical); await run(page); await classification(page, "guided-independent", 1);
});

test("repair preview acceptance and application count once", async ({ page }) => {
  await fixture(page, "x=5\ny=10\nanswer=x+"); await next(page);
  await page.getByRole("button", { name: "Accept repair" }).press("Enter");
  await expect.poll(() => source(page)).toContain("answer=x+ y");
  await fixture(page, "x=5\ny=10\nanswer=x+y\nprint(answer)"); await run(page); await classification(page, "guided-independent", 1);
  const reveals = await stepEvents(page, "code_revealed");
  expect(reveals).toHaveLength(2); // Preview and editor exposure remain separate evidence rows.
  expect(new Set(reveals.map((row) => row.requestId)).size).toBe(1);
  await expect.poll(async () => (await stepEvents(page, "next_step_applied")).length).toBe(1);
});

test("native redo does not create a second revealing request", async ({ page }) => {
  await fixture(page, stored); await next(page); const after = await source(page);
  await page.getByRole("button", { name: "Undo Next Step" }).press("Enter"); await expect.poll(() => source(page)).toBe(stored);
  await focusEditor(page); await page.getByRole("textbox", { name: "Python source" }).press("ControlOrMeta+Shift+Z");
  await expect.poll(() => source(page)).toBe(after); await run(page); await classification(page, "guided-independent", 1);
  await expect.poll(async () => (await stepEvents(page, "next_step_redone")).length).toBe(1);
});

test("a no-edit Next Step request reveals no code and does not downgrade Independent", async ({ page }) => {
  await fixture(page, canonical); await run(page); await classification(page, "independent", 0);
  await next(page); await expect(page.getByTestId("next-step-status")).toContainText("No further structural step");
  await classification(page, "independent", 0); expect(await source(page)).toBe(canonical);
});
