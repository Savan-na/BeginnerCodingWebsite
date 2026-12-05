import { expect, test, type Page } from "@playwright/test";
import { practiceReferences } from "../fixtures/practice-references";

// Practice path (decision 0007, Section 5.5, AC-31).
const ready = (page: Page) => expect(page.locator("[data-testid=editor-status][data-state=ready]")).toBeVisible({ timeout: 30_000 });
async function setSource(page: Page, source: string) {
  await page.evaluate(async (source) => {
    const url = "/vendor/monaco/editor.js";
    const monaco = await import(url) as typeof import("monaco-editor");
    monaco.editor.getModels()[0].setValue(source);
  }, source);
}
async function run(page: Page) {
  await page.getByRole("button", { name: "Run", exact: true }).click();
  await expect(page.getByTestId("practice-verdict")).toBeVisible({ timeout: 60_000 });
}

test("a new visitor reaches the first single-concept problem in two actions", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Practise one rule at a time" }).click();
  await expect(page.getByTestId("single-concept-problem")).toHaveAttribute("data-problem-id", "basic_run_order");
  await expect(page.getByRole("button", { name: /Basics/ })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("problem-picker")).toHaveCount(0);
});

test("output and rule are judged separately, and completion survives reload", async ({ page }) => {
  await page.goto("/practice-path"); await ready(page);
  await run(page);
  await expect(page.getByTestId("practice-functional")).toHaveAttribute("data-status", "fail");
  await expect(page.getByTestId("practice-concept")).toHaveAttribute("data-status", "unavailable");
  await expect(page.getByTestId("practice-output")).toContainText("NameError");

  await setSource(page, practiceReferences.basic_run_order.bypasses[0]);
  await expect(page.getByTestId("practice-stale")).toBeVisible();
  await run(page);
  await expect(page.getByTestId("practice-verdict")).toContainText("Your output is correct; one learning goal is still missing.");
  await expect(page.getByTestId("practice-functional")).toHaveAttribute("data-status", "pass");
  await expect(page.getByTestId("practice-concept")).toHaveAttribute("data-status", "fail");
  await expect(page.getByTestId("practice-completed")).toHaveCount(0);

  await setSource(page, practiceReferences.basic_run_order.references[0]);
  await run(page);
  await expect(page.getByTestId("practice-verdict")).toHaveAttribute("data-complete", "true");
  await expect(page.getByTestId("practice-completed")).toBeVisible();
  await expect(page.getByText("1 of 19 basics done")).toBeVisible();

  await page.reload(); await ready(page);
  // The default is now the first unfinished problem, and the earlier one stays completed.
  await expect(page.getByTestId("single-concept-problem")).toHaveAttribute("data-problem-id", "basic_store_value");
  await page.getByRole("button", { name: "Choose problem ▾" }).click();
  await expect(page.getByRole("button", { name: /Put the lines in order\s*, completed/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /Store a value\s*, not started/ })).toBeVisible();
});

test("the picker works by keyboard and closes after a choice", async ({ page }) => {
  await page.goto("/practice-path"); await ready(page);
  const toggle = page.getByRole("button", { name: "Choose problem ▾" });
  await toggle.focus(); await page.keyboard.press("Enter");
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("problem-picker")).toHaveCount(0);
  await expect(toggle).toBeFocused();

  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: /Otherwise …/ }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("problem-picker")).toHaveCount(0);
  await expect(page.getByTestId("single-concept-problem")).toHaveAttribute("data-problem-id", "basic_else");
  // Nothing is locked: a later problem opens directly and is solvable.
  await ready(page);
  await setSource(page, practiceReferences.basic_else.bypasses[0]);
  await run(page);
  await expect(page.getByTestId("practice-concept")).toContainText("Write else: under the if");
  await setSource(page, practiceReferences.basic_else.references[0]);
  await run(page);
  await expect(page.getByTestId("practice-verdict")).toHaveAttribute("data-complete", "true");
});

test("the rule card opens beside the problem, and Combined opens a workspace", async ({ page }) => {
  await page.goto("/practice-path"); await ready(page);
  await page.getByRole("button", { name: /See the rule/ }).click();
  await expect(page.getByTestId("python-rule")).toHaveAttribute("data-rule-id", "run_order");

  await page.getByRole("button", { name: /Combined/ }).click();
  await expect(page.getByTestId("combined-problem")).toBeVisible();
  await page.getByRole("button", { name: "Choose problem ▾" }).click();
  await page.getByRole("button", { name: /Total student marks/ }).click();
  await page.getByRole("link", { name: "Open problem →" }).click();
  await expect(page).toHaveURL(/\/problem\/student-marks-total$/);
});

test("no gamified status: no percentages, stars, streaks or rankings", async ({ page }) => {
  await page.goto("/practice-path"); await ready(page);
  const text = await page.locator("main").innerText();
  expect(text).not.toMatch(/%|\bstreaks?\b|\bXP\b|\brank(ing)?\b|leaderboard|★/i);
});
