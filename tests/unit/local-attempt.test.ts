import { afterEach, expect, it, vi } from "vitest";
import { addTwoNumbers as problem } from "../../content/variables/add-two-numbers";
import type { ProblemDefinition } from "../../content/schema/problem";
import { recordHintReveal } from "../../features/hints/evidence";
import { LocalAttemptSession } from "../../features/persistence/local-attempt-session";
import { validateLocalAttempt, LOCAL_LIMITS } from "../../lib/persistence/local-attempt-schema";
import { freshLocalAttempt } from "../../lib/persistence/local-lifecycle-policy";
import type { LocalAttemptRecord, LocalAttemptStore, LocalSaveStatus } from "../../lib/contracts/local-attempt";
import type { NextStepEvent } from "../../lib/contracts/next-step-flow";
import { classifyAttempt } from "../../lib/evidence/classify-attempt";
import { ASSESSMENT_POLICY } from "../../lib/contracts/assessment";
import { openAttemptStore } from "../../lib/persistence/indexeddb-attempt-store";
import { Parser, Language } from "web-tree-sitter";
import { resolve } from "node:path";
import { snapshotSyntax } from "../../lib/parser/syntax-snapshot";
import { recogniseProblem } from "../../lib/step-engine/recognise";
import { selectNextAction } from "../../lib/step-engine/select-next-action";
import { planSafeEdit, candidateSource } from "../../lib/step-engine/plan-safe-edit";
import { createLearnerFlow } from "../../features/next-step/learner-flow";
import type { HistorySnapshot, LearnerEditorPort } from "../../lib/contracts/next-step-flow";

const now = "2026-10-06T00:00:00.000Z";
const code = "# café 🌱  \r\na=5\r\nb=10\r\n\r\nanswer=a+b  \r\nprint(answer)\r\n";
function record(): LocalAttemptRecord {
  return { schemaVersion: 1, classificationPolicyVersion: "attempt-assistance-v1", attemptId: "attempt", problemId: problem.id, contentVersion: 1,
    startedAt: now, updatedAt: now, revision: 1, sourceRevision: 0, source: code, hints: [], nextSteps: [] };
}
it("new scaffold level is pinned per attempt while historical guided records remain compatible",()=>{
  const transfer=freshLocalAttempt(problem,"new-attempt",now,[],"transfer");
  expect(validateLocalAttempt(transfer,problem)).toMatchObject({kind:"compatible",record:{scaffoldLevelStart:"transfer",scaffoldPolicyVersion:"evidence-scaffold-v1"}});
  expect(validateLocalAttempt(record(),problem).kind).toBe("compatible");
  expect(validateLocalAttempt({...transfer,scaffoldPolicyVersion:undefined},problem).kind).toBe("invalid");
});
function step(kind: NextStepEvent["kind"], sequence: number, requestId = "request-A"): NextStepEvent {
  return { schemaVersion: 1, attemptId: "attempt", problemId: problem.id, contentVersion: 1, sequence, requestId, occurredAt: now, kind,
    stepId: "add_step_sum", codeRevealing: ["code_revealed", "next_step_applied", "next_step_redone"].includes(kind) };
}
const history = () => [step("next_step_requested", 1), step("code_revealed", 2), step("next_step_applied", 3)];
class MemoryStore implements LocalAttemptStore {
  value: unknown = null; saves: LocalAttemptRecord[] = []; closed = false; fail = false;
  async read() { return structuredClone(this.value); }
  async save(value: LocalAttemptRecord, expected: number | null): Promise<"saved" | "conflict"> {
    if (this.fail) throw new Error("Quota exceeded");
    const old = this.value as LocalAttemptRecord | null;
    if (expected === null ? old !== null : old?.revision !== expected || old?.attemptId !== value.attemptId) return "conflict";
    this.value = structuredClone(value); this.saves.push(structuredClone(value)); return "saved";
  }
  close() { this.closed = true; }
}
function setup(store = new MemoryStore(), authored: ProblemDefinition = problem) {
  const statuses: LocalSaveStatus[] = [];
  const session = new LocalAttemptSession(authored, (s) => statuses.push(s), async () => store, () => now, () => "attempt");
  return { session, store, statuses };
}
function freshlyClassify(restored: LocalAttemptRecord) {
  const snapshot = { workspaceId: "fresh-workspace", sourceRevision: 0, source: restored.source, problemId: problem.id, contentVersion: 1, assessmentPolicyVersion: ASSESSMENT_POLICY };
  const context = { ...restored, snapshot, latestRunId: "fresh-run" };
  const assessment = { functional: { snapshot, status: "pass" as const, testId: "add_test_stdout", comparison: "exact" as const, expectedStdout: "15\n", observedStdout: "15\n", observedStderr: "", runId: "fresh-run", evidenceSnapshot: snapshot, error: null, reason: "Fresh run" },
    concept: { snapshot, status: "pass" as const, requiredObjectiveIds: [], satisfiedObjectiveIds: [], missingObjectiveIds: [], uncertainObjectiveIds: [], evidenceIds: [], recognitionPolicyVersion: "addition-structural-v1", reason: "Fresh recognition" } };
  return classifyAttempt(context, { ...context, assessment }, restored.hints, restored.nextSteps);
}
afterEach(() => vi.useRealTimers());

