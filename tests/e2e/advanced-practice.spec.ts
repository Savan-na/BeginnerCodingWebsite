import { expect, test, type Page } from "@playwright/test";
import { advancedProblems } from "../../content/practice/advanced-problems";

// Advanced page (decision 0008 §3, Section 7.7, AC-32).
const ready = (page: Page) => expect(page.locator("[data-testid=editor-status][data-state=ready]")).toBeVisible({ timeout: 30_000 });
/** Sets the code of the file whose tab is open. */
async function setSource(page: Page, source: string) {
  await page.evaluate(async (source) => {
    const url = "/vendor/monaco/editor.js";
    const monaco = await import(url) as typeof import("monaco-editor");
    monaco.editor.getEditors()[0].getModel()!.setValue(source);
  }, source);
}
async function open(page: Page, id: string) {
  await page.goto("/practice-path");
  await page.evaluate((id) => localStorage.setItem("beginner-coding-practice-nav-v1", JSON.stringify({ advancedId: id })), id);
  await page.goto("/practice-path/advanced");
  await expect(page.getByTestId("advanced-problem")).toHaveAttribute("data-problem-id", id);
  await ready(page);
}
async function run(page: Page) {
  await page.getByRole("button", { name: "Run", exact: true }).click();
  await expect(page.getByTestId("practice-verdict")).toBeVisible({ timeout: 60_000 });
}
const waitForTests = (page: Page) => expect(page.locator(".five-edges li[data-status=waiting]")).toHaveCount(0, { timeout: 90_000 });
const problem = (id: string) => advancedProblems.find((p) => p.id === id)!;
const reference = (id: string, file = "main.py") => problem(id).reference.find((f) => f.name === file)!.source;

test("Advanced opens from the switch: problem, sentences to order, then pseudocode", async ({ page }) => {
  await page.goto("/practice-path"); await ready(page);
  await page.getByTestId("mode-advanced").click();
  await expect(page).toHaveURL(/\/practice-path\/advanced$/);
  await expect(page.getByTestId("mode-advanced")).toHaveAttribute("aria-current", "page");
  await expect(page.getByRole("tab", { name: /Solve by hand/ })).toHaveCount(0);
  await expect(page.getByTestId("pseudocode-waiting")).toBeVisible();
  await expect(page.getByTestId("show-answer")).toHaveCount(0);
  // Check order explains without moving anything; Show the correct order restores it.
  await page.getByRole("button", { name: "Check order" }).click();
  await expect(page.getByTestId("arrange-thinking-finding")).toHaveAttribute("data-status", "fix");
  await page.getByRole("button", { name: "Show the correct order" }).click();
  await expect(page.getByTestId("advanced-pseudocode")).toBeVisible();
  await page.getByRole("button", { name: "Check order" }).click();
  await expect(page.getByTestId("arrange-thinking-finding")).toHaveAttribute("data-status", "pass");
});

test("sentences move by keyboard, and only this problem's Python rules are shown", async ({ page }) => {
  await open(page, "advanced_bank_account");
  const board = page.getByTestId("arrange-thinking");
  const first = await board.locator(".arrange-list > li").first().getAttribute("data-card-id");
  await board.locator(".arrange-list > li").nth(1).getByRole("button", { name: /^Move up:/ }).focus();
  await page.keyboard.press("Enter");
  await expect(board.locator(".arrange-list > li").nth(1)).toHaveAttribute("data-card-id", first!);
  const rules = page.getByTestId("python-rules").getByRole("group", { name: "Python rules" }).getByRole("button");
  await expect(rules).toHaveCount(problem("advanced_bank_account").rules.length);
  await expect(rules.filter({ hasText: "Make your own type" })).toHaveCount(1);
});

test("a correct answer passes the main data and every test case, and completion survives reload", async ({ page }) => {
  await open(page, "advanced_word_count");
  await setSource(page, reference("advanced_word_count"));
  await run(page);
  await waitForTests(page);
  await expect(page.getByTestId("practice-edges")).toHaveAttribute("data-status", "pass");
  await expect(page.getByTestId("practice-verdict")).toHaveAttribute("data-complete", "true");
  await page.getByTestId("results-tab-passes").click();
  await expect(page.getByTestId("five-trace")).toBeVisible();
  await expect(page.getByTestId("results-tab-tests")).toContainText("✓");
  await expect(page.getByTestId("practice-completed")).toHaveAttribute("data-answer-viewed", "false");
  await expect(page.getByTestId("next-problem")).toBeVisible();
  await page.reload(); await ready(page);
  await expect(page.getByTestId("practice-completed")).toContainText("Completed");
});

test("the reference answer appears only after a Run, never edits the code, and is recorded with completion", async ({ page }) => {
  await open(page, "advanced_grade_report");
  await expect(page.getByTestId("show-answer")).toHaveCount(0);
  await run(page);
  await page.getByTestId("show-answer").click();
  await expect(page.getByTestId("reference-answer")).toContainText("def grade(score):");
  const code = await page.evaluate(async () => { const url = "/vendor/monaco/editor.js"; const m = await import(url) as typeof import("monaco-editor"); return m.editor.getEditors()[0].getModel()!.getValue(); });
  expect(code).not.toContain("def grade");
  await setSource(page, reference("advanced_grade_report"));
  await run(page);
  await waitForTests(page);
  await expect(page.getByTestId("practice-completed")).toHaveAttribute("data-answer-viewed", "true");
  await expect(page.getByTestId("practice-completed")).toContainText("after viewing the reference answer");
});

