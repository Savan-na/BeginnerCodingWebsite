import { microCopy } from "../../lib/presentation/micro-copy";
import { test, expect, type Page } from "@playwright/test";
import { validateM12Bundle } from "../../content/m12-bundle";
import { planSession } from "../../lib/session/planner";
import { startSession, submitTask, finishTask, navigateTask } from "../../lib/session/state";
import { warmUpItems } from "../../content/interactions/warm-up";

const bundle = validateM12Bundle();
async function start(page: Page) {
  await page.goto("/");
  await page.getByRole("link", { name: "Start Quick Practice", exact: true }).press("Enter");
  await page.getByRole("button", { name: "Continue without a timer" }).click();
  await expect(page.getByTestId("session-save")).toHaveText("Saved on this device.");
}

test("landing explains the flow and keyboard entry opens a task with its orientation", async ({ page }) => {
  const requests: string[] = []; page.on("request", r => requests.push(r.url()));
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Learn Python by thinking in steps", exact: true })).toBeVisible();
  // Decision 0011 §3 revised (PROMPTS 42–48): Quick Start, the staged-training carousel, a demo row per stage feature, the road.
  await expect(page.getByTestId("stage-carousel")).toBeVisible();
  await expect(page.getByTestId("feature-demos").locator(".feat-row")).toHaveCount(9);
  await expect(page.getByRole("heading", { name: "Basics", exact: true })).toBeAttached();
  await expect(page.getByRole("heading", { name: "Combined", exact: true })).toBeAttached();
  await expect(page.getByRole("heading", { name: "Advanced", exact: true })).toBeAttached();
  await expect(page.getByTestId("roadmap").locator(".stop-link")).toHaveCount(16);
  await page.getByRole("link", { name: "Start Quick Practice", exact: true }).press("Enter");
  // Decision 0017: Start opens the first of twelve distinct scenes directly.
  await expect(page).toHaveURL(/\/session\?/);
  await page.getByRole("button", { name: "Continue without a timer" }).click();
  await expect(page.getByTestId("session-progress")).toContainText("Question 1 of 12 · Catch the line that stores a value");
  await expect(page.getByTestId("twelve-scene")).toHaveAttribute("data-method","bubbles");
  await expect(page.getByRole("heading", { level: 2 })).toHaveText(/\S/);
  expect(requests.some(url => /pyodide.asm.wasm|vendor\/monaco/.test(url))).toBe(false);
});

test("every micro form has a readable, distinct instruction and Lab distinguishes arranging from observing", async ({ page }) => {
  await page.goto("/inspect/micro-interactions");
  const labels = { "Quick Select": "Quick Select", Sequence: "Arrange Steps", Prediction: "Predict Output", "Keyword Mapping": "Keyword Mapping", "Bug Hunt": "Bug Hunt", Manipulation: "Manipulation" };
  for (const [form, label] of Object.entries(labels)) {
    const item = bundle.micros.find(m => m.form === form)!;
    await page.getByLabel("Authored item", { exact: true }).selectOption(item.id);
    await expect(page.getByTestId("task-type")).toHaveText(label);
    await expect(page.getByTestId("task-instruction")).toHaveText(microCopy(item)!.instruction);
    await expect(page.getByTestId("task-type").locator("svg")).toHaveAttribute("aria-hidden", "true");
  }
  await page.goto("/lab");
  await expect(page.getByTestId("task-type").first()).toHaveText("Arrange Code");
  await expect(page.getByTestId("task-type").last()).toHaveText("Run and Observe");
  await expect(page.getByTestId("task-instruction").last()).toHaveText("Click Play to watch the code run and see how values change.");
});

