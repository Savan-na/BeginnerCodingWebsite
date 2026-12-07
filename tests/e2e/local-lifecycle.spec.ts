import { menuItem, menuItems } from "./workspace-menu";
import { learningEvidence } from "./learning-evidence";
import { expect, test, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { LOCAL_DATABASE, LOCAL_STORE, type LocalAttemptRecord } from "../../lib/contracts/local-attempt";
import { historyKey, type LocalLearningExport } from "../../lib/contracts/local-lifecycle";
const canonical = "a=5\nb=10\nresult=a+b\nprint(result)\n", problemId = "add_two_numbers";
const status = (page: Page) => page.getByTestId("local-save");
const identity = (page: Page) => page.getByTestId("local-attempt").getAttribute("data-attempt-id");
async function ready(page: Page) { await expect(page.getByText("Python editor ready")).toBeVisible(); await expect(page.getByRole("button", { name: "Next Step", exact: true })).toBeEnabled(); }
async function source(page: Page) { return page.evaluate(async () => { const url = "/vendor/monaco/editor.js"; const m = await import(url) as typeof import("monaco-editor"); return m.editor.getEditors()[0].getModel()!.getValue(); }); }
async function fixture(page: Page, code: string) { await page.evaluate(async (code) => { const url = "/vendor/monaco/editor.js"; const m = await import(url) as typeof import("monaco-editor"); m.editor.getEditors()[0].getModel()!.setValue(code); }, code); }
async function entries(page: Page) { return page.evaluate(async ({ name, store }) => {
  const db = await new Promise<IDBDatabase>((resolve, reject) => { const req = indexedDB.open(name, 1); req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error); });
  try { return await new Promise<Array<{ key: IDBValidKey; value: unknown }>>((resolve, reject) => {
    const result: Array<{ key: IDBValidKey; value: unknown }> = [], tx = db.transaction(store), req = tx.objectStore(store).openCursor();
    req.onsuccess = () => { if (req.result) { result.push({ key: req.result.key, value: req.result.value }); req.result.continue(); } }; tx.oncomplete = () => resolve(result.filter(({ key }) => typeof key !== "string" || !key.startsWith("cloud:ownership:"))); tx.onabort = () => reject(tx.error);
  }); } finally { db.close(); }
}, { name: LOCAL_DATABASE, store: LOCAL_STORE }); }
async function record(page: Page) { return (await entries(page)).find((e) => e.key === problemId)!.value as LocalAttemptRecord; }
async function put(page: Page, key: string, value: unknown) { await page.evaluate(async ({ name, store, key, value }) => {
  const db = await new Promise<IDBDatabase>((resolve) => { const req = indexedDB.open(name, 1); req.onsuccess = () => resolve(req.result); });
  try { await new Promise<void>((resolve, reject) => { const tx = db.transaction(store, "readwrite"); tx.objectStore(store).put(value, key); tx.oncomplete = () => resolve(); tx.onabort = () => reject(tx.error); }); } finally { db.close(); }
}, { name: LOCAL_DATABASE, store: LOCAL_STORE, key, value }); }
async function saved(page: Page) { await expect(status(page)).toHaveAttribute("data-state", "saved"); const code = await source(page); await expect.poll(async () => (await record(page)).source).toBe(code); }
async function next(page: Page) { const control = page.getByRole("button", { name: "Next Step", exact: true }); await control.press("Enter"); await expect(control).toBeEnabled(); }
async function run(page: Page) { await page.getByRole("button", { name: "Run", exact: true }).press("Enter"); await expect(page.getByTestId("runtime-state")).toHaveText("finished", { timeout: 70_000 }); }
async function action(page: Page, name: string, confirm: string) { await (menuItems.includes(name) ? await menuItem(page, name) : page.getByRole("button", { name, exact: true })).press("Enter"); await expect(page.getByRole("dialog")).toBeVisible(); await page.getByRole("button", { name: confirm, exact: true }).press("Enter"); await expect(page.getByRole("dialog")).not.toBeVisible(); }
const startNew = (p: Page) => action(p, "Start this task again", "Yes, start again");
async function download(page: Page): Promise<LocalLearningExport> { const waiting = page.waitForEvent("download"); await (await menuItem(page, "Download this task's data")).press("Enter"); const file = await waiting; expect(file.suggestedFilename()).toBe("beginner-coding-local-learning-v1.json"); return JSON.parse(await readFile((await file.path())!, "utf8")) as LocalLearningExport; }
// Decision 0006 D1: product-wide deletion lives on Your data; the workspace no longer offers it.
async function deleteEverything(page: Page) {
  await page.goto("/data"); await page.getByRole("button", { name: "Delete learning data", exact: true }).press("Enter");
  await page.getByRole("button", { name: "Confirm learning-data deletion", exact: true }).press("Enter"); await page.waitForURL(/learning-data=/);
  await page.goto("/problem/add-two-numbers"); await ready(page);
}
test.beforeEach(async ({ page }) => { await page.goto("/problem/add-two-numbers"); await ready(page); await saved(page); });

