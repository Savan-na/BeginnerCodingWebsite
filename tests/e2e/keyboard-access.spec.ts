import { expect, test, type Page } from "@playwright/test";

// Keyboard pass (release-readiness): no keyboard trap in the code editor, no unnamed Tab stops.
const source = (page: Page) => page.evaluate(async () => { const url = "/vendor/monaco/editor.js"; const m = await import(url) as typeof import("monaco-editor"); return m.editor.getEditors()[0].getValue(); });
const focusEditor = (page: Page) => page.evaluate(async () => { const url = "/vendor/monaco/editor.js"; const m = await import(url) as typeof import("monaco-editor"); m.editor.getEditors()[0].focus(); });

test("Tab indents in the editor, and Esc then Tab or Shift+Tab leaves it", async ({ page }) => {
  await page.goto("/practice-path");
  await expect(page.getByText("Python editor ready", { exact: true })).toBeVisible({ timeout: 60_000 });
  await focusEditor(page);
  await expect(page.locator(".editor-keys")).toBeVisible();
  const start = await source(page);
  await page.keyboard.press("Tab");
  await expect.poll(() => source(page)).not.toBe(start);
  const indented = await source(page);
  await page.keyboard.press("Escape");
  await page.keyboard.press("Tab");
  await page.keyboard.type("QZ");
  expect(await source(page)).toBe(indented);
  await expect(page.locator(".editor-keys")).toBeHidden();
  await expect(page.getByRole("button", { name: "Run", exact: true })).toBeFocused();

  await focusEditor(page);
  await page.keyboard.press("Escape");
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.type("QZ");
  expect(await source(page)).toBe(indented);

  // After leaving once, Tab indents again on return.
  await focusEditor(page);
  await page.keyboard.press("Tab");
  await expect.poll(() => source(page)).not.toBe(indented);
});

test("the homepage carousel scroller is not an unnamed Tab stop", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Previous stage", exact: true }).focus();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Next stage", exact: true })).toBeFocused();
});

test("Quick Practice has its own page title", async ({ page }) => {
  await page.goto("/session?new=1");
  await expect(page).toHaveTitle("Quick Practice · Beginner Python");
});

// Found in the keyboard pass: the practice pages rebuilt the editor on every keystroke, so focus dropped after one letter.
for (const path of ["/practice-path", "/practice-path/advanced"]) test(`typing keeps going in the ${path} editor`, async ({ page }) => {
  await page.goto(path);
  await expect(page.getByText("Python editor ready", { exact: true })).toBeVisible({ timeout: 60_000 });
  await focusEditor(page);
  const start = await source(page);
  await page.keyboard.press("ControlOrMeta+End");
  await page.keyboard.type("ab", { delay: 150 });
  await page.waitForTimeout(300);
  await page.keyboard.type("cd", { delay: 150 });
  await expect.poll(() => source(page)).toBe(start + "abcd");
});

// AC-22 at the default (guided) level; learning-summary.spec.ts covers it above the guided level.
test("I need more structure opens the full plan by keyboard and leaves the code alone", async ({ page }) => {
  await page.goto("/problem/add-two-numbers");
  await expect(page.getByText("Python editor ready", { exact: true })).toBeVisible({ timeout: 60_000 });
  const before = await source(page);
  await page.getByRole("button", { name: "Hint", exact: true }).press("Enter");
  await page.getByRole("button", { name: "I need more structure", exact: true }).press("Enter");
  await expect(page.getByRole("status").filter({ hasText: "Your earlier evidence is kept" })).toBeVisible();
  await expect(page.getByTestId("local-attempt")).toHaveAttribute("data-scaffold", "guided");
  expect(await source(page)).toBe(before);
});
