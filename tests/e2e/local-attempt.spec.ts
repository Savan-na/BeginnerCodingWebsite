import { learningEvidence } from "./learning-evidence";
import { expect, test, type Page } from "@playwright/test";
import { LOCAL_DATABASE, LOCAL_STORE, type LocalAttemptRecord } from "../../lib/contracts/local-attempt";
import { hintLabels } from "../../features/hints/evidence";
const canonical = "a=5\nb=10\nresult=a+b\nprint(result)\n";
const problemId = "add_two_numbers";
const status = (page: Page) => page.getByTestId("local-save");
async function ready(page: Page) {
  await expect(page.getByText("Python editor ready")).toBeVisible();
  await expect(page.getByRole("button", { name: "Next Step", exact: true })).toBeEnabled();
}
async function source(page: Page) {
  return page.evaluate(async () => { const url = "/vendor/monaco/editor.js"; const m = await import(url) as typeof import("monaco-editor"); return m.editor.getEditors()[0].getModel()!.getValue(); });
}
async function fixture(page: Page, code: string) {
  await page.evaluate(async (code) => { const url = "/vendor/monaco/editor.js"; const m = await import(url) as typeof import("monaco-editor"); m.editor.getEditors()[0].getModel()!.setValue(code); }, code);
}
async function record(page: Page) {
  return page.evaluate(async ({ name, store, key }) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => { const request = indexedDB.open(name, 1); request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error); });
    try { return await new Promise<LocalAttemptRecord | null>((resolve, reject) => { const request = db.transaction(store).objectStore(store).get(key); request.onsuccess = () => resolve(request.result ?? null); request.onerror = () => reject(request.error); }); }
    finally { db.close(); }
  }, { name: LOCAL_DATABASE, store: LOCAL_STORE, key: problemId });
}
async function saved(page: Page) {
  await expect(status(page)).toHaveAttribute("data-state", "saved");
  const current = await source(page);
  await expect.poll(async () => (await record(page))?.source).toBe(current);
  await expect(status(page)).toHaveAttribute("data-state", "saved");
}
async function next(page: Page) { const control = page.getByRole("button", { name: "Next Step", exact: true }); await control.press("Enter"); await expect(control).toBeEnabled(); }
async function run(page: Page) { await page.getByRole("button", { name: "Run", exact: true }).press("Enter"); await expect(page.getByTestId("runtime-state")).toHaveText("finished", { timeout: 70_000 }); }
async function replaceStored(page: Page, value: unknown, abort = false) {
  await page.evaluate(async ({ value, abort, name, store, key }) => {
    const db = await new Promise<IDBDatabase>((resolve) => { const request = indexedDB.open(name, 1); request.onsuccess = () => resolve(request.result); });
    try { await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(store, "readwrite"); transaction.objectStore(store).put(value, key);
      transaction.oncomplete = () => resolve(); transaction.onabort = () => abort ? resolve() : reject(transaction.error);
      if (abort) transaction.abort();
    }); } finally { db.close(); }
  }, { value, abort, name: LOCAL_DATABASE, store: LOCAL_STORE, key: problemId });
}
test.beforeEach(async ({ page }) => { await page.goto("/problem/add-two-numbers"); await ready(page); await saved(page); });

