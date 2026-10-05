import { beforeAll, afterAll, expect, it } from "vitest";
import { Parser, Language } from "web-tree-sitter";
import { resolve } from "node:path";
import { addTwoNumbers as problem } from "../../content/variables/add-two-numbers";
import { snapshotSyntax } from "../../lib/parser/syntax-snapshot";
import { recogniseProblem } from "../../lib/step-engine/recognise";
import { selectNextAction, isProposalCurrent } from "../../lib/step-engine/select-next-action";
import { planSafeEdit, candidateSource, isPlanCurrent } from "../../lib/step-engine/plan-safe-edit";
import { createEditApplication } from "../../features/next-step/edit-application";
import type { ApplicationAnalysis, ApplicationContext, EditEditorPort, EditorSnapshot } from "../../lib/contracts/edit-application";
import type { StructuralParser } from "../../lib/contracts/edit-plan";

let parser: Parser;
beforeAll(async () => { await Parser.init(); parser = new Parser(); parser.setLanguage(await Language.load(resolve("node_modules/tree-sitter-python/tree-sitter-python.wasm"))); });
afterAll(() => parser?.delete());
const parse: StructuralParser = async (source) => { const tree = parser.parse(source)!; try { return snapshotSyntax(source, tree.rootNode); } finally { tree.delete(); } };
const analysis: ApplicationAnalysis = {
  async prepare(source, context, selection) {
    const recognition = recogniseProblem(await parse(source), context.problem);
    return planSafeEdit({ source, ...context, selection, recognition, proposal: selectNextAction(source, context.problem, recognition, context.latestRuntime) }, parse);
  },
  async recognise(source, context) { return recogniseProblem(await parse(source), context.problem); },
};

