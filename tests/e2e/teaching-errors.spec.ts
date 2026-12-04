import { menuItem, menuItems } from "./workspace-menu";
import { learningEvidence, stepEvents } from "./learning-evidence";
import { expect, test, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { pythonTeachingErrors } from "../../content/python/teaching-errors";
import type { ExecutionResult } from "../../lib/contracts/runtime";
import { LOCAL_DATABASE, LOCAL_STORE, type LocalAttemptRecord } from "../../lib/contracts/local-attempt";

type ErrorAudit = { results: ExecutionResult[]; executions: number; workers: number };
type ErrorAuditWindow = typeof window & { teachingErrorAudit: ErrorAudit };
const canonical = "a=5\nb=10\nresult=a+b\nprint(result)\n";
const nameFailure = "a=5\nb=10\nprint(total)\n";
const panel = (page: Page) => page.getByTestId("teaching-error");
const attemptId = (page: Page) => page.getByTestId("local-attempt").getAttribute("data-attempt-id");
async function ready(page: Page) {
  await expect(page.getByText("Python editor ready")).toBeVisible();
  await expect(page.getByRole("button", { name: "Next Step", exact: true })).toBeEnabled();
}
async function source(page: Page) {
  return page.evaluate(async () => {
    const url = "/vendor/monaco/editor.js", monaco = await import(url) as typeof import("monaco-editor");
    return monaco.editor.getEditors()[0].getModel()!.getValue();
  });
}
async function fixture(page: Page, code: string) {
  await page.evaluate(async (code) => {
    const url = "/vendor/monaco/editor.js", monaco = await import(url) as typeof import("monaco-editor");
    monaco.editor.getEditors()[0].getModel()!.setValue(code);
  }, code);
  expect(await source(page)).toBe(code);
}
async function audit(page: Page) { return page.evaluate(() => (window as ErrorAuditWindow).teachingErrorAudit); }
async function run(page: Page, code: string, status = "failed") {
  await fixture(page, code); const count = (await audit(page)).results.length;
  await page.getByRole("button", { name: "Run", exact: true }).press("Enter");
  await expect.poll(async () => (await audit(page)).results.length, { timeout: 70_000 }).toBe(count + 1);
  await expect(page.getByTestId("runtime-state")).toHaveText(status);
  const result = (await audit(page)).results.at(-1)!;
  expect(result.mode).toBe("run"); expect(result.source).toBe(code); expect(await source(page)).toBe(code);
  return result;
}
async function highlights(page: Page) {
  return page.evaluate(async () => {
    const url = "/vendor/monaco/editor.js", monaco = await import(url) as typeof import("monaco-editor");
    return monaco.editor.getEditors()[0].getModel()!.getAllDecorations()
      .filter((item) => item.options.className === "teaching-error-line")
      .map((item) => ({ start: item.range.startLineNumber, end: item.range.endLineNumber }));
  });
}
async function action(page: Page, name: string, confirmation: string) {
  await (menuItems.includes(name) ? await menuItem(page, name) : page.getByRole("button", { name, exact: true })).press("Enter");
  await page.getByRole("button", { name: confirmation, exact: true }).press("Enter");
  await expect(page.getByRole("dialog")).not.toBeVisible();
}
async function record(page: Page) {
  return page.evaluate(async ({ database, store }) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(database, 1); request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error);
    });
    try { return await new Promise<LocalAttemptRecord>((resolve, reject) => {
      const transaction = db.transaction(store), request = transaction.objectStore(store).get("add_two_numbers");
      request.onsuccess = () => resolve(request.result as LocalAttemptRecord); request.onerror = () => reject(request.error);
    }); } finally { db.close(); }
  }, { database: LOCAL_DATABASE, store: LOCAL_STORE });
}
async function saved(page: Page) {
  await expect(page.getByTestId("local-save")).toHaveAttribute("data-state", "saved");
  const current = await source(page); await expect.poll(async () => (await record(page)).source).toBe(current);
}
async function stale(page: Page) {
  await expect(panel(page)).toHaveAttribute("data-status", "stale");
  await expect(page.getByTestId("teaching-error-text")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Inspect with Step Through", exact: true })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Open relevant Hint", exact: true })).toHaveCount(0);
  expect(await highlights(page)).toEqual([]);
}
async function absent(page: Page) {
  await expect.poll(async () => (await learningEvidence(page)).teachingError?.status).toBe("unavailable");
  expect((await learningEvidence(page)).teachingError?.snapshot.source).toBe(await source(page));
  await expect(panel(page)).not.toBeVisible();
  await expect(page.getByTestId("teaching-error-text")).toHaveCount(0); expect(await highlights(page)).toEqual([]);
}

