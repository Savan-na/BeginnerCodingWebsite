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
  await expect(attempt(page)).toHaveAttribute("data-status", status);
  await expect(attempt(page)).toHaveAttribute("data-revealing-requests", String(count));
}
test.beforeEach(async ({ page }) => {
  await page.goto("/problem/add-two-numbers"); await expect(page.getByText("Monaco ready · Python")).toBeVisible();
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
  await expect(page.getByTestId("next-step-evidence").locator('[data-event="next_step_applied"]')).toHaveCount(4);
  await expect(page.getByTestId("next-step-evidence").locator('[data-event="code_revealed"]')).toHaveCount(4);
});

test("direct print and hard-coded output remain Incomplete despite functional success", async ({ page }) => {
  for (const code of ["a=5\nb=10\nprint(a+b)", "print(15)"]) {
    await fixture(page, code); await run(page); await classification(page, "incomplete", 0);
    await expect(page.getByTestId("functional-result")).toHaveAttribute("data-status", "pass");
    await expect(page.getByTestId("concept-result")).toHaveAttribute("data-status", "fail"); expect(await source(page)).toBe(code);
  }
});

test("one Next Step plus Undo plus manual completion retains Guided Independent", async ({ page }) => {
  await fixture(page, stored); await next(page); await page.getByRole("button", { name: "Undo Next Step" }).press("Enter");
  await expect.poll(() => source(page)).toBe(stored); await fixture(page, canonical); await run(page); await classification(page, "guided-independent", 1);
  await expect(page.getByTestId("next-step-evidence").locator('[data-event="next_step_undone"]')).toHaveCount(1);
});

test("all non-code-revealing authored Hints leave an otherwise independent attempt Independent", async ({ page }) => {
  await fixture(page, canonical); await page.getByRole("button", { name: "Hint", exact: true }).press("Enter");
  for (const name of Object.values(hintLabels)) await page.getByRole("button", { name, exact: true }).press("Enter");
  await run(page); await classification(page, "independent", 0); expect(await source(page)).toBe(canonical);
  await expect(page.getByTestId("hint-evidence").locator("li")).toHaveCount(5);
});

test("editing a completed attempt returns Incomplete until a fresh successful Run", async ({ page }) => {
  await fixture(page, canonical); await run(page); await classification(page, "independent", 0);
  await fixture(page, canonical + "# changed"); await classification(page, "incomplete", 0);
  await expect(page.getByTestId("functional-result")).toHaveAttribute("data-status", "stale");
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
  const reveals = page.getByTestId("next-step-evidence").locator('[data-event="code_revealed"]');
  await expect(reveals).toHaveCount(2); // Preview and editor exposure remain separate evidence rows.
  expect(await reveals.evaluateAll((rows) => new Set(rows.map((row) => row.getAttribute("data-request-id"))).size)).toBe(1);
  await expect(page.getByTestId("next-step-evidence").locator('[data-event="next_step_applied"]')).toHaveCount(1);
});

test("native redo does not create a second revealing request", async ({ page }) => {
  await fixture(page, stored); await next(page); const after = await source(page);
  await page.getByRole("button", { name: "Undo Next Step" }).press("Enter"); await expect.poll(() => source(page)).toBe(stored);
  await focusEditor(page); await page.getByRole("textbox", { name: "Python source" }).press("ControlOrMeta+Shift+Z");
  await expect.poll(() => source(page)).toBe(after); await run(page); await classification(page, "guided-independent", 1);
  await expect(page.getByTestId("next-step-evidence").locator('[data-event="next_step_redone"]')).toHaveCount(1);
});

test("a no-edit Next Step request reveals no code and does not downgrade Independent", async ({ page }) => {
  await fixture(page, canonical); await run(page); await classification(page, "independent", 0);
  await next(page); await expect(page.getByTestId("next-step-status")).toContainText("No further structural step");
  await classification(page, "independent", 0); expect(await source(page)).toBe(canonical);
});
