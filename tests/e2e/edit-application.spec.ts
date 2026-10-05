import { expect, test, type Page } from "@playwright/test";
import { addTwoNumbers as problem } from "../../content/variables/add-two-numbers";
import type { ApplicationContext, ApplicationAnalysis } from "../../lib/contracts/edit-application";
import type { EditPlan } from "../../lib/contracts/edit-plan";
import type * as Monaco from "monaco-editor";

type App = ReturnType<typeof import("../../features/next-step/edit-application").createEditApplication>;
declare global {
  interface Window {
    unit5Harness: { app: App; analysis: ApplicationAnalysis; context: ApplicationContext; editor: Monaco.editor.ICodeEditor; monaco: typeof Monaco; plan: EditPlan };
  }
}
async function fixture(page: Page, source: string, selection = false) {
  await page.evaluate(async ({ source, problem, selection }) => {
    const url = "/vendor/analysis/application.js", e = "/vendor/monaco/editor.js";
    const api = await import(url) as typeof import("../../features/next-step/application-browser");
    const monaco = await import(e) as typeof Monaco, editor = monaco.editor.getEditors()[0], model = editor.getModel()!;
    window.unit5Harness?.app.dispose();
    model.setValue(source); // Original fixture only; application never calls setValue.
    editor.setSelection(new monaco.Selection(1, 1, 1, 1));
    const context = { problem }, composed = api.createBrowserApplication(monaco, editor, () => context);
    const cursor = { source, start: 0, end: 0 };
    const plan = await composed.analysis.prepare(source, context, selection ? cursor : undefined);
    window.unit5Harness = { app: composed.application, analysis: composed.analysis, context, editor, monaco, plan };
  }, { source, problem, selection });
}
test.beforeEach(async ({ page }) => { await page.goto("/problem/add-two-numbers"); await expect(page.getByText("Monaco ready · Python")).toBeVisible(); });

test("real Monaco applies one validated action and exactly undoes every required example", async ({ page }) => {
  const sources = ["", "first_number = 5", "x = 5\ny = 10\n", "x=5\ny=10\nanswer=x+y\n", "a = 5\nb = 10\nprint(a + b)\n", '# 🌏 keep  \n\nα=5  # input \nβ=10\n\n', 'result="notes"\nx=5\ny=10\n', "# keep\r\nx=5\r\ny=10  \r\n"];
  for (const source of sources) {
    await fixture(page, source);
    const result = await page.evaluate(async () => {
      const { app, editor, plan, context } = window.unit5Harness, model = editor.getModel()!;
      const selection = editor.getSelection()!.toString(), eol = model.getEOL(), applied = await app.apply(plan), after = model.getValue();
      const p = "/vendor/analysis/planner.js", n = "/vendor/analysis/next-action.js";
      const planner = await import(p) as typeof import("../../lib/step-engine/planner-browser");
      const selector = await import(n) as typeof import("../../lib/step-engine/next-action-browser");
      const stale = !planner.isPlanCurrent(plan, { source: after, ...context }) && !selector.isProposalCurrent(plan.proposal, after, context.problem);
      const duplicate = await app.apply(plan), undone = await app.undo();
      return { applied, after, duplicate, undone, restored: model.getValue(), selection, restoredSelection: editor.getSelection()!.toString(), eol, restoredEOL: model.getEOL(), stale, plan, events: app.events() };
    });
    expect(result.applied, JSON.stringify({ source, result })).toMatchObject({ status: "applied" }); expect(result.duplicate).toMatchObject({ status: "rejected", reason: "already-applied" });
    expect(result.undone).toMatchObject({ status: "undone", source }); expect(result.restored).toBe(source);
    expect(result.restoredSelection).toBe(result.selection); expect(result.restoredEOL).toBe(result.eol); expect(result.stale).toBe(true);
    if (!("edit" in result.plan)) throw new Error("No plan");
    const { edit, stepId } = result.plan;
    expect(result.after).toBe(source.slice(0, edit.start) + edit.text + source.slice(edit.end));
    expect(Buffer.from(result.after.slice(0, edit.start))).toEqual(Buffer.from(source.slice(0, edit.start)));
    expect(Buffer.from(result.after.slice(edit.start + edit.text.length))).toEqual(Buffer.from(source.slice(edit.end)));
    if (result.applied.status === "applied") expect(result.applied.recognition.recognisedStepIds).toContain(stepId);
    if (result.undone.status === "undone") expect(result.undone.recognition.recognisedStepIds).not.toContain(stepId);
    expect(result.events.map((event) => event.kind)).toEqual(["code-revealed", "edit-applied", "edit-undone"]);
    if (source.includes("print(a + b)")) expect(result.after).toBe("a = 5\nb = 10\nresult = a + b\nprint(a + b)\n");
    if (source.includes('result="notes"')) expect(result.after).toContain("result_2 = x + y");
  }
  await expect(page.getByRole("button", { name: "Next Step", exact: true })).toHaveCount(1);
});