test.beforeEach(async ({ page, context }) => {
  await context.addInitScript(() => {
    const NativeWorker = window.Worker;
    (window as ErrorAuditWindow).teachingErrorAudit = { results: [], executions: 0, workers: 0 };
    window.Worker = class extends NativeWorker {
      private observed: boolean;
      constructor(url: string | URL, options?: WorkerOptions) {
        super(url, options); this.observed = String(url).includes("python.worker.js");
        if (this.observed) {
          (window as ErrorAuditWindow).teachingErrorAudit.workers++;
          this.addEventListener("message", (event) => {
            if (event.data.type === "result") (window as ErrorAuditWindow).teachingErrorAudit.results.push(event.data.result as ExecutionResult);
          });
        }
      }
      postMessage(message: unknown, options?: StructuredSerializeOptions | Transferable[]) {
        if (this.observed && (message as { type: string }).type === "execute") (window as ErrorAuditWindow).teachingErrorAudit.executions++;
        if (Array.isArray(options)) super.postMessage(message, options); else super.postMessage(message, options);
      }
    };
  });
  await page.goto("/problem/add-two-numbers"); await ready(page);
});

const cases = [
  { type: "NameError", code: nameFailure, line: 3 },
  { type: "SyntaxError", code: "a = 5\nb =\n", line: 2 },
  { type: "TypeError", code: 'a = 5\nb = "10"\nprint(a + b)\n', line: 3 },
  { type: "ZeroDivisionError", code: "numerator=5\ndenominator=0\nprint(numerator / denominator)\n", line: 3 },
  { type: "IndexError", code: "values=[5,10]\nprint(values[2])\n", line: 2 },
] as const;
for (const entry of cases) test(`real ${entry.type} keeps structured raw evidence beside authored technical help and preserves exact source`, async ({ page }) => {
  const result = await run(page, entry.code), authored = pythonTeachingErrors.explanations.find((item) => item.exceptionType === entry.type)!;
  expect(result.error!.type).toBe(entry.type); expect(result.error!.line).toBe(entry.line);
  await expect(panel(page)).toHaveAttribute("data-status", "explained");
  await expect(panel(page)).toHaveAttribute("data-run-id", result.runId);
  await expect(panel(page)).toHaveAttribute("data-explanation-id", authored.id);
  await expect(panel(page)).toHaveAttribute("data-code-revealing", "false");
  await expect(page.getByTestId("python-error")).toHaveText(result.error!.traceback);
  await expect(page.getByTestId("python-message")).toContainText(result.error!.type);
  await expect(page.getByTestId("python-message")).toContainText(result.error!.message);
  await expect(page.getByTestId("teaching-error-text")).toHaveText(authored.explanation);
  await expect(page.getByTestId("teaching-error-text")).not.toContainText(/off.by.one|misconception|you forgot|you made|typo/i);
  await expect(page.getByTestId("teaching-error-location")).toContainText(`line ${entry.line}`);
  expect(await highlights(page)).toEqual([{ start: entry.line, end: entry.line }]);
  await expect(page.getByTestId("debug-replay")).toHaveAttribute("data-state", "idle");
  await expect(page.getByTestId("hint-content")).toHaveCount(0);
  await expect.poll(async () => (await stepEvents(page)).length).toBe(0);
  await expect.poll(async () => (await learningEvidence(page)).classification?.revealingRequestCount).toBe(0);
  await expect(page.getByRole("button", { name: "Accept repair", exact: true })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Inspect with Step Through", exact: true })).toHaveCount(entry.type === "SyntaxError" ? 0 : 1);
  await expect(page.getByRole("button", { name: "Open relevant Hint", exact: true })).toHaveCount(entry.type === "IndexError" || entry.type === "ZeroDivisionError" ? 0 : 1);
  const summary = page.getByText(`What this error means · ${entry.type}`, { exact: true });
  await summary.press("Enter"); expect(await source(page)).toBe(entry.code);
  await summary.press("Enter"); expect(await source(page)).toBe(entry.code);
});

test("a manually raised real SyntaxError cannot highlight an unrelated filename's reported line", async ({ page }) => {
  const code = 'a=5\nraise SyntaxError("external location fixture", ("other.py", 1, 1, "x ="))\n';
  const result = await run(page, code); expect(result.error!.type).toBe("SyntaxError"); expect(result.error!.line).toBe(2);
  await expect(page.getByTestId("python-error")).toHaveText(result.error!.traceback);
  await expect(page.getByTestId("python-error")).toContainText("other.py");
  await expect(page.getByTestId("teaching-error-location")).toContainText("line 2");
  expect(await highlights(page)).toEqual([{ start: 2, end: 2 }]); expect(await source(page)).toBe(code);
});

test("an unsupported real ValueError preserves the raw exception without inventing help or a misconception", async ({ page }) => {
  const code = 'raise ValueError("unit12 unsupported value")\n', result = await run(page, code);
  await expect(panel(page)).toHaveAttribute("data-status", "unsupported"); await expect(panel(page)).toHaveAttribute("data-run-id", result.runId);
  await expect(panel(page)).toHaveAttribute("data-explanation-id", "");
  await expect(page.getByTestId("python-error")).toHaveText(result.error!.traceback);
  await expect(page.getByTestId("teaching-error-text")).toHaveText("Python reported this error, but this version does not yet have an authored teaching explanation for it.");
  await expect(panel(page).getByRole("button")).toHaveCount(0); expect(await source(page)).toBe(code);
});

test("manual source editing and native Undo stale the old teaching report without reviving its error line", async ({ page }) => {
  await run(page, nameFailure);
  await page.evaluate(async () => {
    const url = "/vendor/monaco/editor.js", monaco = await import(url) as typeof import("monaco-editor"), editor = monaco.editor.getEditors()[0];
    editor.pushUndoStop(); editor.executeEdits("manual fixture", [{ range: new monaco.Range(1, 1, 1, 1), text: "# changed\n" }]); editor.pushUndoStop();
  });
  await stale(page); await page.getByRole("textbox", { name: "Python source" }).focus();
  await page.getByRole("textbox", { name: "Python source" }).press("ControlOrMeta+Z");
  await expect.poll(() => source(page)).toBe(nameFailure); await stale(page);
  await expect.poll(async () => (await learningEvidence(page)).assessment?.functional?.status).toBe("stale");
});

test("SyntaxError teaching does not accept a repair; explicit Next Step acceptance and Undo stale it", async ({ page }) => {
  const code = "x=5\ny=10\nanswer=x+"; await run(page, code);
  await expect(panel(page)).toHaveAttribute("data-explanation-id", "python_error_syntax"); expect(await source(page)).toBe(code);
  await page.getByRole("button", { name: "Next Step", exact: true }).press("Enter");
  await expect(page.getByTestId("repair-code")).toBeVisible(); expect(await source(page)).toBe(code);
  await expect(panel(page)).toHaveAttribute("data-status", "explained");
  await page.getByRole("button", { name: "Accept repair", exact: true }).press("Enter");
  await expect.poll(() => source(page)).not.toBe(code); await stale(page);
  await page.getByRole("button", { name: "Undo Next Step", exact: true }).press("Enter");
  await expect.poll(() => source(page)).toBe(code); await stale(page);
  await expect.poll(async () => (await learningEvidence(page)).classification?.revealingRequestCount).toBe(1);
});

test("a successful newer Run supersedes a failed Run rather than keeping its teaching explanation", async ({ page }) => {
  const failure = await run(page, nameFailure); const success = await run(page, canonical, "finished");
  expect(success.runId).not.toBe(failure.runId); await absent(page);
  await expect(page.getByTestId("python-error")).toHaveCount(0); await expect(page.getByTestId("stdout")).toHaveText("15\n");
  await expect(page.getByTestId("attempt-result")).toHaveAttribute("data-status", "independent");
  await expect.poll(async () => (await learningEvidence(page)).classification?.revealingRequestCount).toBe(0);
});

test("a newer TypeError replaces NameError using only the new structured result", async ({ page }) => {
  const first = await run(page, nameFailure), second = await run(page, cases[2].code);
  expect(second.runId).not.toBe(first.runId); await expect(panel(page)).toHaveAttribute("data-run-id", second.runId);
  await expect(panel(page)).toHaveAttribute("data-explanation-id", "python_error_type");
  await expect(page.getByTestId("python-error")).toHaveText(second.error!.traceback);
  await expect(page.getByText("What this error means · NameError", { exact: true })).toHaveCount(0);
  expect(await source(page)).toBe(cases[2].code);
});

test("relevant Hint is learner-triggered and records the existing authored metadata without revealing code", async ({ page }) => {
  await run(page, nameFailure); await saved(page); const before = await record(page), id = await attemptId(page);
  expect(before.hints).toEqual([]); expect(before.nextSteps).toEqual([]);
  const findings = [await page.getByTestId("functional-result").textContent(), await page.getByTestId("concept-result").textContent()];
  const control = page.getByRole("button", { name: "Open relevant Hint", exact: true }); await control.focus(); await control.press("Enter");
  await expect(page.getByTestId("hint-content")).toContainText("Variables needed"); await saved(page);
  const after = await record(page); expect(after.hints).toHaveLength(1);
  expect(after.hints[0]).toMatchObject({ attemptId: id, category: "variables", strength: 2, band: "reasoning", codeRevealing: false, event: "hint_revealed", applied: false });
  expect(after.hints[0].hintId).toBeTruthy(); expect(after.hints[0].id).toBeTruthy(); expect(after.nextSteps).toEqual([]);
  const row = (await learningEvidence(page)).hints; expect(row).toHaveLength(1);
  expect(row[0]).toMatchObject({ category: "variables", strength: 2, codeRevealing: false });
  expect([await page.getByTestId("functional-result").textContent(), await page.getByTestId("concept-result").textContent()]).toEqual(findings);
  expect(await source(page)).toBe(nameFailure); await expect.poll(async () => (await learningEvidence(page)).classification?.revealingRequestCount).toBe(0);
  await run(page, canonical, "finished"); await expect(page.getByTestId("attempt-result")).toHaveAttribute("data-status", "independent");
});

test("Inspect with Step Through is explicit, uses one existing real trace run, and cannot become normal-Run teaching authority", async ({ page }) => {
  const result = await run(page, nameFailure); expect((await audit(page)).executions).toBe(1);
  await expect(page.getByTestId("debug-replay")).toHaveAttribute("data-state", "idle");
  await page.getByRole("button", { name: "Inspect with Step Through", exact: true }).press("Enter");
  await expect(page.getByTestId("debug-replay")).toHaveAttribute("data-state", "ready", { timeout: 70_000 });
  const inspected = (await audit(page)).results.at(-1)!; expect(inspected.mode).toBe("trace"); expect(inspected.runId).not.toBe(result.runId);
  expect(inspected.error!.type).toBe("NameError"); expect(inspected.trace.some((event) => event.event === "exception")).toBe(true);
  expect((await audit(page)).executions).toBe(2); await absent(page);
  await expect(page.getByTestId("python-error")).toHaveText(inspected.error!.traceback);
  await expect.poll(async () => (await learningEvidence(page)).assessment?.functional?.status).toBe("unavailable");
  await expect.poll(async () => (await learningEvidence(page)).classification?.revealingRequestCount).toBe(0);
  await page.getByRole("button", { name: "Next", exact: true }).press("Enter"); expect(await source(page)).toBe(nameFailure);
});

test("opening technical help preserves independent concept evidence and never creates a code-revealing assistance event", async ({ page }) => {
  const code = canonical + "print(missing)\n"; await run(page, code);
  await expect(page.getByTestId("functional-result")).toHaveAttribute("data-status", "fail"); await expect.poll(async () => (await learningEvidence(page)).assessment?.concept?.status).toBe("pass");
  const findings = [await page.getByTestId("functional-result").innerText(), await page.getByTestId("concept-result").innerText(), await page.getByTestId("attempt-result").innerText()];
  const summary = page.getByText("What this error means · NameError", { exact: true }); await summary.press("Enter"); await summary.press("Enter");
  expect([await page.getByTestId("functional-result").innerText(), await page.getByTestId("concept-result").innerText(), await page.getByTestId("attempt-result").innerText()]).toEqual(findings);
  await saved(page); expect((await record(page)).hints).toEqual([]); expect((await record(page)).nextSteps).toEqual([]); expect(await source(page)).toBe(code);
});

test("reload restores exact source but neither current error authority nor raw teaching/runtime history in export", async ({ page }) => {
  await run(page, nameFailure); await saved(page); const id = await attemptId(page);
  const waiting = page.waitForEvent("download"); await (await menuItem(page, "Download this task's data")).press("Enter");
  const download = await waiting, text = await readFile((await download.path())!, "utf8");
  const data = JSON.parse(text) as { current: LocalAttemptRecord[] }; expect(data.current[0].source).toBe(nameFailure);
  for (const key of ['"teachingError"', '"rawError"', '"traceback"', '"errorExplanation"', '"python_error_name"']) expect(text).not.toContain(key);
  expect(text).not.toContain("NameError: name 'total' is not defined");
  await page.reload(); await ready(page); expect(await attemptId(page)).toBe(id); expect(await source(page)).toBe(nameFailure); await absent(page);
  await expect(page.getByTestId("python-error")).toHaveCount(0); await expect.poll(async () => (await learningEvidence(page)).assessment?.functional?.status).toBe("not-run");
});

test("Reset source and exact native Undo leave teaching stale even when the failed source returns", async ({ page }) => {
  await run(page, nameFailure); const id = await attemptId(page); await action(page, "Reset code", "Yes, reset my code");
  await expect.poll(() => source(page)).toBe(""); await stale(page); expect(await attemptId(page)).toBe(id);
  await page.getByRole("textbox", { name: "Python source" }).focus(); await page.getByRole("textbox", { name: "Python source" }).press("ControlOrMeta+Z");
  await expect.poll(() => source(page)).toBe(nameFailure); await stale(page);
});

for (const [name, confirmation] of [["Start this task again", "Yes, start again"]]) test(`${name} removes current error authority through a clean attempt boundary`, async ({ page }) => {
  await run(page, nameFailure); const oldId = await attemptId(page); await action(page, name, confirmation);
  await expect(page.getByTestId("local-attempt")).not.toHaveAttribute("data-attempt-id", oldId!); await ready(page);
  expect(await source(page)).toBe(""); await absent(page); await expect(page.getByTestId("python-error")).toHaveCount(0);
  await expect.poll(async () => (await learningEvidence(page)).classification?.revealingRequestCount).toBe(0);
});

test("real two-tab conflict recovery invalidates a current error even when the saved source text is identical", async ({ page, context }) => {
  await saved(page); const second = await context.newPage(); await second.goto("/problem/add-two-numbers"); await ready(second); await saved(second);
  await fixture(page, nameFailure); await saved(page); await run(second, nameFailure);
  await expect(second.getByTestId("local-save")).toHaveAttribute("data-state", "conflict");
  await expect(panel(second)).toHaveAttribute("data-status", "explained"); const identity = await attemptId(second);
  await action(second, "Reload saved attempt", "Confirm reload saved attempt"); await ready(second);
  expect(await source(second)).toBe(nameFailure); expect(await attemptId(second)).toBe(identity); await absent(second);
  await expect(second.getByTestId("python-error")).toHaveCount(0); await expect.poll(async () => (await learningEvidence(second)).assessment?.functional?.status).toBe("not-run"); await second.close();
});

test("keyboard-readable details and learner-controlled actions use short polite announcements without replacing the raw report", async ({ page }) => {
  const result = await run(page, nameFailure);
  const summary = page.getByText("What this error means · NameError", { exact: true }); await summary.focus(); await expect(summary).toBeFocused();
  await summary.press("Enter"); await expect(page.getByTestId("teaching-error-text")).not.toBeVisible();
  await expect(page.getByTestId("python-error")).toBeVisible(); await summary.press("Enter"); await expect(page.getByTestId("teaching-error-text")).toBeVisible();
  await page.keyboard.press("Tab"); await expect(page.getByRole("button", { name: "Inspect with Step Through", exact: true })).toBeFocused();
  await page.keyboard.press("Tab"); await expect(page.getByRole("button", { name: "Open relevant Hint", exact: true })).toBeFocused();
  const announcement = panel(page).getByRole("status"); await expect(announcement).toHaveAttribute("aria-live", "polite"); await expect(announcement).toContainText("Python reported NameError");
  expect((await announcement.innerText()).length).toBeLessThan(180); expect(await announcement.innerText()).not.toContain(result.error!.traceback);
  expect(await source(page)).toBe(nameFailure); await panel(page).screenshot({ path: "test-results/unit-12-teaching-error.png" });
});

test("error-like stderr from a successful real program cannot manufacture a technical explanation", async ({ page }) => {
  const code = 'import sys\nsys.stderr.write("NameError: name total is not defined\\n")\nprint(15)\n';
  const result = await run(page, code, "finished"); expect(result.error).toBeNull(); expect(result.stderr).toContain("NameError");
  await expect(page.getByTestId("stderr")).toContainText("NameError"); await absent(page); expect(await source(page)).toBe(code);
});

test("Stop during a newer Run clears the old error without inventing teaching evidence, then a clean Run can succeed", async ({ page }) => {
  await run(page, nameFailure); await fixture(page, "while True:\n    pass\n");
  await page.getByRole("button", { name: "Run", exact: true }).press("Enter");
  await expect(page.getByTestId("runtime-state")).toHaveText("running", { timeout: 70_000 }); await absent(page);
  await page.getByRole("button", { name: "Stop", exact: true }).press("Enter"); await expect(page.getByTestId("runtime-state")).toHaveText("stopped"); await absent(page);
  await run(page, canonical, "finished"); await absent(page); await expect(page.getByTestId("stdout")).toHaveText("15\n");
});
