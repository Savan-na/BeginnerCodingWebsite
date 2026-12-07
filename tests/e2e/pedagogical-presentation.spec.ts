import { expect, test } from "@playwright/test";
import { answerTask, answerWarmUp } from "./quick-answer";
import { validateM12Bundle } from "../../content/m12-bundle";
import { openLegacyQuickPractice } from "./legacy-quick-practice";
const bundle = validateM12Bundle();

test("data page separates guest status, export and deletion; homepage reflows without the data panel", async ({ page }) => {
  // Decision 0011 §3: the full account and data panel lives on /data; the homepage keeps the compact footer.
  await page.goto("/");
  await expect(page.getByTestId("cloud-account")).not.toHaveClass(/homepage-data-card/);
  await page.goto("/data");
  const card = page.getByTestId("cloud-account");
  await expect(card).toHaveClass(/homepage-data-card/);
  await expect(card.getByRole("heading", { name: "Learning status" })).toBeVisible();
  await expect(card.getByTestId("cloud-save-status")).not.toBeEmpty();
  await expect(card.getByRole("button", { name: "Export learning data", exact: true })).toBeEnabled();
  await card.getByRole("button", { name: "Delete learning data", exact: true }).press("Enter");
  await expect(card.getByRole("dialog")).toBeVisible();
  await card.getByRole("button", { name: "Keep learning data", exact: true }).press("Escape");
  await expect(card.getByRole("button", { name: "Delete learning data", exact: true })).toBeFocused();
  if (await card.locator(".account-deletion-note").count()) {
    await expect(card.locator(".account-deletion-note")).toContainText("Deleting learning data keeps your sign-in account");
    await expect(card).toContainText("Your records are private");
  } else {
    await expect(card).toContainText("Your work stays on this device when local saving succeeds");
  }
  await page.goto("/");
  await expect(page.getByTestId("stage-carousel")).toBeVisible();
  for (const width of [1440, 800, 600, 375]) {
    await page.setViewportSize({ width, height: 1000 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  }
  await page.screenshot({ path: "test-results/pedagogical-home-narrow.png", fullPage: true });
  await page.goto("/session?new=1");
  await expect(page.getByTestId("cloud-account")).not.toHaveClass(/homepage-data-card/);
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
  await expect(page.getByTestId("feedback-verdict")).toHaveText("Not quite");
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
  await openLegacyQuickPractice(page);
  await answerWarmUp(page);
  await page.getByRole("button", { name: "Next task", exact: true }).press("Enter");
  await expect(page.getByTestId("session-progress")).toContainText("Task 2 of 13");
  await expect(page.getByTestId("task-type")).toContainText("Assignment");
  await expect(page.getByRole("button", { name: "Next task", exact: true })).toBeDisabled();
  const item = bundle.micros.find((m) => m.id === "micro_py_assignment_role")!;
  await answerTask(page, item, { name: "print" });
  await expect(page.getByTestId("feedback-verdict")).toHaveText("Not quite");
  await expect(page.getByTestId("feedback-answer")).toHaveText("Answer: score");
  await expect(page.getByTestId("session-progress")).toContainText("Task 2 of 13");
  await answerTask(page, item);
  await expect(page.getByTestId("feedback-verdict")).toHaveText("Right");
  await page.getByRole("button", { name: "Next task", exact: true }).press("Enter");
  await expect(page.getByTestId("session-progress")).toContainText("Task 3 of 13");
});
