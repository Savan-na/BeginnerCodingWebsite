import { test, expect, type Page } from "@playwright/test";
import { validateM12Bundle } from "../../content/m12-bundle";
import { warmUpItems } from "../../content/interactions/warm-up";
import { planSession } from "../../lib/session/planner";
import { startSession, submitTask, finishTask, navigateTask } from "../../lib/session/state";
import { fieldShapes, type FieldShape } from "../../lib/presentation/quick-task-shape";
import type { MicroDefinition } from "../../content/schema/micro";
import type { SessionRecord } from "../../lib/contracts/session";
import { answerTask } from "./quick-answer";

// Decision 0013 §2: each short-task shape is answered through its own interaction inside a real practice,
// with the authored answer rules unchanged. §1: Warm-up answers that claim program output are true in real Python.
test.setTimeout(180_000);
const b = validateM12Bundle(), all = { topicIds: b.references.topicIds, orientedSkillIds: b.registry.skills.map((s) => s.id), transferSourceIds: b.registry.transfers.map((t) => t.sourceProblemId), excludedIds: [] };
type Kind = FieldShape["kind"] | "order";
const kindsOf = (m: MicroDefinition): Kind[] => m.answer.kind === "order" ? ["order"] : Object.values(fieldShapes(m)).map((s) => s.kind);

/** A saved practice whose open task is a short task of the given shape; earlier tasks are finished (fixture). */
function practiceWith(kind: Kind, contentId?: string): { record: SessionRecord; item: MicroDefinition } {
  for (let i = 0; i < 300; i++) {
    const p = planSession(`shape-${kind}-${i}`, 13, all);
    if (p.kind !== "plan") continue;
    const index = p.plan.tasks.findIndex((t) => t.kind === "micro" && (!contentId || t.contentId === contentId) && kindsOf(b.micros.find((m) => m.id === t.contentId)!).includes(kind));
    if (index < 0) continue;
    const at = "2026-12-06T00:00:00.000Z";
    let r = startSession(p.plan, crypto.randomUUID(), at);
    for (let j = 0; j < index; j++) {
      const t = r.plan.tasks[j];
      if (t.kind === "warmup") r = submitTask(r, { correct: true, response: Object.fromEntries(t.itemIds!.map((id) => [id, warmUpItems.find((w) => w.id === id)!.answer])) }, at);
      if (t.kind === "micro") { const m = b.micros.find((m) => m.id === t.contentId)!; r = submitTask(r, { correct: true, response: m.answer.kind === "order" ? m.answer.cardIds : m.answer.expected }, at); }
      r = finishTask(r, at, t.kind === "code-arrange" ? { orderPass: true, indentationPass: true, syntaxRecall: "not-assessed-syntax-supplied", elapsedMs: 1000 } : undefined);
      r = navigateTask(r, j + 1, at);
    }
    return { record: r, item: b.micros.find((m) => m.id === p.plan.tasks[index].contentId)! };
  }
  throw Error(`No practice offers a ${kind} task`);
}

