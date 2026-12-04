import { expect, test } from "@playwright/test";

test("homepage separates guest status, export and deletion; examples are labelled previews", async ({ page }) => {
  await page.goto("/");
  const card = page.getByTestId("cloud-account");
  await expect(card).toHaveClass(/homepage-data-card/);
  await expect(card.getByRole("heading", { name: "Learning status" })).toBeVisible();
  await expect(card.getByTestId("cloud-save-status")).toContainText("Cloud saving is unavailable");
  await expect(card.getByRole("button", { name: "Export learning data", exact: true })).toBeEnabled();
  await card.getByRole("button", { name: "Delete learning data", exact: true }).press("Enter");
  await expect(card.getByRole("dialog")).toBeVisible();
  await card.getByRole("button", { name: "Keep learning data", exact: true }).press("Escape");
  await expect(card.getByRole("button", { name: "Delete learning data", exact: true })).toBeFocused();
  await expect(card.locator(".account-deletion-note")).toHaveCount(0);
  await expect(card).toContainText("Your work stays on this device when local saving succeeds");
  await expect(page.getByLabel("Choose an action example")).toContainText("print(score)");
  await expect(page.getByLabel("Code arrangement example").locator("li")).toHaveCount(3);
  await expect(page.getByLabel("Execution observation example")).toContainText("Preview, not a live run");
  for (const width of [1440, 800, 600, 375]) {
    await page.setViewportSize({ width, height: 1000 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  }
  await page.screenshot({ path: "test-results/pedagogical-home-narrow.png", fullPage: true });
  await page.goto("/practice");
  await expect(page.getByTestId("cloud-account")).not.toHaveClass(/homepage-data-card/);
});

test("UNDERSTAND joins current code to actual state changes and output, with no invented run", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("tab", { name: "UNDERSTAND", exact: true }).press("Enter");
  await expect(page.getByLabel("Code side")).toContainText("print(reading)");
  await expect(page.getByLabel("Explanation side")).toContainText("Record the execution first");
  await expect(page.getByTestId("execution-story")).toHaveCount(0);
  await page.getByRole("tab", { name: "ARRANGE", exact: true }).press("Enter");
  for (let i = 0; i < 2; i++) await page.getByRole("button", { name: "Move down output", exact: true }).press("Enter");
  await page.getByRole("button", { name: "Indent output", exact: true }).press("Enter");
  await page.getByRole("tab", { name: "RUN", exact: true }).press("Enter");
  await page.getByRole("button", { name: "Run Python", exact: true }).press("Enter");
  await expect(page.getByTestId("demo-runtime")).toHaveText(/Run finished/, { timeout: 70000 });
  await page.getByRole("tab", { name: "UNDERSTAND", exact: true }).press("Enter");
  await expect(page.getByTestId("execution-story")).toContainText("18 → 21");
  await expect(page.getByTestId("execution-story").locator(".story-output")).toHaveText(["Output: 18\n", "Output: 21\n", "Output: 19\n"]);
  await expect(page.getByLabel("Explanation side")).toContainText("18\n21\n19");
  await page.screenshot({ path: "test-results/pedagogical-understand-desktop.png", fullPage: true });
});

test("actual reassignment inspection shows 7 then 9, structured answer feedback, and no idle state labels", async ({ page }) => {
  const executed: Array<{ source: string; mode: string }> = [];
  await page.addInitScript(() => {
    const Native = window.Worker;
    const messages: Array<{ source: string; mode: string }> = [];
    Object.assign(window, { inspectionExecutions: messages });
    window.Worker = class extends Native {
      postMessage(message: { type?: string; source?: string; mode?: string }) {
        if (message.type === "execute") messages.push({ source: message.source!, mode: message.mode! });
        super.postMessage(message);
      }
    };
  });
  await page.goto("/inspect/micro-interactions");
  await page.getByLabel("Authored item", { exact: true }).selectOption("micro_py_two_assignments");
  await expect(page.getByTestId("knowledge-point")).toHaveText("Knowledge point: Variable reassignment");
  await expect(page.getByTestId("task-instruction")).toHaveText("Read the code and enter the final value of score.");
  await expect(page.locator(".micro-prompt")).toContainText("game");
  await expect(page.getByTestId("micro-runtime")).toHaveCount(0);
  await page.getByRole("button", { name: "Inspect execution", exact: true }).press("Enter");
  await expect(page.getByTestId("micro-runtime")).toHaveText("Execution complete", { timeout: 70000 });
  await expect(page.getByTestId("execution-story")).toContainText("not set → 7");
  await expect(page.getByTestId("execution-story")).toContainText("7 → 9");
  await expect(page.getByTestId("execution-final")).toContainText("score9");
  executed.push(...await page.evaluate(() => (window as unknown as { inspectionExecutions: Array<{ source: string; mode: string }> }).inspectionExecutions));
  expect(executed).toEqual([{ source: "score = 7\nscore = 9", mode: "trace" }]);
  await page.getByLabel("Final score", { exact: true }).fill("16");
  await page.getByRole("button", { name: "Check answer", exact: true }).press("Enter");
  await expect(page.getByTestId("feedback-verdict")).toHaveText("Incorrect");
  await expect(page.getByTestId("feedback-answer")).toHaveText("Correct answer: 9");
  await expect(page.getByTestId("feedback-explanation")).toHaveText("score = 9 replaces the earlier value 7. The final value is 9.");
  await expect(page.getByTestId("micro-feedback")).toContainText("Key rule:");
  await page.getByLabel("Final score", { exact: true }).fill("9");
  await page.getByRole("button", { name: "Check answer", exact: true }).press("Enter");
  await expect(page.getByTestId("feedback-verdict")).toHaveText("Correct");
  await expect(page.getByTestId("feedback-answer")).toHaveCount(0);
  await page.setViewportSize({ width: 600, height: 1000 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  await page.screenshot({ path: "test-results/pedagogical-inspection.png", fullPage: true });
});

test("Quick Practice labels its knowledge point and keeps retry and explicit Next task", async ({ page }) => {
  await page.goto("/session?start=1");
  await expect(page.getByTestId("knowledge-point")).toHaveText("Knowledge point: Assignment");
  await expect(page.getByRole("button", { name: "Next task", exact: true })).toBeDisabled();
  await page.getByLabel("Receiving name", { exact: true }).selectOption("print");
  await page.getByRole("button", { name: "Check answer", exact: true }).press("Enter");
  await expect(page.getByTestId("feedback-verdict")).toHaveText("Incorrect");
  await expect(page.getByTestId("feedback-answer")).toHaveText("Correct answer: score");
  await expect(page.getByTestId("session-progress")).toHaveText("Task 1 of 13");
  await page.getByLabel("Receiving name", { exact: true }).selectOption("score");
  await page.getByRole("button", { name: "Check answer", exact: true }).press("Enter");
  await expect(page.getByTestId("feedback-verdict")).toHaveText("Correct");
  await page.getByRole("button", { name: "Next task", exact: true }).press("Enter");
  await expect(page.getByTestId("session-progress")).toHaveText("Task 2 of 13");
});
