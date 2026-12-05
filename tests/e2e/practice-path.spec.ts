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
  await expect(page.getByRole("link", { name: /Basics/ })).toHaveAttribute("aria-current", "page");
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
  await page.getByTestId("problem-picker").getByRole("button", { name: /Otherwise …/ }).focus();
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

test("the problem's rule is open beside the problem, with every other rule one click away", async ({ page }) => {
  await page.goto("/practice-path"); await ready(page);
  await expect(page.getByTestId("python-rule")).toHaveAttribute("data-rule-id", "run_order");
  await page.getByRole("button", { name: "Store a value", exact: true }).click();
  await expect(page.getByTestId("python-rule")).toHaveAttribute("data-rule-id", "store_value");
});

test("Combined opens a workspace directly, and the learner can switch and return", async ({ page }) => {
  await page.goto("/practice-path"); await ready(page);
  await page.getByRole("button", { name: "Choose problem ▾" }).click();
  await page.getByTestId("problem-picker").getByRole("button", { name: /Write text/ }).click();
  await expect(page.getByTestId("single-concept-problem")).toHaveAttribute("data-problem-id", "basic_text");

  await page.getByTestId("mode-combined").click();
  await expect(page).toHaveURL(/\/problem\/add-two-numbers\?from=path$/);
  const bar = page.getByTestId("practice-path-bar");
  await expect(bar.getByRole("link", { name: /Combined/ })).toHaveAttribute("aria-current", "page");
  await bar.getByRole("button", { name: "Choose problem ▾" }).click();
  await page.getByRole("link", { name: /Total student marks/ }).click();
  await expect(page).toHaveURL(/\/problem\/student-marks-total\?from=path$/);

  await page.getByTestId("practice-path-bar").getByRole("link", { name: "Practice path", exact: true }).click();
  await expect(page.getByTestId("single-concept-problem")).toHaveAttribute("data-problem-id", "basic_text");
  // Combined now reopens the combined problem opened last.
  await page.getByTestId("mode-combined").click();
  await expect(page).toHaveURL(/\/problem\/student-marks-total\?from=path$/);
  await page.goBack();
  await expect(page.getByTestId("single-concept-problem")).toBeVisible();
});

test("a workspace opened directly shows no practice path bar", async ({ page }) => {
  await page.goto("/problem/add-two-numbers");
  await expect(page.getByTestId("editor-status")).toHaveAttribute("data-state", "ready", { timeout: 30_000 });
  await expect(page.getByTestId("practice-path-bar")).toHaveCount(0);
});

test("no gamified status: no percentages, stars, streaks or rankings", async ({ page }) => {
  await page.goto("/practice-path"); await ready(page);
  const text = await page.locator("main").innerText();
  expect(text).not.toMatch(/%|\bstreaks?\b|\bXP\b|\brank(ing)?\b|leaderboard|★/i);
});

test("shared controls sit in the same place on the practice path and in a workspace opened from it", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  const boxes = async () => Promise.all([".nav-home", ".nav-path", "[data-testid=mode-combined]", ".site-nav .picker > button"].map(async (selector) => {
    const box = (await page.locator(selector).boundingBox())!;
    return [Math.round(box.x), Math.round(box.y)];
  }));
  await page.goto("/practice-path"); await ready(page);
  const onPath = await boxes();
  await page.getByTestId("mode-combined").click();
  await expect(page).toHaveURL(/from=path$/);
  await expect(page.getByTestId("practice-path-bar")).toBeVisible();
  expect(await boxes()).toEqual(onPath);
  // Home is the first control on every learner page, including a workspace opened directly.
  await page.goto("/problem/add-two-numbers");
  await expect(page.locator(".workspace-bar > :first-child .nav-home")).toBeVisible();
});
