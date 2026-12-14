import { expect, test, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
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
  await expect(page.getByTestId("practice-verdict")).toBeAttached({ timeout: 60_000 });
  // Results are tabs (decision 0010): the verdict is under Check.
  await page.getByTestId("results-tab-check").click();
  await expect(page.getByTestId("practice-verdict")).toBeVisible();
}

test("a new visitor reaches the first single-concept problem in two actions", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Choose a stage", exact: true }).click();
  await page.getByTestId("stage-open").click();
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
  await expect(page.getByText("1 of 34 basics done")).toBeVisible();

  await page.reload(); await ready(page);
  // The default is now the first unfinished problem, and the earlier one stays completed.
  await expect(page.getByTestId("single-concept-problem")).toHaveAttribute("data-problem-id", "basic_store_value");
  await page.getByRole("button", { name: "Choose problem" }).click();
  await expect(page.getByRole("button", { name: /Put the lines in order\s*, completed/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /Store a value\s*, not started/ })).toBeVisible();
});

test("the picker works by keyboard and closes after a choice", async ({ page }) => {
  await page.goto("/practice-path"); await ready(page);
  const toggle = page.getByRole("button", { name: "Choose problem" });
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

test("the problem's rule is open beside the problem, and only the rules it uses are listed", async ({ page }) => {
  await page.goto("/practice-path"); await ready(page);
  await expect(page.getByTestId("python-rule")).toHaveAttribute("data-rule-id", "run_order");
  const chips = page.getByTestId("python-rules").getByRole("group", { name: "Python rules" }).getByRole("button");
  await expect(chips).toHaveCount(2);
  await expect(chips.filter({ hasText: "Store a value" })).toHaveCount(0);
  await chips.nth(1).click();
  await expect(page.getByTestId("python-rule")).toHaveAttribute("data-rule-id", "print");
});

test("Combined opens a workspace directly, and the learner can switch and return", async ({ page }) => {
  await page.goto("/practice-path"); await ready(page);
  await page.getByRole("button", { name: "Choose problem" }).click();
  await page.getByTestId("problem-picker").getByRole("button", { name: /Write text/ }).click();
  await expect(page.getByTestId("single-concept-problem")).toHaveAttribute("data-problem-id", "basic_text");

  await page.getByTestId("mode-combined").click();
  await expect(page).toHaveURL(/\/problem\/add-two-numbers\?from=path$/);
  const bar = page.getByTestId("practice-path-bar");
  await expect(bar.getByRole("link", { name: /Combined/ })).toHaveAttribute("aria-current", "page");
  await bar.getByRole("button", { name: "Choose problem" }).click();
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
  const boxes = async () => Promise.all([".nav-home", ".nav-path", "[data-testid=mode-combined]", "[data-testid=mode-advanced]", ".site-nav .picker > button"].map(async (selector) => {
    const box = (await page.locator(selector).boundingBox())!;
    return [Math.round(box.x), Math.round(box.y)];
  }));
  await page.goto("/practice-path"); await ready(page);
  const onPath = await boxes();
  await page.getByTestId("mode-combined").click();
  await expect(page).toHaveURL(/from=path$/);
  await expect(page.getByTestId("practice-path-bar")).toBeVisible();
  expect(await boxes()).toEqual(onPath);
  await page.getByTestId("mode-advanced").click();
  await expect(page.getByTestId("advanced-problem")).toBeVisible(); await ready(page);
  expect(await boxes()).toEqual(onPath);
  // Home is the first control on every learner page, including a workspace opened directly.
  await page.goto("/problem/add-two-numbers");
  await expect(page.locator(".workspace-bar > :first-child .nav-home")).toBeVisible();
});

// Guided focus, pseudocode and the results area (decision 0008 §4–§5, PROMPTS 24–25).
test("Basics: the problem stays highlighted, rules, plan then code are cued, and code stays highlighted once chosen", async ({ page }) => {
  await page.goto("/practice-path"); await ready(page);
  const view = page.getByTestId("single-concept-problem");
  await expect(view).toHaveAttribute("data-guide-lit", "problem");
  await expect(view).toHaveAttribute("data-guide-next", "rules");
  await expect(page.getByTestId("practice-pseudocode")).toHaveText("stars ← 8\nprint stars");
  await page.locator("[data-focus-region=rules] .section-label").click();
  await expect(view).toHaveAttribute("data-guide-lit", "problem rules");
  await expect(view).toHaveAttribute("data-guide-next", "plan");
  await page.locator("#plan-heading").click();
  await expect(view).toHaveAttribute("data-guide-lit", "problem plan");
  await expect(view).toHaveAttribute("data-guide-next", "code");
  await page.locator(".monaco-editor .view-lines").click();
  await expect(view).toHaveAttribute("data-guide-lit", "problem code");
  await page.locator("[data-focus-region=rules] .section-label").click();
  await expect(view).toHaveAttribute("data-guide-lit", "problem rules code");
  // Results appear only after Run, highlighted, and can be collapsed, expanded and resized.
  await expect(page.getByTestId("results-dock")).toBeHidden();
  await run(page);
  await expect(view).toHaveAttribute("data-guide-lit", "problem results code");
  await page.getByTestId("results-toggle").click();
  await expect(page.getByTestId("practice-verdict")).toBeHidden();
  await expect(page.getByTestId("splitter-results")).toHaveCount(0);
  await page.getByTestId("results-toggle").click();
  await expect(page.getByTestId("practice-verdict")).toBeVisible();
  const dock = page.getByTestId("results-dock"), before = (await dock.boundingBox())!.height;
  await page.getByTestId("splitter-results").focus();
  for (let i = 0; i < 4; i++) await page.keyboard.press("ArrowUp");
  await expect.poll(async () => (await dock.boundingBox())!.height).toBeGreaterThan(before + 60);
});

test("Combined: anatomy, rules, plan and code are cued in order, and the pseudocode is indented like code", async ({ page }) => {
  await page.goto("/problem/student-marks-total?from=path"); await ready(page);
  const view = page.getByTestId("local-attempt");
  await expect(view).toHaveAttribute("data-guide-lit", "problem");
  await expect(view).toHaveAttribute("data-guide-next", "anatomy");
  await page.locator("#anatomy-heading").click();
  await expect(view).toHaveAttribute("data-guide-next", "rules");
  await page.locator("#rules-heading").click();
  await expect(view).toHaveAttribute("data-guide-next", "plan");
  await page.locator("#plan-heading").click();
  await expect(view).toHaveAttribute("data-guide-next", "code");
  const plan = page.locator(".plan-region");
  if (await page.getByRole("button", { name: "Show plan" }).isVisible()) await page.getByRole("button", { name: "Show plan" }).click();
  const summary = plan.locator("summary", { hasText: "Pseudocode" });
  if (!(await plan.locator("details:has(.pseudocode-list)").evaluate((d) => (d as HTMLDetailsElement).open))) await summary.click();
  await expect(plan.locator(".pseudocode-list li[data-indent='1']")).toHaveText("total ← total + mark");
  await expect(plan.locator(".pseudocode-list li").first()).toHaveText("marks ← the student marks");
});

test("Combined: All bright turns the guided dimming off, is remembered, and Focus on a step turns it off", async ({ page }) => {
  await page.goto("/problem/student-marks-total?from=path"); await ready(page);
  const view = page.getByTestId("local-attempt");
  await page.getByTestId("all-bright").click();
  await expect(page.getByTestId("all-bright")).toHaveAttribute("aria-pressed", "true");
  await expect(view).not.toHaveAttribute("data-guided", "");
  await expect(page.locator("[data-focus-region=anatomy]")).toHaveCSS("opacity", "1");
  await page.reload(); await ready(page);
  await expect(page.getByTestId("all-bright")).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Focus on a step" }).click();
  await expect(page.getByTestId("all-bright")).toHaveAttribute("aria-pressed", "false");
});

// One layout for every problem page (decision 0010, PROMPTS 31–34).
test("Basics: title in the top bar, Plan, the Code bar's ⋯ menu, results tabs and Next problem", async ({ page }) => {
  await page.goto("/practice-path"); await ready(page);
  await expect(page.locator(".workspace-bar h1")).toHaveText("Put the lines in order");
  await expect(page.getByTestId("plan-region")).toContainText("stars ← 8");
  await expect(page.getByRole("button", { name: "Stop", exact: true })).toBeDisabled();
  // Reset asks first, and Restore puts back the exact earlier code.
  await setSource(page, "print('mine')\n");
  await page.getByTestId("code-options").click();
  await page.getByRole("button", { name: /^Reset code/ }).click();
  await page.getByTestId("confirm-code-action").click();
  await expect(page.locator(".monaco-editor .view-lines")).toContainText("print(stars)");
  await page.getByTestId("code-options").click();
  await page.getByRole("button", { name: /^Restore code from before reset/ }).click();
  await page.getByTestId("confirm-code-action").click();
  await expect(page.locator(".monaco-editor .view-lines")).toContainText("print('mine')");
  // Output and Check are tabs; Next problem → appears once the problem is completed.
  await expect(page.getByTestId("next-problem")).toHaveCount(0);
  await setSource(page, practiceReferences.basic_run_order.references[0]);
  await run(page);
  await expect(page.getByTestId("results-tab-check")).toContainText("✓");
  await page.getByTestId("results-tab-output").click();
  await expect(page.getByTestId("practice-output")).toHaveText("8");
  await expect(page.getByTestId("practice-verdict")).toBeHidden();
  await page.getByTestId("next-problem").click();
  await expect(page.getByTestId("single-concept-problem")).toHaveAttribute("data-problem-id", "basic_store_value");
});

test("Combined: Stop is always shown, and the results collapse to their bar instead of closing", async ({ page }) => {
  await page.goto("/problem/add-two-numbers?from=path"); await ready(page);
  await expect(page.getByRole("button", { name: "Stop", exact: true })).toBeDisabled();
  await expect(page.getByRole("heading", { name: /Think it through/ })).toBeVisible();
  await expect(page.getByTestId("context-pane")).toBeHidden();
  await setSource(page, "first = 5\nsecond = 10\ntotal = first + second\nprint(total)\n");
  await page.getByRole("button", { name: "Run", exact: true }).click();
  await expect(page.getByTestId("stdout")).toHaveText("15\n", { timeout: 60_000 });
  await page.getByTestId("results-toggle").click();
  await expect(page.getByTestId("context-pane")).toBeVisible();
  await expect(page.getByTestId("stdout")).toBeHidden();
  await page.getByTestId("results-toggle").click();
  await expect(page.getByTestId("stdout")).toBeVisible();
  // Both checks pass: Next problem → opens the next Combined problem on the path.
  await expect(page.getByTestId("next-problem")).toBeVisible();
  await page.getByTestId("next-problem").click();
  await expect(page).toHaveURL(/from=path$/);
  await expect(page).not.toHaveURL(/add-two-numbers/);
});

// Learning report and export controls (decision 0009, PROMPTS 26).
test("a mistake and its fix reach the learning report, and the raw export includes the review record", async ({ page }) => {
  await page.goto("/practice-path"); await ready(page);
  // The untouched starter is not recorded; the learner's own wrong version is.
  await setSource(page, "print(stars)\nstars = 9\n");
  await run(page);
  await setSource(page, practiceReferences.basic_run_order.references[0]);
  await run(page);
  await expect(page.getByTestId("practice-verdict")).toHaveAttribute("data-complete", "true");

  await page.getByTestId("report-data-toggle").click();
  const reportDownload = page.waitForEvent("download");
  await page.getByTestId("download-report").click();
  const report = await reportDownload;
  expect(report.suggestedFilename()).toBe("beginner-coding-learning-report.html");
  const html = await readFile((await report.path())!, "utf8");
  expect(html).toContain("Where my mistakes come from");
  expect(html).toContain("NameError: name 'stars' is not defined");
  expect(html).toContain("Python stopped here");
  expect(html).not.toMatch(/<script|src=|href="http/i);
  await expect(page.getByTestId("learner-data-notice")).toContainText("Learning report created");

  const rawDownload = page.waitForEvent("download");
  await page.getByRole("button", { name: /^Download raw data \(JSON\)/ }).click();
  const raw = JSON.parse(await readFile((await (await rawDownload).path())!, "utf8"));
  const review = raw.local.find((r: { kind: string }) => r.kind === "practice-review");
  expect(review.value.problems[0]).toMatchObject({ problemId: "basic_run_order", tier: "basic" });
  expect(review.value.problems[0].mistakes[0]).toMatchObject({ kind: "error", errorType: "NameError" });
  // Escape closes the panel and returns focus to its button.
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("report-data-toggle")).toBeFocused();
  await expect(page.getByTestId("download-report")).toHaveCount(0);
});