test("several files run together, and an error names the file it came from", async ({ page }) => {
  await open(page, "advanced_cart_files");
  await expect(page.getByRole("tab", { name: "cart.py" })).toBeVisible();
  await setSource(page, reference("advanced_cart_files"));
  await page.getByRole("tab", { name: "cart.py" }).click(); await ready(page);
  await setSource(page, reference("advanced_cart_files", "cart.py").replace("price * quantity", "price * amount"));
  await run(page);
  await expect(page.getByTestId("practice-output")).toContainText("NameError");
  await expect(page.getByTestId("practice-output")).toContainText("cart.py, line 2");
  await setSource(page, reference("advanced_cart_files", "cart.py"));
  await run(page);
  await expect(page.getByTestId("practice-output")).toHaveText("46");
  await waitForTests(page);
  await expect(page.getByTestId("practice-verdict")).toHaveAttribute("data-complete", "true");
  // Switching files keeps each file's code.
  await page.getByRole("tab", { name: "main.py" }).click(); await ready(page);
  await expect(page.locator(".monaco-editor .view-lines")).toContainText("from cart import cart_total");
});

test("test cases refuse an edited given-data line and leave the main Run unaffected", async ({ page }) => {
  await open(page, "advanced_points_table");
  await setSource(page, reference("advanced_points_table").replace("(\"Lions\", \"Bears\", 2, 1)", "(\"Lions\", \"Bears\", 9, 1)"));
  await run(page);
  await expect(page.getByTestId("edges-unavailable")).toContainText("given-data line was changed", { timeout: 30_000 });
  await expect(page.getByTestId("practice-functional")).toHaveAttribute("data-status", "pass");
});

test("the plan sits above the code, locked until the sentences are in order, then unlocks and comes forward", async ({ page }) => {
  await open(page, "advanced_word_count");
  const view = page.getByTestId("advanced-problem");
  await expect(view).toHaveAttribute("data-guide-lit", "problem");
  await expect(view).toHaveAttribute("data-guide-next", "thinking");
  const panel = page.getByTestId("plan-region");
  await expect(panel).toHaveAttribute("data-locked", "true");
  await expect(page.getByTestId("pseudocode-waiting")).toBeVisible();
  await expect(page.getByTestId("advanced-pseudocode")).toHaveCount(0);
  const column = (await page.locator(".practice-code").boundingBox())!.height;
  expect((await panel.boundingBox())!.height).toBeLessThanOrEqual(column / 4 + 1);
  await page.locator("#thinking-heading").click();
  await expect(view).toHaveAttribute("data-guide-next", "rules");
  await page.getByRole("button", { name: "Show the correct order" }).click();
  await expect(panel).toHaveAttribute("data-locked", "false");
  await expect(page.getByTestId("advanced-pseudocode")).toContainText("function count_words(text):");
  await expect(view).toHaveAttribute("data-guide-lit", "problem plan");
  await expect(view).toHaveAttribute("data-guide-next", "code");
  expect((await panel.boundingBox())!.height).toBeLessThanOrEqual(column / 4 + 1);
});

test("the results under Run collapse and expand", async ({ page }) => {
  await open(page, "advanced_word_count");
  await expect(page.getByTestId("results-dock")).toBeHidden();
  await run(page);
  await page.getByTestId("results-toggle").click();
  await expect(page.getByTestId("practice-verdict")).toBeHidden();
  await page.getByTestId("results-toggle").click();
  await expect(page.getByTestId("practice-verdict")).toBeVisible();
});

test("the plan is at the top of the code side, with the shared bar buttons", async ({ page }) => {
  await open(page, "advanced_word_count");
  const panel = (await page.locator(".practice-code [data-testid=plan-region]").boundingBox())!;
  const editor = (await page.locator(".practice-editor").boundingBox())!;
  expect(panel.y + panel.height).toBeLessThanOrEqual(editor.y + 1);
  await expect(page.locator(".practice-brief [data-testid=plan-region]")).toHaveCount(0);
  await expect(page.locator(".workspace-bar h1")).toHaveText(problem("advanced_word_count").title);
  await expect(page.getByTestId("all-bright")).toBeVisible();
  await page.getByRole("button", { name: "Hide plan" }).click();
  await expect(page.getByTestId("pseudocode-waiting")).toBeHidden();
  await page.getByRole("button", { name: "Show plan" }).click();
  await expect(page.getByTestId("pseudocode-waiting")).toBeVisible();
});

test("results are tabs: Output, Test cases and Each pass", async ({ page }) => {
  await open(page, "advanced_word_count");
  await run(page);
  await expect(page.getByRole("tab", { name: /Output/ })).toHaveAttribute("aria-selected", "true");
  await page.getByTestId("results-tab-tests").click();
  await expect(page.getByTestId("five-edges")).toBeVisible();
  await expect(page.getByTestId("practice-verdict")).toBeHidden();
  await page.getByTestId("results-tab-passes").click();
  await expect(page.getByTestId("passes-empty")).toBeVisible();
});