test("one keyboard Undo restores exact source and selection without erasing assistance", async ({ page }) => {
  const source = "# keep  \n\nα=5\nβ=10 # keep\n";
  await fixture(page, source);
  const before = await page.evaluate(async () => {
    const { app, editor, plan, monaco } = window.unit5Harness;
    editor.setSelection(new monaco.Selection(4, 4, 3, 2));
    const selection = editor.getSelection()!.toString();
    app.request(); await app.apply(plan); editor.focus(); return selection;
  });
  await page.getByRole("textbox", { name: "Python source" }).press("ControlOrMeta+Z");
  const result = await page.evaluate(async () => {
    const { app, editor, analysis, context } = window.unit5Harness, source = editor.getModel()!.getValue();
    return { source, selection: editor.getSelection()!.toString(), events: app.events(), recognition: await analysis.recognise(source, context) };
  });
  expect(result.source).toBe(source); expect(result.selection).toBe(before);
  expect(result.events.map((event) => event.kind)).toEqual(["next-step-requested", "code-revealed", "edit-applied", "edit-undone"]);
  expect(result.recognition.recognisedStepIds).not.toContain("add_step_sum");
});

test("repair requires actual reveal and acceptance; editing after reveal invalidates consent", async ({ page }) => {
  const source = "x=5\ny=10\nanswer=x+ # keep  \n";
  await fixture(page, source, true);
  const result = await page.evaluate(async () => {
    const { app, editor, plan } = window.unit5Harness, model = editor.getModel()!;
    const absent = await app.apply(plan);
    const id = app.reveal(plan, (code, reason) => {
      const node = document.createElement("pre"); node.setAttribute("data-testid", "test-only-repair-reveal"); node.textContent = `TEST HARNESS ONLY\n${code}\n${reason}`; document.body.append(node); return true;
    })!;
    const unaccepted = await app.apply(plan, id), accepted = app.acceptRepair(id), result = await app.apply(plan, id), after = model.getValue();
    return { absent, unaccepted, accepted, result, after, events: app.events(), undo: await app.undo() };
  });
  expect(result.absent).toMatchObject({ reason: "acceptance-required" }); expect(result.unaccepted).toMatchObject({ reason: "acceptance-required" });
  expect(result.accepted).toBe(true); expect(result.result.status).toBe("applied"); expect(result.after).toBe("x=5\ny=10\nanswer=x+ y # keep  \n");
  await expect(page.getByTestId("test-only-repair-reveal")).toContainText(" y");
  expect(result.events.map((event) => event.kind)).toEqual(["code-revealed", "repair-accepted", "code-revealed", "edit-applied"]);
  await fixture(page, source, true);
  const stale = await page.evaluate(async () => {
    const { app, editor, plan, monaco } = window.unit5Harness;
    const id = app.reveal(plan, () => true)!; app.acceptRepair(id);
    editor.executeEdits("manual-fixture", [{ range: new monaco.Range(1, 1, 1, 1), text: "# manual\n" }]);
    const before = editor.getModel()!.getValue(), accepted = app.acceptRepair(id), result = await app.apply(plan, id);
    return { accepted, result, before, after: editor.getModel()!.getValue() };
  });
  expect(stale.accepted).toBe(false); expect(stale.result.status).toBe("rejected"); expect(stale.after).toBe(stale.before);
});