test("real IndexedDB reload preserves exact source, stable attempt identity and a single current record", async ({ page }) => {
  const exact = "\r\n# café 🌱  \r\nπ = 5\r\n二 = 10\r\n\r\n\t# keep indentation  \r\nanswer = π + 二  \r\nprint(answer)\r\n";
  const identity = await page.getByTestId("local-attempt").getAttribute("data-attempt-id");
  await fixture(page, exact); await saved(page); const before = (await record(page))!;
  await page.reload(); await ready(page); expect(await source(page)).toBe(exact);
  await expect(page.getByTestId("local-attempt")).toHaveAttribute("data-attempt-id", identity!);
  const after = (await record(page))!; expect(after.startedAt).toBe(before.startedAt); expect(after.revision).toBe(before.revision);
  expect(Object.keys(after).sort()).toEqual(["attemptId", "classificationPolicyVersion", "contentVersion", "hints", "nextSteps", "problemId", "revision", "schemaVersion", "source", "sourceRevision", "startedAt", "updatedAt"].sort());
  // The same store also holds cloud ownership metadata when Supabase is configured.
  const count = await page.evaluate(async ({ name, store }) => { const request = indexedDB.open(name, 1); const db = await new Promise<IDBDatabase>((r) => { request.onsuccess = () => r(request.result); }); try { return await new Promise<number>((r) => { const req = db.transaction(store).objectStore(store).getAll(); req.onsuccess = () => r(req.result.filter((value: unknown) => typeof value === "object" && value !== null && "problemId" in value).length); }); } finally { db.close(); } }, { name: LOCAL_DATABASE, store: LOCAL_STORE });
  expect(count).toBe(1);
});
test("previous success is not restored; actual parser recomputes concepts and a fresh Run reestablishes completion", async ({ page }) => {
  await fixture(page, canonical); await run(page); await saved(page);
  await expect(page.getByTestId("attempt-result")).toHaveAttribute("data-status", "independent");
  let release!: () => void; const gate = new Promise<void>((r) => { release = r; });
  await page.route("**/vendor/parser/tree-sitter-python.wasm", async (route) => { await gate; await route.continue(); });
  await page.reload(); await ready(page);
  await expect.poll(async () => (await learningEvidence(page)).assessment?.functional?.status).toBe("not-run");
  await expect.poll(async () => (await learningEvidence(page)).assessment?.concept?.status).not.toBe("pass");
  await expect.poll(async () => (await learningEvidence(page)).classification?.status).toBe("incomplete");
  await expect(page.getByTestId("runtime-state")).toHaveText("idle"); release();
  await expect.poll(async () => (await learningEvidence(page)).assessment?.concept?.status).toBe("pass");
  await run(page); await expect(page.getByTestId("attempt-result")).toHaveAttribute("data-status", "independent");
});
test("one pre-reload Next Step remains Guided Independent after manual completion and a fresh Run", async ({ page }) => {
  await fixture(page, "a=5\n"); await next(page); await saved(page);
  await expect.poll(async () => (await record(page))!.nextSteps.filter((e) => e.codeRevealing).length).toBe(2);
  const identity = (await record(page))!.attemptId; await page.reload(); await ready(page);
  await expect.poll(async () => (await learningEvidence(page)).classification?.revealingRequestCount).toBe(1);
  await fixture(page, canonical); await run(page);
  await expect(page.getByTestId("attempt-result")).toHaveAttribute("data-status", "guided-independent");
  await saved(page); expect((await record(page))!.attemptId).toBe(identity);
});
test("a post-reload request has a new identity and two requests give Supported", async ({ page }) => {
  await fixture(page, "a=5\n"); await next(page); await saved(page);
  const first = (await record(page))!.nextSteps.find((event) => event.kind === "next_step_requested")!.requestId;
  await page.reload(); await ready(page); await next(page); await saved(page);
  const requests = (await record(page))!.nextSteps.filter((event) => event.kind === "next_step_requested");
  expect(requests).toHaveLength(2); expect(requests[0].requestId).toBe(first); expect(requests[1].requestId).not.toBe(first);
  await fixture(page, canonical); await run(page); await expect(page.getByTestId("attempt-result")).toHaveAttribute("data-status", "supported");
  await expect.poll(async () => (await learningEvidence(page)).classification?.revealingRequestCount).toBe(2);
});
test("Hint history retains all authored strengths and does not block Independent across reload", async ({ page }) => {
  await page.getByRole("button", { name: "Hint", exact: true }).press("Enter");
  for (const name of Object.values(hintLabels)) await page.getByRole("button", { name, exact: true }).press("Enter");
  await saved(page); await expect.poll(async () => (await record(page))!.hints.length).toBe(5); const before = (await record(page))!.hints;
  await page.reload(); await ready(page); expect((await record(page))!.hints).toEqual(before);
  await page.getByRole("button", { name: "Hint", exact: true }).press("Enter"); await expect.poll(async () => (await learningEvidence(page)).hints.length).toBe(5);
  await fixture(page, canonical); await run(page); await expect(page.getByTestId("attempt-result")).toHaveAttribute("data-status", "independent");
});
test("pending repair exposure survives but its acceptance and plan do not", async ({ page }) => {
  const unfinished = "x=5\ny=10\nanswer=x+"; await fixture(page, unfinished); await next(page);
  await expect(page.getByTestId("repair-code")).toBeVisible(); await expect.poll(async () => (await learningEvidence(page)).classification?.revealingRequestCount).toBe(1); await saved(page);
  await page.reload(); await ready(page); expect(await source(page)).toBe(unfinished);
  await expect(page.getByRole("button", { name: "Accept repair" })).toHaveCount(0);
  await expect(page.getByTestId("repair-proposal")).toHaveCount(0); await expect(page.getByRole("button", { name: "Undo Next Step" })).toHaveCount(0);
  await expect.poll(async () => (await learningEvidence(page)).classification?.revealingRequestCount).toBe(1);
  await next(page); await expect(page.getByRole("button", { name: "Accept repair" })).toBeEnabled();
  await expect.poll(async () => (await learningEvidence(page)).classification?.revealingRequestCount).toBe(2);
  await page.getByRole("button", { name: "Cancel", exact: true }).press("Enter"); expect(await source(page)).toBe(unfinished);
});
test("cancelled preview and Undo evidence survive; old targeted/native Undo is unavailable", async ({ page }) => {
  await fixture(page, "x=5\ny=10\nanswer=x+"); await next(page); await page.getByRole("button", { name: "Cancel", exact: true }).press("Enter");
  await fixture(page, "x=5\ny=10\nanswer=x+y\n"); await next(page); await page.getByRole("button", { name: "Undo Next Step" }).press("Enter"); await saved(page);
  const before = await source(page), history = (await record(page))!.nextSteps; await page.reload(); await ready(page);
  expect((await record(page))!.nextSteps).toEqual(history); await expect(page.getByRole("button", { name: "Undo Next Step" })).toHaveCount(0);
  await page.evaluate(async () => { const url = "/vendor/monaco/editor.js"; const m = await import(url) as typeof import("monaco-editor"); m.editor.getEditors()[0].focus(); });
  await page.getByRole("textbox", { name: "Python source" }).press("ControlOrMeta+Z"); expect(await source(page)).toBe(before);
  await fixture(page, canonical); await run(page); await expect(page.getByTestId("attempt-result")).toHaveAttribute("data-status", "supported");
});
test("clearing source retains the attempt and assistance instead of resetting independence", async ({ page }) => {
  await next(page); await saved(page); const identity = (await record(page))!.attemptId;
  await fixture(page, ""); await saved(page); await page.reload(); await ready(page);
  expect(await source(page)).toBe(""); expect((await record(page))!.attemptId).toBe(identity);
  await expect.poll(async () => (await learningEvidence(page)).classification?.revealingRequestCount).toBe(1);
});
for (const [label, patch, state] of [
  ["content", { contentVersion: 2 }, "incompatible"], ["schema", { schemaVersion: 2 }, "incompatible"],
  ["foreign problem", { problemId: "foreign" }, "incompatible"], ["policy", { classificationPolicyVersion: "future" }, "incompatible"],
  ["corrupt", { source: 14 }, "invalid"], ["serialized runtime authority", { functional: { status: "pass" } }, "invalid"],
] as const) test(`${label} record is retained but never injected into the fresh workspace`, async ({ page }) => {
  const value = { ...(await record(page))!, source: canonical, ...patch }; await replaceStored(page, value); await page.reload(); await ready(page);
  await expect(status(page)).toHaveAttribute("data-state", state); expect(await source(page)).toBe("");
  await expect.poll(async () => (await learningEvidence(page)).assessment?.functional?.status).toBe("not-run");
  await fixture(page, "# in memory"); expect(await record(page)).toEqual(value);
});
test("an aborted real IndexedDB transaction leaves the prior committed record intact", async ({ page }) => {
  const before = (await record(page))!; await replaceStored(page, { ...before, source: "partially written", revision: 999 }, true);
  expect(await record(page)).toEqual(before); await page.reload(); await ready(page); expect(await source(page)).toBe(before.source);
});
test("real two-tab revision conflict pauses saving instead of silently overwriting", async ({ page, context }) => {
  const second = await context.newPage(); await second.goto("/problem/add-two-numbers"); await ready(second); await saved(second);
  expect((await record(second))!.attemptId).toBe((await record(page))!.attemptId);
  await fixture(page, "# first tab"); await saved(page); await fixture(second, "# second tab");
  await expect(status(second)).toHaveAttribute("data-state", "conflict"); expect(await source(second)).toBe("# second tab");
  expect((await record(page))!.source).toBe("# first tab"); await second.close();
});
test("IndexedDB unavailable keeps Hint, Next Step, editing, real Run and classification working", async ({ page }) => {
  await page.addInitScript(() => { Object.defineProperty(globalThis, "indexedDB", { get() { throw new Error("Unavailable"); } }); });
  await page.reload(); await ready(page); await expect(status(page)).toHaveAttribute("data-state", "unavailable");
  await page.getByRole("button", { name: "Hint", exact: true }).press("Enter"); await page.getByRole("button", { name: "Programming logic", exact: true }).press("Enter");
  await fixture(page, "a=5\nb=10\nresult=a+b\n"); await next(page); await run(page);
  await expect(page.getByTestId("attempt-result")).toHaveAttribute("data-status", "guided-independent"); await expect(status(page)).toContainText("keep learning in memory");
});
test("write/quota failure keeps working source in memory and does not claim it is saved", async ({ page }) => {
  await page.evaluate(() => {
    const original = IDBDatabase.prototype.transaction;
    IDBDatabase.prototype.transaction = function (...args: Parameters<typeof original>) {
      if (args[1] === "readwrite") throw new DOMException("Simulated full storage", "QuotaExceededError");
      return original.apply(this, args);
    };
  });
  await fixture(page, canonical); await expect(status(page)).toHaveAttribute("data-state", "unavailable");
  expect(await source(page)).toBe(canonical); expect((await record(page))!.source).toBe(""); await run(page);
  await expect(page.getByTestId("attempt-result")).toHaveAttribute("data-status", "independent");
});
test("local status is keyboard/readable, no colour-only signal, and isolated storage starts a fresh attempt", async ({ page, browser }) => {
  const region = page.getByRole("region", { name: "Local progress" }); await region.focus(); await expect(region).toBeFocused();
  await expect(region.getByRole("status")).toHaveAttribute("aria-live", "polite"); await expect(region).toContainText("Saved locally on this browser"); await expect(region).toContainText("Undo starts fresh");
  await fixture(page, canonical); await saved(page); const first = (await record(page))!;
  const context = await browser.newContext(); try {
    const fresh = await context.newPage(); await fresh.goto("http://127.0.0.1:3100/problem/add-two-numbers"); await ready(fresh); await saved(fresh);
    expect(await source(fresh)).toBe(""); expect((await record(fresh))!.attemptId).not.toBe(first.attemptId);
  } finally { await context.close(); }
  await page.screenshot({ path: "test-results/unit-9-local-progress.png", fullPage: true });
});
