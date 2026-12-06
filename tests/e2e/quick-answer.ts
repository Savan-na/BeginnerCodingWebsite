import { expect, type Page } from "@playwright/test";
import type { MicroDefinition } from "../../content/schema/micro";
import { fieldShapes } from "../../lib/presentation/quick-task-shape";
import { warmUpItems } from "../../content/interactions/warm-up";

const is = (name: string, value: string) => `[${name}=${JSON.stringify(value)}]`;

/**
 * Answers a Quick Practice short task through its real interaction (decision 0013 §2): tap, sort into
 * groups, click in the code, change the value in the code, type in the console, or order the cards.
 * `values` overrides answers by field id (to give a wrong answer); otherwise the authored answer is used.
 */
export async function answerTask(page: Page, item: MicroDefinition, values: Record<string, string> = {}) {
  const task = page.getByTestId("micro-interaction");
  if (item.answer.kind === "order") {
    const target = values.order ? values.order.split(",") : item.answer.cardIds;
    for (let i = 0; i < target.length; i++) {
      for (let guard = 0; guard < target.length; guard++) {
        const now = await task.locator(".qt-order li").evaluateAll((li) => li.map((e) => e.getAttribute("data-card")));
        if (now.indexOf(target[i]) <= i) break;
        await task.getByRole("button", { name: `Move ${target[i]} up`, exact: true }).click();
      }
    }
    await task.getByRole("button", { name: "Check order" }).click();
    return expect(page.getByTestId("micro-feedback")).toBeVisible();
  }
  const shapes = fieldShapes(item), expected = item.answer.expected;
  const ordered = [...item.fields].sort((a, b) => Number(shapes[b.id].kind === "edit") - Number(shapes[a.id].kind === "edit"));
  for (const f of ordered) {
    const value = values[f.id] ?? expected[f.id], shape = shapes[f.id].kind;
    if (shape === "text") await task.locator(`input${is("data-field", f.id)}`).fill(value);
    else if (shape === "group") { await task.locator(`.qt-tray ${is("data-card", f.id)}, .qt-group ${is("data-card", f.id)}`).click(); await task.locator(is("data-bucket", value)).click(); }
    else await task.locator(is("data-field", f.id) + is("data-value", value)).click();
    if (shape === "edit") await expect(page.getByTestId("micro-execution")).toHaveAttribute("data-current", "true", { timeout: 60_000 });
  }
  if (item.fields.some((f) => shapes[f.id].kind === "text")) await task.getByRole("button", { name: "Check answer" }).click();
  if (item.fixture?.requiredForCheck) await expect(page.getByTestId("micro-execution")).toHaveAttribute("data-current", "true", { timeout: 60_000 });
  return expect(page.getByTestId("micro-feedback")).toBeVisible({ timeout: 60_000 });
}

/**
 * Answers the Warm-up from the question shown to the last one (right, or a first wrong tap when
 * `wrongFirst`), ending on the last question.
 */
export async function answerWarmUp(page: Page, wrongFirst = false) {
  const warm = page.getByTestId("warm-up");
  const from = Number((await warm.locator(".warm-count").textContent())!.match(/Question (\d+)/)![1]) - 1;
  for (let q = from; q < 5; q++) {
    const id = await warm.getByTestId("warm-question").getAttribute("data-item"), item = warmUpItems.find((w) => w.id === id)!;
    if (wrongFirst) await warm.locator(".warm-choice" + is("data-value", item.choices.find((c) => c !== item.answer)!)).click();
    await warm.locator(".warm-choice" + is("data-value", item.answer)).click();
    await expect(warm.getByTestId("warm-feedback")).toHaveAttribute("data-correct", "true");
    if (q < 4) await warm.getByRole("button", { name: "Next question" }).click();
  }
}

/** Taps one answer to the Warm-up question shown (the right one, or a wrong one) and returns it. */
export async function tapWarmUp(page: Page, right = true) {
  await page.getByTestId("learning-session").waitFor();
  if(await page.getByTestId("twelve-scene").count()){
    const value=right?"store":"print";
    await page.getByRole("button",{name:right?/^score = \d+$/:/^print\(\d+\)$/}).click();
    if(right)await expect(page.getByTestId("session-progress")).toContainText("Question 2 of 12");
    else await expect(page.getByRole("status").filter({hasText:"Not quite."}).first()).toBeVisible();
    return value;
  }
  if(await page.getByTestId("round-pacing").count()){
    await page.getByRole("button",{name:"Continue without a timer"}).click();
    return tapWarmUp(page,right);
  }
  const warm = page.getByTestId("warm-up"), id = await warm.getByTestId("warm-question").getAttribute("data-item"), item = warmUpItems.find((w) => w.id === id)!;
  const value = right ? item.answer : item.choices.find((c) => c !== item.answer)!;
  await warm.locator(".warm-choice" + is("data-value", value)).click();
  await expect(warm.getByTestId("warm-feedback")).toHaveAttribute("data-correct", String(right));
  return value;
}