test("new-attempt cancellation preserves exact source, identity and help; confirmation archives an incomplete attempt", async ({ page }) => {
  await fixture(page, "# retain  \r\na = 5\r\n"); await next(page); await saved(page); const before = await record(page);
  await (await menuItem(page, "Start this task again")).press("Enter");
  await expect(page.getByRole("dialog")).toContainText("help history"); await page.getByRole("button", { name: "Keep current work" }).press("Enter"); await expect(page.getByTestId("more-options")).toBeFocused();
  expect(await source(page)).toBe(before.source); expect(await identity(page)).toBe(before.attemptId); expect((await record(page)).nextSteps).toEqual(before.nextSteps);
  await startNew(page); await ready(page); await saved(page); expect(await identity(page)).not.toBe(before.attemptId); expect(await source(page)).toBe("");
  await expect.poll(async () => (await learningEvidence(page)).assessment?.functional?.status).toBe("not-run"); await expect(page.getByRole("button", { name: "Undo Next Step" })).toHaveCount(0);
  const exported = await download(page); expect(exported.history[0].record).toEqual(before); expect(exported.history[0].finding!.completionKind).toBe("incomplete"); expect(exported.current[0].nextSteps).toEqual([]);
});
test("Supported closing classification stays historical while clean attempt B can become Independent only after fresh Run", async ({ page }) => {
  await next(page); await next(page); await fixture(page, canonical); await run(page); await saved(page);
  await expect(page.getByTestId("attempt-result")).toHaveAttribute("data-status", "supported"); const old = await record(page);
  await startNew(page); await ready(page); await expect.poll(async () => (await learningEvidence(page)).classification?.revealingRequestCount).toBe(0); expect(await source(page)).toBe("");
  await fixture(page, canonical); await expect.poll(async () => (await learningEvidence(page)).assessment?.concept?.status).toBe("pass"); await expect.poll(async () => (await learningEvidence(page)).assessment?.functional?.status).toBe("not-run");
  await run(page); await expect(page.getByTestId("attempt-result")).toHaveAttribute("data-status", "independent"); const data = await download(page);
  expect(data.history[0].record.attemptId).toBe(old.attemptId); expect(data.history[0].finding!.completionKind).toBe("supported"); expect(data.history[0].finding!.revealingRequestCount).toBe(2);
  const newId = await identity(page); await page.reload(); await ready(page); expect(await identity(page)).toBe(newId); await expect.poll(async () => (await learningEvidence(page)).assessment?.functional?.status).toBe("not-run");
});
test("Guided Independent attempt A does not carry help counts or request identities into B", async ({ page }) => {
  await next(page); await fixture(page, canonical); await run(page); await saved(page); const old = await record(page);
  await expect(page.getByTestId("attempt-result")).toHaveAttribute("data-status", "guided-independent"); await startNew(page); await ready(page); await next(page); await saved(page); const current = await record(page);
  expect(current.attemptId).not.toBe(old.attemptId); const oldIds = old.nextSteps.map((e) => e.requestId);
  expect(current.nextSteps.every((e) => e.attemptId === current.attemptId && !oldIds.includes(e.requestId))).toBe(true);
  const data = await download(page); expect(data.history[0].finding!.completionKind).toBe("guided-independent"); expect(data.history[0].record.nextSteps).toEqual(old.nextSteps);
});
test("new attempt discards pending repair consent and native/targeted Undo authority, retaining prior exposure only in history", async ({ page }) => {
  await fixture(page, "x=5\ny=10\nanswer=x+"); await next(page); await expect(page.getByTestId("repair-code")).toBeVisible(); await saved(page); const old = await record(page);
  await startNew(page); await ready(page); expect(await source(page)).toBe(""); await expect(page.getByRole("button", { name: "Accept repair", exact: true })).toHaveCount(0); await expect(page.getByRole("button", { name: "Undo Next Step" })).toHaveCount(0);
  await page.evaluate(async () => { const url = "/vendor/monaco/editor.js"; const m = await import(url) as typeof import("monaco-editor"); m.editor.getEditors()[0].focus(); }); await page.getByRole("textbox", { name: "Python source" }).press("ControlOrMeta+Z"); expect(await source(page)).toBe("");
  const data = await download(page); expect(data.history[0].record.nextSteps).toEqual(old.nextSteps); expect(data.history[0].record.source).toBe("x=5\ny=10\nanswer=x+"); expect(data.current[0].nextSteps).toEqual([]);
});
test("Reset retains two reveals and Hint history in the same attempt; manual completion remains Supported", async ({ page }) => {
  await next(page); await next(page); await page.getByRole("button", { name: "Hint", exact: true }).press("Enter"); await page.getByRole("button", { name: "Programming logic", exact: true }).press("Enter");
  const exact = "# café  \r\nπ=5\r\n二=10\r\n\r\nanswer=π+二  \r\nprint(answer)\r\n"; await fixture(page, exact); await run(page); await saved(page); const old = await record(page);
  await action(page, "Reset code", "Yes, reset my code"); expect(await source(page)).toBe(""); expect(await identity(page)).toBe(old.attemptId); await saved(page);
  expect((await record(page)).nextSteps).toEqual(old.nextSteps); expect((await record(page)).hints).toEqual(old.hints); await expect.poll(async () => (await learningEvidence(page)).assessment?.functional?.status).toBe("stale");
  await fixture(page, canonical); await run(page); await expect(page.getByTestId("attempt-result")).toHaveAttribute("data-status", "supported");
  await page.reload(); await ready(page); await action(page, "Restore code from before reset", "Yes, restore my code"); expect(await source(page)).toBe(exact);
  await expect.poll(async () => (await learningEvidence(page)).assessment?.functional?.status).toBe("not-run"); const data = await download(page); expect(data.metadata[0].resets[0].record.source).toBe(exact); expect(data.metadata[0].resets[0].finding!.completionKind).toBe("supported");
  await page.evaluate(async () => { const url = "/vendor/monaco/editor.js"; const m = await import(url) as typeof import("monaco-editor"); m.editor.getEditors()[0].focus(); });
  await page.getByRole("textbox", { name: "Python source" }).press("ControlOrMeta+Z"); expect(await source(page)).toBe(canonical);
});
test("Reset cancellation and native Undo preserve exact source without clearing exposure or reviving PASS", async ({ page }) => {
  await next(page); await fixture(page, canonical); await run(page); const before = await source(page), id = await identity(page);
  await (await menuItem(page, "Reset code")).press("Enter"); await page.getByRole("button", { name: "Keep current work" }).press("Enter"); expect(await source(page)).toBe(before);
  await action(page, "Reset code", "Yes, reset my code");
  await page.evaluate(async () => { const url = "/vendor/monaco/editor.js"; const m = await import(url) as typeof import("monaco-editor"); m.editor.getEditors()[0].focus(); });
  await page.getByRole("textbox", { name: "Python source" }).press("ControlOrMeta+Z"); expect(await source(page)).toBe(before); expect(await identity(page)).toBe(id);
  await expect.poll(async () => (await learningEvidence(page)).assessment?.functional?.status).toBe("stale"); await expect.poll(async () => (await learningEvidence(page)).classification?.revealingRequestCount).toBe(1);
});
test("versioned JSON export contains the actual local scope, omits corrupt data and has no profiling/history stream", async ({ page }) => {
  await page.getByRole("button", { name: "Hint", exact: true }).press("Enter"); await page.getByRole("button", { name: "Python tools", exact: true }).press("Enter"); await next(page); await startNew(page); await ready(page);
  await fixture(page, "# current source"); await saved(page); await put(page, "history:corrupt", { secrets: "excluded", source: "never serialize" });
  const data = await download(page); expect(data.exportVersion).toBe(1); expect(data.scope).toBe("this-browser-local-learning-data"); expect(Number.isFinite(Date.parse(data.exportedAt))).toBe(true);
  expect(data.current[0].source).toBe("# current source"); expect(data.history).toHaveLength(1); expect(data.history[0].record.hints).toHaveLength(1); expect(data.omittedUnsupportedRecords).toBeGreaterThanOrEqual(1); expect(data.memoryDraft).toBeNull();
  const text = JSON.stringify(data); for (const excluded of ["excluded", "never serialize", "keystroke", "location", "worker", "recognition", "undoReceipt"]) expect(text).not.toContain(excluded);
});
test("Your data deletion clears current, archived, reset and corrupt workspace data; reload never resurrects old IDs/source/help", async ({ page }) => {
  await next(page); await fixture(page, "# old source"); await action(page, "Reset code", "Yes, reset my code"); await startNew(page); await ready(page); await next(page); await saved(page); const old = await record(page);
  await put(page, "invalid", { unknownSchema: 999 });
  await page.goto("/data"); await page.getByRole("button", { name: "Delete learning data", exact: true }).press("Enter"); await expect(page.getByRole("dialog")).toContainText("cannot be undone"); await page.getByRole("button", { name: "Keep learning data", exact: true }).press("Enter");
  await page.goto("/problem/add-two-numbers"); await ready(page); expect(await identity(page)).toBe(old.attemptId);
  await deleteEverything(page); await saved(page); const fresh = await record(page);
  expect(fresh.attemptId).not.toBe(old.attemptId); expect(await entries(page)).toHaveLength(1); expect(fresh.source).toBe(""); expect(fresh.nextSteps).toEqual([]);
  await page.reload(); await ready(page); expect(await identity(page)).toBe(fresh.attemptId); expect(await source(page)).toBe(""); await expect.poll(async () => (await learningEvidence(page)).classification?.revealingRequestCount).toBe(0); await expect.poll(async () => (await learningEvidence(page)).assessment?.functional?.status).toBe("not-run");
});