test("Storing and displaying accepts dragging, a wrong placement, and dragging again to repair it", async ({ page }) => {
  const { record, item } = practiceWith("group", "micro_py_output_mapping");
  expect(item.id).toBe("micro_py_output_mapping");
  await open(page, record);
  const board = page.getByTestId("sort-board");
  const keep = board.locator('[data-card="keep"]'), show = board.locator('[data-card="show"]');
  await expect(keep).toHaveAttribute("draggable", "true");
  await keep.dragTo(board.locator('[data-group="output"]'));
  await show.dragTo(board.locator('[data-group="assignment"]'));
  await expect(page.getByTestId("micro-feedback")).toHaveAttribute("data-correct", "false");
  await board.locator('[data-group="output"] [data-card="keep"]').dragTo(board.locator('[data-group="assignment"]'));
  await board.locator('[data-group="assignment"] [data-card="show"]').dragTo(board.locator('[data-group="output"]'));
  await expect(page.getByTestId("micro-feedback")).toHaveAttribute("data-correct", "true");
  await expect(page.getByTestId("session-save")).toHaveText("Saved on this device.");
  await page.reload();
  await expect(board.locator('[data-group="assignment"] [data-card="keep"]')).toBeVisible();
  await expect(board.locator('[data-group="output"] [data-card="show"]')).toBeVisible();
});
async function open(page: Page, record: SessionRecord) {
  await page.goto("/");
  await page.evaluate((r) => new Promise<void>((resolve, reject) => { const q = indexedDB.open("beginner-coding-local-v1", 1); q.onupgradeneeded = () => q.result.createObjectStore("attempts"); q.onsuccess = () => { const db = q.result, tx = db.transaction("attempts", "readwrite"); tx.objectStore("attempts").put(r, `session:${r.id}`); tx.oncomplete = () => { db.close(); resolve(); }; tx.onerror = () => reject(tx.error); }; }), record);
  await page.goto(`/session?id=${record.id}`);
  await expect(page.getByTestId("micro-interaction")).toBeVisible();
}
/** A wrong answer for one field of the given shape (or a reversed order). */
function wrong(item: MicroDefinition, kind: Kind): Record<string, string> {
  if (item.answer.kind === "order") return { order: [...item.answer.cardIds].reverse().join(",") };
  const shapes = fieldShapes(item), f = item.fields.find((f) => shapes[f.id].kind === kind)!, right = item.answer.expected[f.id];
  if (kind === "text") return { [f.id]: `${right}0` };
  const choices = shapes[f.id].kind === "group" ? (shapes[f.id] as { groups: readonly string[] }).groups : f.choices;
  return { [f.id]: choices.find((c) => c !== right)! };
}

for (const kind of ["tap", "group", "line", "edit", "text", "order"] as const) {
  test(`${kind}: a wrong answer explains and allows a retry; the right one enables Next task`, async ({ page }) => {
    const { record, item } = practiceWith(kind);
    await open(page, record);
    await expect(page.getByTestId("micro-interaction")).toHaveAttribute("data-content-id", item.id);
    if (kind === "group") await expect(page.getByTestId("sort-board")).toBeVisible();
    if (kind === "line") await expect(page.getByTestId("micro-source").locator(".qt-line").first()).toBeVisible();
    if (kind !== "text") await expect(page.getByRole("button", { name: "Check answer", exact: true })).toHaveCount(0);
    await answerTask(page, item, wrong(item, kind));
    await expect(page.getByTestId("micro-feedback")).toHaveAttribute("data-correct", "false");
    await expect(page.getByTestId("feedback-answer")).toBeVisible();
    await expect(page.getByTestId("retry-note")).toBeVisible();
    await expect(page.getByTestId("learning-session")).toHaveAttribute("data-task-index", String(record.index));
    await answerTask(page, item);
    await expect(page.getByTestId("micro-feedback")).toHaveAttribute("data-correct", "true");
    await expect(page.getByRole("button", { name: /^(Next task|Finish session)$/ })).toBeEnabled();
    await expect(page.getByTestId("session-save")).toHaveText("Saved on this device.");
    if (kind === "edit") await expect(page.getByTestId("micro-execution")).toHaveAttribute("data-current", "true");
    await page.screenshot({ path: `test-results/quick-shape-${kind}.png`, fullPage: true });
  });
}

test("every Warm-up answer that claims program output matches real Python", async ({ page }) => {
  const checked = warmUpItems.filter((w) => w.check);
  expect(checked.length).toBeGreaterThan(15);
  await page.goto("/problem/add-two-numbers");
  await expect(page.getByText("Python editor ready", { exact: true })).toBeVisible();
  for (const w of checked) {
    await page.evaluate(async (text) => { const url = "/vendor/monaco/editor.js", m = await import(url) as typeof import("monaco-editor"), e = m.editor.getEditors()[0]; e.executeEdits("warm-check", [{ range: e.getModel()!.getFullModelRange(), text }]); }, `${w.check!}\nprint("#${w.id}")`);
    await page.getByRole("button", { name: "Run", exact: true }).press("Enter");
    // The id line marks this run, so an earlier run's identical output cannot pass.
    await expect(page.getByTestId("stdout"), w.id).toHaveText(`${w.answer}\n#${w.id}\n`, { timeout: 65_000 });
  }
});