test("pending analysis, changed selection/content and double Apply cannot cause stale edits", async ({ page }) => {
  await fixture(page, "a=5", true);
  const guards = await page.evaluate(async () => {
    const { app, editor, plan, context, monaco } = window.unit5Harness;
    editor.setPosition({ lineNumber: 1, column: 2 }); const selection = await app.apply(plan);
    editor.setPosition({ lineNumber: 1, column: 1 }); context.problem = { ...context.problem, version: 2 }; const content = await app.apply(plan);
    context.problem = { ...context.problem, version: 1 }; const invalid = structuredClone(plan);
    if ("edit" in invalid) invalid.edit.end = 999;
    const range = await app.apply(invalid);
    const changed = structuredClone(plan); Object.assign(changed, { selectorPolicyVersion: "future-policy" }); const policy = await app.apply(changed);
    editor.executeEdits("manual", [{ range: new monaco.Range(1, 1, 1, 1), text: "# new\n" }]);
    const beforeAttempt = editor.getModel()!.getValue();
    const source = await app.apply(plan);
    return { selection, content, range, policy, source, beforeAttempt, after: editor.getModel()!.getValue() };
  });
  expect(guards.selection).toMatchObject({ reason: "stale-plan" }); expect(guards.content).toMatchObject({ reason: "stale-plan" });
  expect(guards.range).toMatchObject({ reason: "invalid-range" }); expect(guards.policy).toMatchObject({ reason: "stale-plan" });
  expect(guards.source).toMatchObject({ reason: "source-mismatch" }); expect(guards.after).toBe(guards.beforeAttempt);
  await fixture(page, "a=5");
  const race = await page.evaluate(async () => {
    const url = "/vendor/analysis/application.js", api = await import(url) as typeof import("../../features/next-step/application-browser");
    const h = window.unit5Harness; h.app.dispose();
    let release!: () => void; const wait = new Promise<void>((resolve) => { release = resolve; });
    const app = api.createEditApplication(api.monacoEditAdapter(h.monaco, h.editor), () => h.context, { ...h.analysis, prepare: async (...args) => { await wait; return h.analysis.prepare(...args); } });
    const pending = app.apply(h.plan), duplicate = await app.apply(h.plan);
    h.editor.executeEdits("manual", [{ range: new h.monaco.Range(1, 1, 1, 1), text: "# learner\n" }]); const beforeAttempt = h.editor.getModel()!.getValue(); release();
    const result = await pending; app.dispose(); return { result, duplicate, beforeAttempt, source: h.editor.getModel()!.getValue() };
  });
  expect(race.result).toMatchObject({ reason: "stale-plan" }); expect(race.duplicate).toMatchObject({ reason: "already-applied" }); expect(race.source).toBe(race.beforeAttempt);
  await fixture(page, "x=5\ny=10\n");
  const double = await page.evaluate(async () => { const { app, plan, editor } = window.unit5Harness; return { results: await Promise.all([app.apply(plan), app.apply(plan)]), source: editor.getModel()!.getValue() }; });
  expect(double.results.map((result) => result.status)).toEqual(["applied", "rejected"]); expect(double.source).toBe("x=5\ny=10\nresult = x + y\n");
});

