import { beforeAll, afterAll, expect, it } from "vitest";
import { Parser, Language } from "web-tree-sitter";
import { resolve } from "node:path";
import { addTwoNumbers as problem } from "../../content/variables/add-two-numbers";
import { snapshotSyntax } from "../../lib/parser/syntax-snapshot";
import { recogniseProblem } from "../../lib/step-engine/recognise";
import { selectNextAction } from "../../lib/step-engine/select-next-action";
import { planSafeEdit, candidateSource } from "../../lib/step-engine/plan-safe-edit";
import { createLearnerFlow } from "../../features/next-step/learner-flow";
import type { ApplicationAnalysis, EditorSnapshot, EditEditorPort } from "../../lib/contracts/edit-application";
import type { FlowContext, HistorySnapshot, LearnerEditorPort } from "../../lib/contracts/next-step-flow";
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

/** Real grammar + a history-aware port fixture; native Monaco history is browser-tested. */
class HistoryEditor implements LearnerEditorPort {
  source: string; version = 1; undoVersion = 1; nextHistory = 1; cursor = 0; commits = 0;
  stack: HistorySnapshot[] = []; redoStack: HistorySnapshot[] = [];
  observers = new Set<(state: EditorSnapshot, undo: boolean) => void>();
  historyObservers = new Set<Parameters<LearnerEditorPort["observeHistory"]>[0]>();
  constructor(source: string) { this.source = source; }
  read(): HistorySnapshot { return { source: this.source, version: this.version, undoVersion: this.undoVersion, modelId: "model", selection: { source: this.source, start: this.cursor, end: this.cursor } }; }
  write(source: string, saved?: HistorySnapshot, undo = false, redo = false) {
    const before = this.read(); this.source = source; this.version++; this.undoVersion = saved?.undoVersion ?? ++this.nextHistory;
    this.observers.forEach((fn) => fn(this.read(), undo)); this.historyObservers.forEach((fn) => fn(before, this.read(), undo, redo));
  }
  manual(source: string) { this.stack.push(this.read()); this.redoStack = []; this.write(source); }
  begin(before: EditorSnapshot, edit: Parameters<EditEditorPort["begin"]>[1]) {
    if (before.version !== this.version) return null;
    this.stack.push(this.read()); this.redoStack = []; this.commits++; this.write(candidateSource(this.source, edit));
    const after = this.read();
    return { after, release: () => {}, rollback: async () => { if (this.version !== after.version) return false; const saved = this.stack.pop()!; this.write(saved.source, saved); return true; } };
  }
  async undo(expected: EditorSnapshot) {
    if ((expected as HistorySnapshot).undoVersion !== this.undoVersion || expected.source !== this.source || !this.stack.length) return false;
    this.nativeUndo(); return true;
  }
  nativeUndo() { const saved = this.stack.pop(); if (!saved) return; this.redoStack.push(this.read()); this.write(saved.source, saved, true); }
  nativeRedo() { const saved = this.redoStack.pop(); if (!saved) return; this.stack.push(this.read()); this.write(saved.source, saved, false, true); }
  observe(fn: (state: EditorSnapshot, undo: boolean) => void) { this.observers.add(fn); return { dispose: () => this.observers.delete(fn) }; }
  observeHistory(fn: Parameters<LearnerEditorPort["observeHistory"]>[0]) { this.historyObservers.add(fn); return { dispose: () => this.historyObservers.delete(fn) }; }
}
function setup(source: string, override: Partial<ApplicationAnalysis> = {}) {
  const editor = new HistoryEditor(source), context: FlowContext = { problem, runtimeEpoch: 0 }, hints: Array<string | null> = [];
  const flow = createLearnerFlow(editor, () => context, { ...analysis, ...override }, "attempt", () => {}, (id) => hints.push(id), () => "2026-10-06T00:00:00Z");
  return { editor, context, flow, hints };
}
const steps = ["add_step_first", "add_step_second", "add_step_sum", "add_step_output"];
it("four fresh requests each advance exactly one step, then structural no-edit", async () => {
  const { flow, editor } = setup("");
  for (let i = 0; i < 4; i++) {
    await flow.request(); expect(editor.commits).toBe(i + 1);
    expect((await analysis.recognise(editor.source, { problem })).recognisedStepIds).toEqual(steps.slice(0, i + 1));
    expect(flow.snapshot().why?.stepId).toBe(steps[i]); expect(flow.snapshot().highlight?.source).toBe(editor.source);
  }
  await flow.request(); expect(editor.commits).toBe(4); expect(flow.snapshot().message).toMatch(/No further structural/);
  expect(flow.counts()).toEqual({ applied: 4, revealed: 4 });
  expect(flow.events().filter((e) => e.kind === "next_step_requested")).toHaveLength(5);
  expect(flow.events().filter((e) => e.kind === "proposal_resolved").map((e) => e.resolution)).toEqual(["semantic", "semantic", "semantic", "semantic", "none"]);
});
for (const source of ["x=5\ny=10", "a=5\nb=10\nprint(a+b)\n", "# 🌏 keep\n\nα=5 # first\nβ=10\n", 'result="notes"\nx=5\ny=10\n']) {
  it(`one stored action preserves learner source: ${JSON.stringify(source)}`, async () => {
    const { flow, editor } = setup(source), plan = await analysis.prepare(source, { problem }, editor.read().selection);
    if (!("edit" in plan)) throw new Error("Expected insertion");
    await flow.request(); expect(editor.source).toBe(candidateSource(source, plan.edit)); expect(editor.commits).toBe(1);
    expect(editor.source.slice(0, plan.edit.start)).toBe(source.slice(0, plan.edit.start));
    expect(editor.source.slice(plan.edit.start + plan.edit.text.length)).toBe(source.slice(plan.edit.end));
    expect(flow.snapshot().why?.stepId).toBe("add_step_sum");
  });
}
it("each request uses source after manual edits rather than a cached chain", async () => {
  const { flow, editor } = setup(""); await flow.request(); editor.manual("x=5\ny=10\nanswer=x+y\n");
  await flow.request(); expect(editor.source).toContain("print(answer)"); expect(flow.snapshot().why?.stepId).toBe("add_step_output");
});
it("Hint fallback opens authored help, reveals no code and never changes source", async () => {
  const source = "a,b=5,10\n"; const { flow, editor, hints } = setup(source);
  await flow.request(); expect(editor.source).toBe(source); expect(editor.commits).toBe(0); expect(hints).toEqual(["add_hint_logic"]);
  expect(flow.counts()).toEqual({ applied: 0, revealed: 0 }); expect(flow.events().some((e) => e.kind === "code_revealed")).toBe(false);
});
it("complete source is no-edit without claiming functional/attempt completion", async () => {
  const source = "a=5\nb=10\nr=a+b\nprint(r)"; const { flow, editor } = setup(source);
  await flow.request(); expect(editor.source).toBe(source); expect(editor.commits).toBe(0); expect(flow.snapshot().message).toContain("assessment"); expect(flow.counts().revealed).toBe(0);
});
it("repair is not assistance exposure until actually presented; cancel preserves source", async () => {
  const source = "x=5\ny=10\nanswer=x+"; const { flow, editor } = setup(source);
  await flow.request(); expect(editor.source).toBe(source); expect(flow.counts()).toEqual({ applied: 0, revealed: 0 });
  flow.presentRepair(flow.snapshot().repair!.requestId); flow.presentRepair(flow.snapshot().repair!.requestId);
  expect(flow.counts().revealed).toBe(1); flow.cancel(); expect(editor.source).toBe(source);
  expect(flow.events().map((e) => e.kind)).toEqual(["next_step_requested", "proposal_resolved", "code_revealed", "repair_cancelled"]);
});
it("repair requires actual reveal and explicit acceptance", async () => {
  const { flow, editor } = setup("x=5\ny=10\nanswer=x+");
  await flow.request(); await flow.accept(); expect(editor.commits).toBe(0);
  await flow.request(); flow.presentRepair(flow.snapshot().repair!.requestId); await flow.accept();
  expect(editor.source).toBe("x=5\ny=10\nanswer=x+ y"); expect(editor.commits).toBe(1);
  expect(flow.events().filter((e) => e.kind === "repair_accepted")).toHaveLength(1); expect(flow.counts()).toEqual({ applied: 1, revealed: 1 });
});
it("source edits after repair reveal invalidate acceptance and retain exposure", async () => {
  const { flow, editor } = setup("x=5\ny=10\nr=x+"); await flow.request(); flow.presentRepair(flow.snapshot().repair!.requestId);
  editor.manual(editor.source + " # manual"); expect(flow.snapshot().repair?.stale).toBe(true); await flow.accept();
  expect(editor.commits).toBe(0); expect(flow.counts().revealed).toBe(1); expect(flow.events().at(-1)?.kind).toBe("application_rejected");
});
it("runtime changes after repair reveal invalidate acceptance", async () => {
  const { flow, editor, context } = setup("x=5\ny=10\nr=x+"); await flow.request(); flow.presentRepair(flow.snapshot().repair!.requestId);
  context.runtimeEpoch++; await flow.accept(); expect(editor.commits).toBe(0); expect(flow.events().at(-1)?.reason).toBe("stale-repair");
});
for (const change of ["source", "selection", "runtime", "content"] as const) {
  it(`pending request rejects fresh-context race: ${change}`, async () => {
    let release!: () => void; const barrier = new Promise<void>((r) => { release = r; });
    const { flow, editor, context } = setup("a=5", { prepare: async (...args) => { await barrier; return analysis.prepare(...args); } });
    const pending = flow.request();
    if (change === "source") editor.manual("x=5\ny=10");
    if (change === "selection") editor.cursor = 1;
    if (change === "runtime") context.runtimeEpoch++;
    if (change === "content") context.problem = { ...problem, version: 2 };
    release(); await pending; expect(editor.commits).toBe(0); expect(flow.events().at(-1)?.kind).toBe("application_rejected"); expect(flow.counts().revealed).toBe(0);
  });
}
it("rapid double request performs at most one action", async () => {
  const { flow, editor } = setup(""); await Promise.all([flow.request(), flow.request()]);
  expect(editor.commits).toBe(1); expect(flow.events().filter((e) => e.kind === "next_step_requested")).toHaveLength(1);
});
it("successive UI undo restores every prior snapshot and retains help history", async () => {
  const { flow, editor } = setup(""); const snapshots = [""];
  for (let i = 0; i < 4; i++) { await flow.request(); snapshots.push(editor.source); }
  for (let i = 3; i >= 0; i--) { expect(flow.snapshot().canUndo).toBe(true); await flow.undo(); expect(editor.source).toBe(snapshots[i]); }
  expect(flow.snapshot().canUndo).toBe(false); expect(flow.counts()).toEqual({ applied: 4, revealed: 4 });
  expect(flow.events().filter((e) => e.kind === "next_step_undone")).toHaveLength(4);
  await flow.request(); expect(editor.source).toBe(snapshots[1]); expect(flow.counts()).toEqual({ applied: 5, revealed: 5 });
});
it("native undo/redo retains counts and matches only known history transitions", async () => {
  const { flow, editor } = setup("x=5\ny=10"); await flow.request(); const after = editor.source;
  editor.nativeUndo(); expect(flow.snapshot().highlight).toBeNull(); editor.nativeRedo(); expect(editor.source).toBe(after);
  expect(flow.events().slice(-2).map((e) => e.kind)).toEqual(["next_step_undone", "next_step_redone"]); expect(flow.counts()).toEqual({ applied: 1, revealed: 1 });
  await flow.undo(); expect(editor.source).toBe("x=5\ny=10"); expect(flow.counts()).toEqual({ applied: 1, revealed: 1 });
});
it("runtime epoch change during guarded revalidation prevents mutation", async () => {
  let release!: () => void, calls = 0; const barrier = new Promise<void>((r) => { release = r; });
  const { flow, editor, context } = setup("a=5", { prepare: async (...args) => { if (++calls === 2) await barrier; return analysis.prepare(...args); } });
  const work = flow.request();
  while (calls < 2) await new Promise((r) => setTimeout(r, 0));
  context.runtimeEpoch++; release(); await work; expect(editor.commits).toBe(0); expect(flow.counts().revealed).toBe(0);
});
it("manual edit does not masquerade as undo and blocks targeted undo", async () => {
  const { flow, editor } = setup("x=5\ny=10"); await flow.request(); editor.manual(editor.source + "\n# manual");
  expect(flow.snapshot().canUndo).toBe(false); await flow.undo(); expect(editor.source).toContain("# manual"); expect(flow.events().some((e) => e.kind === "next_step_undone")).toBe(false);
});
it("analysis failure leaves source intact and opens authored reasoning help", async () => {
  const { flow, editor, hints } = setup("a=5", { prepare: async () => { throw new Error("Wasm unavailable"); } });
  await flow.request(); expect(editor.source).toBe("a=5"); expect(hints).toEqual(["add_hint_logic"]); expect(flow.counts().revealed).toBe(0); expect(flow.snapshot().busy).toBe(false);
});
it("post-edit failure rolls back but keeps code exposure separate from successful application", async () => {
  const { flow, editor } = setup("a=5", { recognise: async () => { throw new Error("Reanalysis failed"); } });
  await flow.request(); expect(editor.source).toBe("a=5"); expect(flow.counts()).toEqual({ applied: 0, revealed: 1 }); expect(flow.events().at(-1)?.kind).toBe("application_rejected");
});
it("event history copies cannot erase or mutate assistance evidence", async () => {
  const { flow } = setup(""); await flow.request(); const history = flow.events(); history[0].codeRevealing = true; history.pop();
  expect(flow.events()[0].codeRevealing).toBe(false); expect(flow.events()).toHaveLength(4);
  const reveal = flow.events().find((e) => e.kind === "code_revealed")!;
  expect(reveal.sourceSnapshot).toBe(""); expect(reveal.edit).toEqual({ start: 0, end: 0, text: "first_number = 5\n" });
  const applied = flow.events().find((e) => e.kind === "next_step_applied")!;
  expect(applied.sourceSnapshot).toBe(""); expect(applied.resultSnapshot).toBe("first_number = 5\n");
});
it("completed and cancelled request controllers release model subscriptions", async () => {
  const { flow, editor } = setup(""); await flow.request(); expect(editor.observers.size).toBe(0);
  editor.manual("x=5\ny=10\nr=x+"); await flow.request(); expect(editor.observers.size).toBe(1);
  flow.cancel(); expect(editor.observers.size).toBe(0); flow.dispose(); expect(editor.historyObservers.size).toBe(0);
});