it("restores exact Unicode, CRLF, indentation, comments, blank lines and trailing spaces deterministically", () => {
  const value = record(); value.source += "    # indented  \r\n";
  const first = validateLocalAttempt(value, problem);
  expect(first).toEqual({ kind: "compatible", record: value }); expect(validateLocalAttempt(value, problem)).toEqual(first);
  expect(value.source).toBe(code + "    # indented  \r\n");
});
it.each(["schemaVersion", "contentVersion", "problemId", "classificationPolicyVersion"])("rejects incompatible %s without an implicit migration", (field) => {
  const value = { ...record(), [field]: field.endsWith("Version") ? 2 : "foreign" };
  expect(validateLocalAttempt(value, problem).kind).toBe("incompatible");
});
it.each([null, {}, { source: code }, { ...record(), revision: 0 }, { ...record(), updatedAt: "yesterday" }, { ...record(), source: 12 }])("rejects malformed record %j", (value) => {
  expect(validateLocalAttempt(value, problem).kind).toBe("invalid");
});
it.each(["functional", "recognition", "proposal", "plan", "repair", "undo", "worker", "busy"])("does not restore serialized %s authority", (field) => {
  expect(validateLocalAttempt({ ...record(), [field]: { status: "pass" } }, problem).kind).toBe("invalid");
});
it("rejects reversed timestamps and oversized UTF-8 source without truncation", () => {
  expect(validateLocalAttempt({ ...record(), updatedAt: "2026-10-05T00:00:00Z" }, problem).kind).toBe("invalid");
  expect(validateLocalAttempt({ ...record(), source: "🌱".repeat(LOCAL_LIMITS.sourceBytes) }, problem).kind).toBe("invalid");
});
it("rejects a bounded-record overflow even when individual snapshots fit", () => {
  const events = Array.from({ length: 100 }, (_, i) => ({ ...step("next_step_requested", i + 1, `request-${i}`), sourceSnapshot: "x".repeat(50 * 1024) }));
  expect(validateLocalAttempt({ ...record(), nextSteps: events }, problem).kind).toBe("invalid");
});
it("validates Hint identity, strength, disclosure and authored references", () => {
  const hint = recordHintReveal(problem, problem.hints[0], "attempt", "hint", now);
  expect(validateLocalAttempt({ ...record(), hints: [hint] }, problem).kind).toBe("compatible");
  for (const patch of [{ attemptId: "foreign" }, { problemId: "foreign" }, { contentVersion: 2 }, { hintId: "missing" }, { strength: 5 }, { codeRevealing: true }]) {
    expect(validateLocalAttempt({ ...record(), hints: [{ ...hint, ...patch }] }, problem).kind).toBe("invalid");
  }
  expect(validateLocalAttempt({ ...record(), hints: [hint, hint] }, problem).kind).toBe("invalid");
});
it("supports explicitly authored revealing Hint metadata without weakening it on restore", async () => {
  const authored = { ...problem, hints: [{ ...problem.hints[0], codeRevealing: true, band: "code-revealing" as const }, ...problem.hints.slice(1)] };
  const store = new MemoryStore(); store.value = { ...record(), hints: [recordHintReveal(authored, authored.hints[0], "attempt", "revealing-hint", now)] };
  const { session } = setup(store, authored); const restored = await session.start();
  expect(restored.hints[0].codeRevealing).toBe(true); expect(restored.hints[0].band).toBe("code-revealing"); await session.dispose();
});
it("requires ordered, unique request/event identities and rejects foreign event correlation", () => {
  const good = { ...record(), nextSteps: history() };
  expect(validateLocalAttempt(good, problem).kind).toBe("compatible");
  for (const events of [[step("code_revealed", 1)], [step("next_step_requested", 1), step("next_step_requested", 2)], [history()[0], { ...history()[1], sequence: 1 }],
    [history()[0], { ...history()[1], attemptId: "foreign" }], [history()[0], { ...history()[1], codeRevealing: false }]]) {
    expect(validateLocalAttempt({ ...record(), nextSteps: events }, problem).kind).toBe("invalid");
  }
});
it("historical repair edits are data only and must have coherent bounded offsets", () => {
  const events = history(); events[1] = { ...events[1], sourceSnapshot: "a=", edit: { start: 2, end: 2, text: "5" } };
  expect(validateLocalAttempt({ ...record(), nextSteps: events }, problem).kind).toBe("compatible");
  events[1].edit!.end = 8; expect(validateLocalAttempt({ ...record(), nextSteps: events }, problem).kind).toBe("invalid");
});
it("creates one current record, then reloads the same attempt identity and exact source", async () => {
  const first = setup(); const initial = await first.session.start(); first.session.sourceChanged(code); await first.session.flush(); await first.session.dispose();
  const second = setup(first.store); const restored = await second.session.start();
  expect(restored.attemptId).toBe(initial.attemptId); expect(restored.source).toBe(code); expect(restored.startedAt).toBe(initial.startedAt);
  expect(restored.revision).toBe(2); expect(second.store.saves).toHaveLength(2); await second.session.dispose();
});
it("debounces many manual edits into a replace snapshot, not a key-by-key history", async () => {
  vi.useFakeTimers(); const { session, store } = setup(); await session.start();
  for (const text of ["a", "a=", "a=5", code]) session.sourceChanged(text);
  expect(store.saves).toHaveLength(1); await vi.advanceTimersByTimeAsync(350);
  expect(store.saves).toHaveLength(2); expect((store.value as LocalAttemptRecord).source).toBe(code);
  expect(Object.keys(store.value as object)).not.toContain("sourceHistory"); await session.dispose();
});
it("explicit flush saves pending edits immediately and duplicate updates do not write", async () => {
  const { session, store } = setup(); await session.start(); session.sourceChanged(code); await session.flush();
  session.sourceChanged(code); session.stepsReceived([]); session.hintsReceived([]); await session.flush();
  expect(store.saves).toHaveLength(2); await session.dispose();
});
it("retains disclosure through Undo, redo, cancelled repair and post-reveal rejection across reload", async () => {
  const { session, store } = setup(); await session.start();
  const events = [...history(), step("next_step_undone", 4), step("next_step_redone", 5), step("repair_cancelled", 6), step("application_rejected", 7)];
  session.stepsReceived(events); session.stepsReceived(events); session.stepsReceived([]); await session.flush();
  expect((store.value as LocalAttemptRecord).nextSteps).toEqual(events); await session.dispose();
  const restored = await setup(store).session.start(); expect(restored.nextSteps).toEqual(events);
});
it("preserves non-revealing Hints and full strength/category metadata across reload", async () => {
  const { session, store } = setup(); await session.start();
  const hints = problem.hints.map((hint, i) => recordHintReveal(problem, hint, "attempt", `hint-${i}`, now));
  session.hintsReceived(hints); session.hintsReceived([]); await session.flush(); await session.dispose();
  const second = setup(store); const restored = await second.session.start(); expect(restored.hints).toEqual(hints); await second.session.dispose();
});
it("clearing source does not start another attempt or erase help", async () => {
  const { session } = setup(); await session.start(); session.stepsReceived(history()); session.sourceChanged(code); session.sourceChanged("");
  await session.flush(); expect(session.snapshot().attemptId).toBe("attempt"); expect(session.snapshot().nextSteps).toEqual(history()); await session.dispose();
});
it.each(["invalid", "incompatible"] as const)("keeps %s stored data untouched and starts in memory", async (kind) => {
  const store = new MemoryStore(); const saved = kind === "invalid" ? { ...record(), revision: 0 } : { ...record(), contentVersion: 2 };
  store.value = saved; const { session, statuses } = setup(store); const restored = await session.start();
  expect(restored.source).toBe(problem.execution.starterSource); expect(statuses.at(-1)?.state).toBe(kind);
  session.sourceChanged(code); await session.flush(); expect(store.value).toEqual(saved); expect(store.saves).toHaveLength(0); await session.dispose();
});
it("unavailable IndexedDB allows in-memory source/evidence changes with honest warning", async () => {
  const statuses: LocalSaveStatus[] = [];
  const session = new LocalAttemptSession(problem, (s) => statuses.push(s), async () => { throw new Error("Unavailable"); }, () => now, () => "attempt");
  await session.start(); session.sourceChanged(code); session.stepsReceived(history()); await session.flush();
  expect(session.snapshot().source).toBe(code); expect(session.snapshot().nextSteps).toEqual(history()); expect(statuses.at(-1)?.state).toBe("unavailable"); await session.dispose();
});
it("native adapter rejects an absent factory rather than hanging", async () => {
  await expect(openAttemptStore(null as unknown as IDBFactory)).rejects.toThrow("unavailable");
});
it("bounded IndexedDB open failure rejects and closes a late successful connection", async () => {
  vi.useFakeTimers(); const close = vi.fn();
  const request = { result: { close } } as unknown as IDBOpenDBRequest;
  const factory = { open: () => request } as unknown as IDBFactory;
  const failed = expect(openAttemptStore(factory)).rejects.toThrow("timed out");
  await vi.advanceTimersByTimeAsync(5000); await failed;
  request.onsuccess!(new Event("success")); expect(close).toHaveBeenCalledOnce();
});
it("quota/write failure retains in-memory changes and the last committed record", async () => {
  const { session, store, statuses } = setup(); await session.start(); store.fail = true;
  session.sourceChanged(code); await session.flush(); expect(session.snapshot().source).toBe(code);
  expect((store.value as LocalAttemptRecord).source).toBe(""); expect(statuses.at(-1)?.state).toBe("unavailable"); await session.dispose();
});
it("two stale tab revisions cannot silently overwrite one another", async () => {
  const store = new MemoryStore(); store.value = record(); const a = setup(store), b = setup(store);
  await a.session.start(); await b.session.start(); a.session.sourceChanged("first tab"); await a.session.flush();
  b.session.sourceChanged("second tab"); await b.session.flush();
  expect(b.statuses.at(-1)?.state).toBe("conflict"); expect((store.value as LocalAttemptRecord).source).toBe("first tab"); expect(b.session.snapshot().source).toBe("second tab"); await a.session.dispose(); await b.session.dispose();
});
it("incoming caller mutation and truncated histories cannot remove saved exposure", async () => {
  const { session } = setup(); await session.start(); const events = history(); session.stepsReceived(events); events[1].codeRevealing = false;
  session.stepsReceived([]); expect(session.snapshot().nextSteps[1].codeRevealing).toBe(true); await session.dispose();
});
it("duplicate event identity with contradictory metadata pauses saving", async () => {
  const { session, statuses } = setup(); await session.start(); session.stepsReceived(history());
  session.stepsReceived([{ ...history()[1], codeRevealing: false }]); expect(statuses.at(-1)?.state).toBe("conflict"); await session.dispose();
});
it("serializes an in-flight save and preserves newer source plus assistance instead of overwriting them", async () => {
  const store = new MemoryStore(), original = store.save.bind(store);
  let release!: () => void; const gate = new Promise<void>((resolve) => { release = resolve; });
  store.save = async (value, expected) => { if (value.revision === 2) await gate; return original(value, expected); };
  const { session } = setup(store); await session.start(); session.sourceChanged("first snapshot");
  const writing = session.flush(); session.sourceChanged(code); session.stepsReceived(history()); release(); await writing;
  expect((store.value as LocalAttemptRecord).source).toBe(code); expect((store.value as LocalAttemptRecord).nextSteps).toEqual(history());
  expect(store.saves.map((value) => value.revision)).toEqual([1, 2, 3]); await session.dispose();
});
it("simultaneous first-tab saves have one winner and one explicit conflict", async () => {
  const store = new MemoryStore(), a = setup(store), b = setup(store);
  await Promise.all([a.session.start(), b.session.start()]);
  expect(store.saves).toHaveLength(1); expect([a.statuses.at(-1)?.state, b.statuses.at(-1)?.state].sort()).toEqual(["conflict", "saved"]);
  await a.session.dispose(); await b.session.dispose();
});
it("disposal flushes a pending snapshot, closes the adapter and stops later updates", async () => {
  const { session, store, statuses } = setup(); await session.start(); session.sourceChanged(code); await session.dispose();
  expect((store.value as LocalAttemptRecord).source).toBe(code); expect(store.closed).toBe(true);
  const count = statuses.length; session.sourceChanged("late"); session.stepsReceived(history()); expect(statuses).toHaveLength(count);
  expect(session.snapshot().source).toBe(code);
});
it("does not mutate the saved record or leak a mutable snapshot to consumers", async () => {
  const store = new MemoryStore(), saved = record(); store.value = saved;
  const { session } = setup(store); const restored = await session.start(); restored.source = "outside mutation";
  expect(saved.source).toBe(code); expect(session.snapshot().source).toBe(code); expect(store.value).toEqual(saved); await session.dispose();
});
it("over-limit event history is rejected rather than silently losing earlier exposure", () => {
  const events = Array.from({ length: LOCAL_LIMITS.events + 1 }, (_, i) => step("next_step_requested", i + 1, `request-${i}`));
  expect(validateLocalAttempt({ ...record(), nextSteps: events }, problem).kind).toBe("invalid");
});
it("a current fresh assessment uses restored disclosure while missing runtime stays Incomplete", async () => {
  const saved = { ...record(), nextSteps: history() }, store = new MemoryStore(); store.value = saved;
  const { session } = setup(store); const restored = await session.start();
  const snapshot = { workspaceId: "fresh-workspace", sourceRevision: 0, source: restored.source, problemId: problem.id, contentVersion: 1, assessmentPolicyVersion: ASSESSMENT_POLICY };
  const context = { ...restored, snapshot, latestRunId: "fresh-run" };
  expect(classifyAttempt({ ...context, latestRunId: null }, null, restored.hints, restored.nextSteps).status).toBe("incomplete");
  expect(freshlyClassify(restored).status).toBe("guided-independent"); await session.dispose();
});
it.each([false, true])("restored authored Hint disclosure %s controls classification only after fresh assessment", async (revealing) => {
  const authored: ProblemDefinition = { ...problem, hints: [{ ...problem.hints[0], codeRevealing: revealing, band: revealing ? "code-revealing" : "reference" }, ...problem.hints.slice(1)] };
  const store = new MemoryStore(); store.value = { ...record(), hints: [recordHintReveal(authored, authored.hints[0], "attempt", "hint-request", now)] };
  const { session } = setup(store, authored); const restored = await session.start();
  expect(freshlyClassify(restored).status).toBe(revealing ? "guided-independent" : "independent");
  expect(freshlyClassify(restored).revealingRequestCount).toBe(revealing ? 1 : 0); await session.dispose();
});
it("persists a second distinct request after restoration and classifies fresh completion as Supported", async () => {
  const store = new MemoryStore(); store.value = { ...record(), nextSteps: history() };
  const first = setup(store); const restored = await first.session.start();
  first.session.stepsReceived([...restored.nextSteps, step("next_step_requested", 4, "request-B"), step("code_revealed", 5, "request-B"), step("next_step_applied", 6, "request-B")]);
  await first.session.flush(); await first.session.dispose();
  const next = setup(store); const twiceRestored = await next.session.start();
  expect(freshlyClassify(twiceRestored).status).toBe("supported"); expect(freshlyClassify(twiceRestored).revealingRequestCount).toBe(2);
  expect(twiceRestored.nextSteps[0].requestId).toBe("request-A"); expect(twiceRestored.nextSteps[3].requestId).toBe("request-B"); await next.session.dispose();
});
it("actual editor exposure is saved before delayed post-edit analysis finishes and cannot become Independent on reload", async () => {
  await Parser.init(); const parser = new Parser(); parser.setLanguage(await Language.load(resolve("node_modules/tree-sitter-python/tree-sitter-python.wasm")));
  const parse = async (source: string) => { const tree = parser.parse(source)!; try { return snapshotSyntax(source, tree.rootNode); } finally { tree.delete(); } };
  const recognise = async (source: string) => recogniseProblem(await parse(source), problem);
  const { session, store } = setup(); await session.start(); let source = "a=5\nb=10\n", version = 1;
  session.sourceChanged(source);
  const read = (): HistorySnapshot => ({ source, version, undoVersion: version, modelId: "test-model", selection: { source, start: 0, end: 0 } });
  const editor: LearnerEditorPort = { read, observe: () => ({ dispose() {} }), observeHistory: () => ({ dispose() {} }), undo: async () => false,
    begin: (before, edit) => { source = candidateSource(source, edit); version++; session.sourceChanged(source);
      return { after: read(), release() {}, rollback: async () => { source = before.source; version++; session.sourceChanged(source); return true; } }; } };
  let release!: () => void, entered!: () => void; const gate = new Promise<void>((r) => { release = r; }), postEdit = new Promise<void>((r) => { entered = r; });
  const flow: ReturnType<typeof createLearnerFlow> = createLearnerFlow(editor, () => ({ problem, runtimeEpoch: 0 }), {
    prepare: async (source) => { const recognition = await recognise(source); return planSafeEdit({ source, problem, recognition, proposal: selectNextAction(source, problem, recognition) }, parse); },
    recognise: async (source) => { entered(); await gate; return recognise(source); },
  }, "attempt", () => session.stepsReceived(flow.events()), () => {}, () => now);
  try {
    const applying = flow.request(); await postEdit; await session.flush();
    const persisted = store.value as LocalAttemptRecord;
    expect(flow.snapshot().busy).toBe(true); expect(persisted.source).toBe(source);
    expect(persisted.nextSteps.filter((e) => e.kind === "code_revealed")).toHaveLength(1);
    expect(persisted.nextSteps.filter((e) => e.kind === "next_step_applied")).toHaveLength(0);
    expect(validateLocalAttempt(persisted, problem).kind).toBe("compatible");
    const reload = setup(store); await reload.session.start(); reload.session.sourceChanged(code);
    expect(freshlyClassify(reload.session.snapshot()).status).toBe("guided-independent"); await reload.session.dispose();
    release(); await applying; expect(flow.events().filter((e) => e.kind === "code_revealed")).toHaveLength(1);
    expect(flow.events().filter((e) => e.kind === "next_step_applied")).toHaveLength(1);
  } finally { release(); flow.dispose(); await session.dispose(); parser.delete(); }
});