test("post-edit rejection rolls back source/cursor and redo cannot resurrect the failed edit", async ({ page }) => {
  const source = "# 🌏 keep  \n\nα=5\nβ=10  \n\n"; await fixture(page, source);
  const result = await page.evaluate(async () => {
    const url = "/vendor/analysis/application.js", api = await import(url) as typeof import("../../features/next-step/application-browser");
    const h = window.unit5Harness; h.app.dispose(); h.editor.setSelection(new h.monaco.Selection(4, 4, 3, 1));
    const before = h.editor.getSelection()!.toString(), source = h.editor.getModel()!.getValue();
    const app = api.createEditApplication(api.monacoEditAdapter(h.monaco, h.editor), () => h.context, { ...h.analysis, recognise: () => h.analysis.recognise(source, h.context) });
    const failed = await app.apply(h.plan), restored = h.editor.getModel()!.getValue(), cursor = h.editor.getSelection()!.toString();
    await h.editor.getModel()!.undo(); await h.editor.getModel()!.redo();
    const afterRedo = h.editor.getModel()!.getValue(), events = app.events(); app.dispose();
    return { failed, restored, before, cursor, afterRedo, events, editable: !h.editor.getOption(h.monaco.editor.EditorOption.readOnly) };
  });
  expect(result.failed).toMatchObject({ reason: "post-edit-validation-failed" }); expect(result.restored).toBe(source); expect(result.afterRedo).toBe(source);
  expect(result.cursor).toBe(result.before); expect(result.editable).toBe(true); expect(result.events.map((event) => event.kind)).toEqual(["code-revealed"]);
  await fixture(page, source);
  const mismatch = await page.evaluate(async () => {
    const h = window.unit5Harness, execute = h.editor.executeEdits.bind(h.editor);
    // Fault injection: actual API output differs from its requested operation.
    h.editor.executeEdits = (origin, edits, cursor) => execute(origin, edits.map((edit) => ({ ...edit, text: edit.text + " " })), cursor);
    try { return { result: await h.app.apply(h.plan), source: h.editor.getModel()!.getValue() }; }
    finally { h.editor.executeEdits = execute; }
  });
  expect(mismatch.result).toMatchObject({ reason: "editor-application-failed" }); expect(mismatch.source).toBe(source);
});

test("bounded post-edit analysis timeout rolls back and restores editor availability", async ({ page }) => {
  await fixture(page, "a=5");
  const result = await page.evaluate(async () => {
    const url = "/vendor/analysis/application.js", api = await import(url) as typeof import("../../features/next-step/application-browser");
    const h = window.unit5Harness; h.app.dispose();
    const app = api.createEditApplication(api.monacoEditAdapter(h.monaco, h.editor), () => h.context, { ...h.analysis, recognise: () => new Promise(() => {}) }, 100);
    const pending = app.apply(h.plan);
    await new Promise((resolve) => setTimeout(resolve, 30)); const locked = h.editor.getOption(h.monaco.editor.EditorOption.readOnly);
    const result = await pending, source = h.editor.getModel()!.getValue(), available = !h.editor.getOption(h.monaco.editor.EditorOption.readOnly); app.dispose();
    return { result, source, available, locked };
  });
  expect(result.locked).toBe(true); expect(result.result).toMatchObject({ reason: "post-edit-validation-failed" }); expect(result.source).toBe("a=5"); expect(result.available).toBe(true);
});

test("a newer actual worker Run invalidates the runtime-correlated application", async ({ page }) => {
  await fixture(page, "a=5");
  const result = await page.evaluate(async () => {
    const h = window.unit5Harness, source = h.editor.getModel()!.getValue();
    const runtime = await new Promise<import("../../lib/contracts/runtime").ExecutionResult>((resolve, reject) => {
      const worker = new Worker("/workers/python.worker.js", { type: "module" });
      const timer = setTimeout(() => { worker.terminate(); reject(new Error("Worker timeout")); }, 20000);
      worker.onmessage = ({ data }) => {
        if (data.type === "ready") worker.postMessage({ v: 1, type: "execute", requestId: "application-proof", runId: "newer-run", source, mode: "run", limits: { timeoutMs: 5000, outputBytes: 65536, sourceBytes: 51200, traceEvents: 10000, valueDepth: 2 } });
        else { clearTimeout(timer); worker.terminate(); if (data.type === "result") resolve(data.result); else reject(new Error("Runtime initialization failed")); }
      };
      worker.postMessage({ v: 1, type: "initialise", requestId: "application-proof" });
    });
    h.context.latestRuntime = { problemId: h.context.problem.id, contentVersion: h.context.problem.version, result: runtime };
    return { runtime: runtime.status, result: await h.app.apply(h.plan), source: h.editor.getModel()!.getValue() };
  });
  expect(result.runtime).toBe("finished"); expect(result.result).toMatchObject({ reason: "stale-plan" }); expect(result.source).toBe("a=5");
});