test("new-attempt archive failure rolls back all queued writes and preserves closing source", async ({ page }) => {
  await fixture(page, "# preserve"); await saved(page); const old = await record(page);
  await page.evaluate(() => { const original = IDBObjectStore.prototype.put; IDBObjectStore.prototype.put = function (...args: Parameters<typeof original>) { const value = args[0] as { source?: string }; if (value.source === "") throw new DOMException("Simulated replacement failure", "QuotaExceededError"); return original.apply(this, args); }; });
  await startNew(page); await expect(page.getByTestId("lifecycle-notice")).toContainText("No new attempt was created"); expect(await entries(page)).toHaveLength(1); expect(await record(page)).toEqual(old); expect(await source(page)).toBe("# preserve");
});
async function conflict(page: Page, second: Page) {
  await second.goto("/problem/add-two-numbers"); await ready(second); await saved(second);
  await fixture(page, canonical); await saved(page); await fixture(second, "a=5\n"); await next(second);
  await expect(status(second)).toHaveAttribute("data-state", "conflict"); expect((await record(page)).source).toBe(canonical);
}
test("real two-tab conflict allows draft export, confirmed saved recovery with no merge, and fresh assessment", async ({ page, context }) => {
  const second = await context.newPage(); await conflict(page, second); const unsaved = await source(second), id = await identity(second);
  const data = await download(second); expect(data.current[0].source).toBe(canonical); expect(data.current[0].nextSteps).toEqual([]); expect(data.memoryDraft!.record.source).toBe(unsaved); expect(data.memoryDraft!.record.nextSteps.some((e) => e.codeRevealing)).toBe(true);
  await second.getByRole("button", { name: "Reload saved attempt", exact: true }).press("Enter"); await second.getByRole("button", { name: "Keep current work" }).press("Enter"); expect(await source(second)).toBe(unsaved);
  await action(second, "Reload saved attempt", "Confirm reload saved attempt"); await ready(second); expect(await source(second)).toBe(canonical); expect(await identity(second)).toBe(id); await saved(second);
  await expect.poll(async () => (await learningEvidence(second)).assessment?.functional?.status).toBe("not-run"); await expect.poll(async () => (await learningEvidence(second)).assessment?.concept?.status).toBe("pass"); await expect.poll(async () => (await learningEvidence(second)).classification?.revealingRequestCount).toBe(0); await expect(second.getByRole("button", { name: "Undo Next Step" })).toHaveCount(0);
  await run(second); await expect(second.getByTestId("attempt-result")).toHaveAttribute("data-status", "independent"); await second.close();
});
test("Continue without local saving keeps conflicted source/help usable, same identity and no overwrite", async ({ page, context }) => {
  const second = await context.newPage(); await conflict(page, second); const id = await identity(second), before = await source(second), stored = await record(page);
  await second.getByRole("button", { name: "Continue without local saving", exact: true }).press("Enter"); await expect(status(second)).toHaveAttribute("data-state", "paused"); expect(await source(second)).toBe(before); expect(await identity(second)).toBe(id);
  await fixture(second, canonical); await run(second); await expect(second.getByTestId("attempt-result")).toHaveAttribute("data-status", "guided-independent"); expect(await record(page)).toEqual(stored); await expect(status(second)).toContainText("not saved locally"); await second.close();
});
test("starting new while conflicted never replaces the other tab’s saved attempt", async ({ page, context }) => {
  const second = await context.newPage(); await conflict(page, second); const before = await source(second), id = await identity(second), stored = await record(page);
  await startNew(second); await expect(second.getByTestId("lifecycle-notice")).toContainText("No new attempt was created"); expect(await source(second)).toBe(before); expect(await identity(second)).toBe(id); expect(await record(page)).toEqual(stored); await second.close();
});
test("Your data deletion cannot be resurrected by an older workspace tab", async ({ page, context }) => {
  const second = await context.newPage(); await second.goto("/problem/add-two-numbers"); await ready(second); await saved(second); const oldId = await identity(second);
  await fixture(second, "# stale old writer"); await saved(second);
  await page.goto("/data"); await page.getByRole("button", { name: "Delete learning data", exact: true }).press("Enter"); await page.getByRole("button", { name: "Confirm learning-data deletion", exact: true }).press("Enter"); await page.waitForURL(/learning-data=/);
  await second.waitForURL(/learning-data=deleted/); await second.close();
  await page.goto("/problem/add-two-numbers"); await ready(page); await saved(page); expect(await identity(page)).not.toBe(oldId); expect(await source(page)).toBe("");
  await page.reload(); await ready(page); expect(await source(page)).toBe(""); expect((await record(page)).source).toBe("");
});
test("invalid saved/history data cannot crash recovery; deletion still clears unparseable records", async ({ page }) => {
  await fixture(page, "# memory retained"); await saved(page); await put(page, problemId, { malformed: true }); await put(page, historyKey("corrupt"), { kind: "ended-attempt", record: {} });
  await fixture(page, "# unsaved memory"); await expect(status(page)).toHaveAttribute("data-state", "conflict"); await action(page, "Reload saved attempt", "Confirm reload saved attempt");
  await expect(page.getByTestId("lifecycle-notice")).toContainText("No compatible saved attempt"); expect(await source(page)).toBe("# unsaved memory"); const data = await download(page); expect(data.omittedUnsupportedRecords).toBeGreaterThanOrEqual(2); expect(data.memoryDraft!.record.source).toBe("# unsaved memory");
  await deleteEverything(page); await saved(page); expect(await entries(page)).toHaveLength(1); expect(await source(page)).toBe("");
});
test("corrupt reset metadata warns without crashing learning and is never silently erased by start-new", async ({ page }) => {
  await fixture(page, canonical); await saved(page); const old = await record(page), key = `metadata:${old.attemptId}`, corrupt = { kind: "attempt-metadata", schemaVersion: 9, resets: "untrusted" };
  await put(page, key, corrupt); await page.reload(); await ready(page); expect(await source(page)).toBe(canonical); await expect(status(page)).toContainText("reset history could not be verified");
  await startNew(page); await expect(page.getByTestId("lifecycle-notice")).toContainText("No new attempt was created"); expect(await identity(page)).toBe(old.attemptId); expect((await entries(page)).find((e) => e.key === key)!.value).toEqual(corrupt);
  const data = await download(page); expect(data.omittedUnsupportedRecords).toBeGreaterThanOrEqual(1); await run(page); await expect(page.getByTestId("attempt-result")).toHaveAttribute("data-status", "independent");
});
test("IndexedDB unavailable retains the full learning loop and honest in-memory lifecycle/export", async ({ page }) => {
  await page.addInitScript(() => { Object.defineProperty(globalThis, "indexedDB", { get() { throw new Error("Unavailable"); } }); }); await page.reload(); await ready(page); await expect(status(page)).toHaveAttribute("data-state", "unavailable");
  await page.getByRole("button", { name: "Hint", exact: true }).press("Enter"); await page.getByRole("button", { name: "Variables needed", exact: true }).press("Enter"); await next(page); await fixture(page, canonical); await run(page); await expect(page.getByTestId("attempt-result")).toHaveAttribute("data-status", "guided-independent"); const oldId = await identity(page);
  await startNew(page); await ready(page); expect(await identity(page)).not.toBe(oldId); expect(await source(page)).toBe(""); const data = await download(page); expect(data.storageAvailable).toBe(false); expect(data.memoryHistory[0].record.attemptId).toBe(oldId); expect(data.memoryHistory[0].finding!.completionKind).toBe("guided-independent");
  await page.goto("/data"); await page.getByRole("button", { name: "Delete learning data", exact: true }).press("Enter"); await page.getByRole("button", { name: "Confirm learning-data deletion", exact: true }).press("Enter");
  await expect(page.getByTestId("learner-data-notice")).toContainText("could not be completed");
});
test("keyboard controls, safe initial dialog focus, Escape and lifecycle announcements are accessible", async ({ page }) => {
  const beforeId = await identity(page);
  const trigger = page.getByTestId("more-options"); await trigger.focus(); await trigger.press("Enter"); await expect(page.getByRole("button", { name: "Reset code", exact: true })).toBeFocused();
  await page.keyboard.press("Escape"); await expect(page.getByRole("button", { name: "Reset code", exact: true })).toHaveCount(0); await expect(trigger).toBeFocused();
  await (await menuItem(page, "Start this task again")).press("Enter"); await expect(page.getByRole("button", { name: "Keep current work" })).toBeFocused();
  await page.keyboard.press("Escape"); await expect(page.getByRole("dialog")).not.toBeVisible(); await expect(trigger).toBeFocused();
  await (await menuItem(page, "Start this task again")).press("Enter"); await page.keyboard.press("Tab"); await expect(page.getByRole("button", { name: "Yes, start again" })).toBeFocused(); await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog")).not.toBeVisible(); await expect.poll(() => identity(page)).not.toBe(beforeId); await ready(page); await saved(page);
  await download(page); await expect(page.getByTestId("lifecycle-notice")).toContainText("Local export created"); await expect(page.getByTestId("lifecycle-notice")).toHaveAttribute("aria-live", "polite");
  await page.screenshot({ path: "test-results/unit-10-local-lifecycle.png", fullPage: true });
});