test("the challenge program opens from the finish page and its workspace names where it came from", async ({ page }) => {
  // Finished-practice fixture for presentation only (decision 0013); it does not claim any learning result.
  const plan = planSession("first-session-v1"); if (plan.kind !== "plan") throw Error(plan.message);
  const at = "2026-10-08T00:00:00.000Z"; let record = startSession(plan.plan, crypto.randomUUID(), at);
  for (let i = 0; i < record.tasks.length; i++) {
    const task = record.plan.tasks[i];
    if (task.kind === "warmup") { record = submitTask(record, { response: Object.fromEntries(task.itemIds!.map(id => [id, warmUpItems.find(w => w.id === id)!.answer])), correct: true }, at); record = finishTask(record, at); }
    else if (task.kind === "micro") { const item = bundle.micros.find(m => m.id === task.contentId)!; record = submitTask(record, { response: item.answer.kind === "order" ? item.answer.cardIds : item.answer.expected, correct: true }, at); record = finishTask(record, at); }
    else record = finishTask(record, at, { orderPass: true, indentationPass: true, syntaxRecall: "not-assessed-syntax-supplied", elapsedMs: 1000 });
    if (i < record.tasks.length - 1) record = navigateTask(record, i + 1, at);
  }
  await page.goto("/");
  await page.evaluate(record => new Promise<void>((resolve, reject) => {
    const q = indexedDB.open("beginner-coding-local-v1", 1);
    q.onupgradeneeded = () => { if (!q.result.objectStoreNames.contains("attempts")) q.result.createObjectStore("attempts"); };
    q.onsuccess = () => { const db = q.result, tx = db.transaction("attempts", "readwrite"); tx.objectStore("attempts").put(record, `session:${record.id}`); tx.oncomplete = () => { db.close(); resolve(); }; tx.onerror = () => reject(tx.error); };
  }), record);
  await page.goto(`/session?id=${record.id}`);
  await expect(page.getByRole("heading", { name: "Practice finished", exact: true })).toBeVisible();
  await expect(page.getByTestId("challenge")).toContainText("write a real program");
  await expect(page.getByTestId("challenge-link")).toHaveText("Write the program");
  await page.getByTestId("challenge-link").press("Enter");
  await expect(page.getByText("Python editor ready", { exact: true })).toBeVisible();
  await expect(page.getByRole("region", { name: "Learning session" })).toContainText("Challenge from your Quick Practice.");
  await expect(page.getByRole("button", { name: "Finish and return to your practice", exact: true })).toBeEnabled();
});

test("landing and active task reflow at desktop, half-screen and zoom-equivalent widths", async ({ page }) => {
  await start(page);
  const sessionURL = page.url();
  for (const width of [1440, 960, 800, 720, 600]) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of ["/", sessionURL]) {
      await page.goto(path);
      if (path === sessionURL) await expect(page.getByTestId("session-progress")).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
      const controls = await page.locator("main .button, main button").evaluateAll(nodes => nodes.filter(n => n.getBoundingClientRect().width).map(n => { const r = n.getBoundingClientRect(); return { left: r.left, right: r.right, width: r.width }; }));
      expect(controls.every(r => r.left >= 0 && r.right <= width + 1 && r.width > 0)).toBe(true);
    }
  }
  // Text scaling complements the 125%/150% zoom-equivalent reduced CSS viewport checks.
  await page.goto(sessionURL); await page.evaluate(() => { document.documentElement.style.fontSize = "24px"; });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  await page.screenshot({ path: "test-results/practice-session-narrow.png", fullPage: true });
  await page.setViewportSize({ width: 1440, height: 900 }); await page.goto("/");
  await page.screenshot({ path: "test-results/landing-desktop.png", fullPage: true });
});

test("homepage road opens a topic's first Basics problem; continue strip appears only with saved work", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".home-continue")).toBeHidden();
  await page.getByTestId("roadmap").getByRole("link", { name: /^Functions/ }).press("Enter");
  await expect(page).toHaveURL(/\/practice-path\?problem=/);
  await expect(page.locator("main")).toContainText("Make a function");await expect(page.getByTestId("single-concept-problem")).toContainText("Define a function cheer");
  await page.goto("/");
  await expect(page.locator(".home-continue").getByRole("link", { name: /^Resume Basics/ })).toContainText("Make a function");
});