/** Port fixture exercises transaction policy; real Monaco/undo is separately browser-tested. */
class FixtureEditor implements EditEditorPort {
  source: string; version = 1; cursor = 0; commits = 0; locked = false; unavailable = false;
  stack: string[] = []; observers = new Set<(state: EditorSnapshot, undo: boolean) => void>();
  constructor(source: string) { this.source = source; }
  read(): EditorSnapshot { return { source: this.source, version: this.version, modelId: "fixture-model", selection: { source: this.source, start: this.cursor, end: this.cursor } }; }
  write(source: string, undo = false) { this.source = source; this.version++; this.observers.forEach((fn) => fn(this.read(), undo)); }
  begin(before: EditorSnapshot, edit: Parameters<EditEditorPort["begin"]>[1]) {
    if (this.unavailable || before.version !== this.version) return null;
    this.stack.push(before.source); this.commits++; this.write(candidateSource(this.source, edit)); this.locked = true;
    const after = this.read();
    return { after, release: () => { this.locked = false; }, rollback: async () => { if (this.version !== after.version) return false; this.stack.pop(); this.write(before.source); return true; } };
  }
  async undo(expected: EditorSnapshot) { if (expected.version !== this.version || !this.stack.length) return false; this.write(this.stack.pop()!, true); return true; }
  observe(fn: (state: EditorSnapshot, undo: boolean) => void) { this.observers.add(fn); return { dispose: () => this.observers.delete(fn) }; }
}
function setup(source: string, override: Partial<ApplicationAnalysis> = {}, timeout?: number) {
  const editor = new FixtureEditor(source), context: ApplicationContext = { problem };
  const app = createEditApplication(editor, () => context, { ...analysis, ...override }, timeout);
  return { editor, context, app, plan: () => analysis.prepare(editor.source, context) };
}
for (const source of ["", "first_number = 5", "x=5\ny=10\n", "x=5\ny=10\nanswer=x+y\n", "a=5\nb=10\nprint(a+b)\n", '# 🌏 preserve  \n\nα=5 # one  \nβ=10\n\n', 'result="notes"\nx=5\ny=10\n']) {
  it(`fresh atomic application and exact undo: ${JSON.stringify(source)}`, async () => {
    const { app, editor, context, plan: prepare } = setup(source), plan = await prepare();
    if (!("edit" in plan)) throw new Error("Fixture must plan an edit");
    const result = await app.apply(plan);
    expect(result.status).toBe("applied"); expect(editor.source).toBe(candidateSource(source, plan.edit)); expect(editor.commits).toBe(1);
    expect(editor.locked).toBe(false);
    expect(isPlanCurrent(plan, { source: editor.source, ...context })).toBe(false);
    expect(isProposalCurrent(plan.proposal, editor.source, problem)).toBe(false);
    expect(await app.apply(plan)).toMatchObject({ reason: "already-applied" });
    const undone = await app.undo(); expect(undone).toMatchObject({ status: "undone", source }); expect(editor.source).toBe(source);
    if (undone.status === "undone") expect(undone.recognition.recognisedStepIds).not.toContain(plan.stepId);
    expect(app.events().map((event) => event.kind)).toEqual(["code-revealed", "edit-applied", "edit-undone"]);
    expect(app.events().filter((event) => event.codeRevealing)).toHaveLength(2);
  });
}
it("internal planning and unsuccessful display do not record assistance exposure", async () => {
  const { app, plan } = setup("x=5\ny=10");
  const candidate = await plan(); expect(app.events()).toEqual([]);
  app.request(); expect(app.events().map((event) => event.kind)).toEqual(["next-step-requested"]);
  expect(app.reveal(candidate, () => false)).toBeNull(); expect(app.events()).toHaveLength(1);
});
it("repair reveal, explicit acceptance and application are distinct", async () => {
  const { app, editor, plan } = setup("x=5\ny=10\nanswer=x+"); const candidate = await plan();
  expect(await app.apply(candidate)).toMatchObject({ reason: "acceptance-required" });
  let shown = ""; const id = app.reveal(candidate, (code) => { shown = code; return true; })!;
  expect(shown).toBe(" y"); expect(editor.source).toBe(candidate.source);
  expect(await app.apply(candidate, id)).toMatchObject({ reason: "acceptance-required" });
  expect(app.acceptRepair(id)).toBe(true); expect(app.acceptRepair(id)).toBe(true);
  expect(await app.apply(candidate, id)).toMatchObject({ status: "applied" });
  expect(app.events().map((event) => event.kind)).toEqual(["code-revealed", "repair-accepted", "code-revealed", "edit-applied"]);
});
it("source edits, even edit-and-revert, invalidate revealed repair acceptance", async () => {
  const { app, editor, plan } = setup("x=5\ny=10\nr=x+"); const candidate = await plan();
  const id = app.reveal(candidate, () => true)!; editor.write(candidate.source + " "); editor.write(candidate.source);
  expect(app.acceptRepair(id)).toBe(false); expect(await app.apply(candidate, id)).toMatchObject({ reason: "acceptance-required" });
  expect(editor.commits).toBe(0);
});
it("stale source, selection, content, policy and runtime reject without mutation", async () => {
  const { app, editor, context } = setup("a=5");
  const candidate = await analysis.prepare(editor.source, context, editor.read().selection);
  editor.cursor = 1; expect(await app.apply(candidate)).toMatchObject({ reason: "stale-plan" }); editor.cursor = 0;
  context.problem = { ...problem, version: 2 }; expect(await app.apply(candidate)).toMatchObject({ reason: "stale-plan" }); context.problem = problem;
  context.latestRuntime = { problemId: problem.id, contentVersion: 1, result: { source: editor.source, runId: "new", mode: "run", status: "finished", stdout: "", stderr: "", error: null, trace: [], traceTruncated: false } };
  expect(await app.apply(candidate)).toMatchObject({ reason: "stale-plan" }); context.latestRuntime = undefined;
  const changed = structuredClone(candidate); Object.assign(changed, { plannerPolicyVersion: "new-policy" });
  expect(await app.apply(changed)).toMatchObject({ reason: "stale-plan" });
  editor.write("a=5\nb=10"); expect(await app.apply(candidate)).toMatchObject({ reason: "source-mismatch" }); expect(editor.commits).toBe(0);
});
it("editing while validation is pending cancels application without rebasing", async () => {
  let release!: () => void; const barrier = new Promise<void>((resolve) => { release = resolve; });
  const { app, editor, plan } = setup("a=5", { prepare: async (...args) => { await barrier; return analysis.prepare(...args); } });
  const candidate = await plan(), pending = app.apply(candidate); editor.write("a=5\nb=10"); release();
  expect(await pending).toMatchObject({ reason: "stale-plan" }); expect(editor.source).toBe("a=5\nb=10"); expect(editor.commits).toBe(0);
});
it("a newer Run arriving during validation also cancels application", async () => {
  let release!: () => void; const barrier = new Promise<void>((resolve) => { release = resolve; });
  const { app, editor, context, plan } = setup("a=5", { prepare: async (...args) => { await barrier; return analysis.prepare(...args); } });
  const candidate = await plan(), pending = app.apply(candidate);
  context.latestRuntime = { problemId: problem.id, contentVersion: 1, result: { source: editor.source, runId: "new", mode: "run", status: "finished", stdout: "", stderr: "", error: null, trace: [], traceTruncated: false } }; release();
  expect(await pending).toMatchObject({ reason: "stale-plan" }); expect(editor.commits).toBe(0);
});
it("rapid double application changes source only once", async () => {
  const { app, editor, plan } = setup("a=5"); const candidate = await plan();
  const results = await Promise.all([app.apply(candidate), app.apply(candidate)]);
  expect(results.map((result) => result.status)).toEqual(["applied", "rejected"]); expect(editor.commits).toBe(1);
});
it("fresh re-planning after undo can apply again, while the old plan cannot", async () => {
  const { app, editor, plan } = setup("a=5"); const candidate = await plan(); await app.apply(candidate); await app.undo();
  expect(await app.apply(candidate)).toMatchObject({ reason: "already-applied" });
  expect(await app.apply(await plan())).toMatchObject({ status: "applied" }); expect(editor.commits).toBe(2);
});
it("invalid ranges and forged operations do not reach the editor", async () => {
  const { app, editor, plan } = setup("a=5"); const candidate = await plan(); if (!("edit" in candidate)) throw new Error("No edit");
  const invalid = structuredClone(candidate); invalid.edit.end = 999;
  expect(await app.apply(invalid)).toMatchObject({ reason: "invalid-range" });
  const forged = structuredClone(candidate); forged.edit.text += "print(15)\n";
  expect(await app.apply(forged)).toMatchObject({ reason: "stale-plan" }); expect(editor.commits).toBe(0);
});
it("unsupported/ambiguous help and complete-source results cannot apply", async () => {
  for (const source of ["a,b=5,10", "a=5\nb=", "a=5\nb=10\nr=a+b\nprint(r)"]) {
    const { app, editor, plan } = setup(source); expect(await app.apply(await plan())).toMatchObject({ reason: "not-applicable" }); expect(editor.commits).toBe(0);
  }
});
it("post-edit failure rolls back exactly and preserves code-exposure history", async () => {
  const source = "# keep  \n\nα=5\nβ=10 # keep too  \n";
  const { app, editor, plan } = setup(source, { recognise: async () => analysis.recognise(source, { problem }) });
  expect(await app.apply(await plan())).toMatchObject({ reason: "post-edit-validation-failed" });
  expect(editor.source).toBe(source); expect(editor.locked).toBe(false);
  expect(app.events().map((event) => event.kind)).toEqual(["code-revealed"]);
});
it("post-edit analysis exception rolls back without exposing raw exceptions", async () => {
  const { app, editor, plan } = setup("a=5", { recognise: async () => { throw new Error("private detail"); } });
  const result = await app.apply(await plan()); expect(result).toMatchObject({ reason: "post-edit-validation-failed" });
  expect(JSON.stringify(result)).not.toContain("private detail"); expect(editor.source).toBe("a=5"); expect(editor.locked).toBe(false);
});
it("verification timeout rolls back and unlocks the editor", async () => {
  const { app, editor, plan } = setup("a=5", { recognise: () => new Promise(() => {}) }, 10);
  expect(await app.apply(await plan())).toMatchObject({ reason: "post-edit-validation-failed" }); expect(editor.source).toBe("a=5"); expect(editor.locked).toBe(false);
});
it("editor rejection never modifies source or records code exposure", async () => {
  const { app, editor, plan } = setup("a=5"); editor.unavailable = true;
  expect(await app.apply(await plan())).toMatchObject({ reason: "editor-application-failed" }); expect(editor.source).toBe("a=5"); expect(app.events()).toEqual([]);
});
it("an intervening manual edit prevents undoing the wrong history entry", async () => {
  const { app, editor, plan } = setup("a=5"); await app.apply(await plan()); editor.write(editor.source + "# manual\n");
  const before = editor.source; expect(await app.undo()).toMatchObject({ reason: "stale-plan" }); expect(editor.source).toBe(before);
});
for (const mode of ["lost-prerequisite", "extra-action", "no-advancement", "uncertain"] as const) {
  it(`post-edit semantic ${mode} forces exact rollback`, async () => {
    const original = "a=5\nb=10\n";
    const { app, editor, plan } = setup(original, { recognise: async (source, context) => {
      const result = await analysis.recognise(source, context);
      if (mode === "lost-prerequisite") result.steps[0].status = "absent";
      if (mode === "extra-action") { result.steps[3].status = "completed"; result.steps[3].confidence = "high"; }
      if (mode === "no-advancement") result.steps[2].status = "absent";
      if (mode === "uncertain") result.steps[2].status = "uncertain";
      return result;
    } });
    expect(await app.apply(await plan())).toMatchObject({ reason: "post-edit-validation-failed" }); expect(editor.source).toBe(original); expect(editor.locked).toBe(false);
  });
}
