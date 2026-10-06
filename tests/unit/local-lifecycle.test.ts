import { expect, it, vi, afterEach } from "vitest";
import { addTwoNumbers as problem } from "../../content/variables/add-two-numbers";
import type { LocalAttemptRecord, LocalAttemptStore, LocalSaveStatus } from "../../lib/contracts/local-attempt";
import { historyKey, metadataKey, type HistoricalAttempt, type LocalAttemptMetadata } from "../../lib/contracts/local-lifecycle";
import { emptyMetadata, freshLocalAttempt, endAttempt, exportLocalLearning, historicalFinding, validateHistory, validateMetadata } from "../../lib/persistence/local-lifecycle-policy";
import { LocalAttemptSession } from "../../features/persistence/local-attempt-session";
import { planSourceReset, isSourceResetCurrent } from "../../lib/persistence/reset-source";
import { classifyAttempt } from "../../lib/evidence/classify-attempt";
import { ASSESSMENT_POLICY, type ProblemAssessment } from "../../lib/contracts/assessment";
import { recordHintReveal } from "../../features/hints/evidence";
import type { NextStepEvent } from "../../lib/contracts/next-step-flow";

const now = "2026-10-06T01:00:00.000Z", code = "a=5\nb=10\nresult=a+b\nprint(result)\n";
const fresh = (id = "attempt-A") => freshLocalAttempt(problem, id, now, []);
function help(record: LocalAttemptRecord, count = 1) {
  record.nextSteps = Array.from({ length: count }, (_, i) => ["next_step_requested", "code_revealed"].map((kind, j) => ({ schemaVersion: 1 as const, attemptId: record.attemptId, problemId: record.problemId, contentVersion: 1, sequence: i * 2 + j + 1,
    requestId: `request-${record.attemptId}-${i}`, occurredAt: now, kind: kind as NextStepEvent["kind"], codeRevealing: j === 1, stepId: "add_step_first" }))).flat();
  record.hints = [recordHintReveal(problem, problem.hints[0], record.attemptId, `hint-${record.attemptId}`, now)]; return record;
}
function results(record: LocalAttemptRecord) {
  const snapshot = { workspaceId: "workspace", sourceRevision: 1, source: record.source, problemId: problem.id, contentVersion: 1, assessmentPolicyVersion: ASSESSMENT_POLICY };
  const assessment: ProblemAssessment = { functional: { snapshot, status: "pass", testId: "add_test_stdout", comparison: "exact", expectedStdout: "15\n", observedStdout: "15\n", observedStderr: "", runId: "run", evidenceSnapshot: snapshot, error: null, reason: "Fresh Run" },
    concept: { snapshot, status: "pass", requiredObjectiveIds: [], satisfiedObjectiveIds: [], missingObjectiveIds: [], uncertainObjectiveIds: [], evidenceIds: [], recognitionPolicyVersion: "addition-structural-v1", reason: "Current structure" } };
  const classification = classifyAttempt({ ...record, snapshot, latestRunId: "run" }, { ...record, assessment }, record.hints, record.nextSteps);
  return { assessment, classification, finding: historicalFinding(record, assessment, classification, now) };
}
class Store implements LocalAttemptStore {
  values = new Map<string, unknown>(); fail = false; failDelete = false; closed = false;
  async read(key: string) { return structuredClone(this.values.get(key) ?? null); }
  async save(record: LocalAttemptRecord, expected: number | null, metadata?: LocalAttemptMetadata): Promise<"saved" | "conflict"> {
    if (this.fail) throw new Error("Storage unavailable");
    const old = this.values.get(record.problemId) as LocalAttemptRecord | undefined;
    if (expected === null ? !!old : old?.revision !== expected || old.attemptId !== record.attemptId) return "conflict";
    this.values.set(record.problemId, structuredClone(record)); if (metadata) this.values.set(metadataKey(record.attemptId), structuredClone(metadata)); return "saved";
  }
  lifecycle = {
    entries: async () => [...this.values].map(([key, value]) => ({ key, value: structuredClone(value) })),
    replace: async (previous: LocalAttemptRecord, expected: number | null, next: LocalAttemptRecord, history: HistoricalAttempt): Promise<"saved" | "conflict"> => {
      if (this.fail) throw new Error("Storage full");
      const old = this.values.get(previous.problemId) as LocalAttemptRecord | undefined;
      if (expected === null ? !!old : old?.revision !== expected || old?.attemptId !== previous.attemptId) return "conflict";
      if (this.values.has(historyKey(next.attemptId)) || this.values.has(historyKey(previous.attemptId))) return "conflict";
      this.values.set(historyKey(previous.attemptId), structuredClone(history)); this.values.delete(metadataKey(previous.attemptId)); this.values.set(next.problemId, structuredClone(next)); return "saved";
    },
    clearAndCreate: async (next: LocalAttemptRecord) => { if (this.failDelete) throw new Error("Deletion denied"); this.values.clear(); this.values.set(next.problemId, structuredClone(next)); },
  };
  close() { this.closed = true; }
}
function session(store = new Store(), ids = ["attempt-A", "attempt-B", "attempt-C"]) {
  const statuses: LocalSaveStatus[] = [];
  const controller = new LocalAttemptSession(problem, (s) => statuses.push(s), async () => store, () => now, () => ids.shift()!);
  return { store, controller, statuses };
}
afterEach(() => vi.useRealTimers());
it("new identities produce starter source and clean evidence, never a solved predecessor", () => {
  const old = help({ ...fresh(), source: code }); const next = freshLocalAttempt(problem, "attempt-B", now, [old.attemptId]);
  expect(next.source).toBe(problem.execution.starterSource); expect(next.hints).toEqual([]); expect(next.nextSteps).toEqual([]);
  expect(() => freshLocalAttempt(problem, old.attemptId, now, [old.attemptId])).toThrow("new identity");
});
it.each(["", "x".repeat(161)])("rejects invalid new identity %s", (id) => expect(() => freshLocalAttempt(problem, id, now, [])).toThrow());
it.each([0, 1, 2])("historical classification remains attached to the original %i-help attempt", (count) => {
  const record = { ...fresh(), source: code }; if (count) help(record, count);
  const { finding } = results(record); expect(finding!.completionKind).toBe(["independent", "guided-independent", "supported"][count]);
  const ended = endAttempt(record, emptyMetadata(record), finding, now, problem); expect(validateHistory(ended, problem)).toEqual(ended);
  const other = results({ ...fresh("B"), source: code }); expect(other.classification.status).toBe("independent"); expect(ended.record.attemptId).toBe("attempt-A");
});
it("ended incomplete is neutral and does not fabricate failure", () => {
  const record = fresh(); const { assessment, classification } = results(record);
  assessment.functional.status = "not-run"; classification.status = "incomplete"; classification.functionalStatus = "not-run"; classification.assessmentCurrent = false; classification.runId = null;
  const finding = historicalFinding(record, assessment, classification, now);
  expect(endAttempt(record, emptyMetadata(record), finding, now, problem).finding!.completionKind).toBe("incomplete");
});
it.each(["source", "attempt", "problem", "version", "workspace", "revision", "status", "authority"])("rejects stale/foreign historical finding: %s", (field) => {
  const record = { ...fresh(), source: code }, { assessment, classification } = results(record);
  if (field === "source") classification.snapshot = { ...classification.snapshot, source: "edited" };
  if (field === "attempt") classification.attemptId = "foreign";
  if (field === "problem") assessment.functional.snapshot = { ...assessment.functional.snapshot, problemId: "foreign" };
  if (field === "version") assessment.concept.snapshot = { ...assessment.concept.snapshot, contentVersion: 2 };
  if (field === "workspace") classification.snapshot = { ...classification.snapshot, workspaceId: "old" };
  if (field === "revision") classification.snapshot = { ...classification.snapshot, sourceRevision: 0 };
  if (field === "status") classification.functionalStatus = "stale";
  if (field === "authority") classification.assessmentCurrent = false;
  expect(historicalFinding(record, assessment, classification, now)).toBeNull();
});
it.each(["extra", "content", "policy", "identity", "count", "success", "time"])("rejects untrusted archived evidence: %s", (field) => {
  const record = help({ ...fresh(), source: code }); const ended = endAttempt(record, emptyMetadata(record), results(record).finding, now, problem);
  const value = structuredClone(ended) as unknown as Record<string, unknown>;
  if (field === "extra") value.worker = { runId: "old" };
  if (field === "content") ended.record.contentVersion = 2;
  if (field === "policy") value.lifecyclePolicyVersion = "future";
  if (field === "identity") ended.finding!.attemptId = "foreign";
  if (field === "count") ended.finding!.revealingRequestCount = 0;
  if (field === "success") ended.finding!.functionalStatus = "stale";
  if (field === "time") ended.endedAt = "2025-01-01T00:00:00Z";
  expect(validateHistory(["extra", "policy"].includes(field) ? value : ended, problem)).toBeNull();
});
it("Reset is fresh-correlated and retains exact inverse Unicode/CRLF without renaming", () => {
  const record = { ...help(fresh(), 2), source: "# café  \r\nπ=5\r\n二=10\r\n\r\nprint(π+二)\r\n" };
  const before = structuredClone(record), plan = planSourceReset(record, record.source, problem)!;
  expect(plan.replacement).toBe(""); expect(plan.priorSource).toBe(record.source); expect(record).toEqual(before);
  expect(isSourceResetCurrent(plan, record, record.source)).toBe(true);
  expect(isSourceResetCurrent(plan, { ...record, sourceRevision: 1 }, record.source)).toBe(false);
  expect(isSourceResetCurrent(plan, { ...record, attemptId: "B" }, record.source)).toBe(false);
  expect(isSourceResetCurrent(plan, { ...record, problemId: "foreign" }, record.source)).toBe(false);
  expect(isSourceResetCurrent(plan, { ...record, contentVersion: 2 }, record.source)).toBe(false);
  expect(planSourceReset(record, "edited", problem)).toBeNull();
});
it("metadata validates pinned identity and exact pre-reset source/evidence; no executable authority", () => {
  const record = help(fresh(), 2), meta = { ...emptyMetadata(record), resets: [{ occurredAt: now, record, finding: null }] };
  expect(validateMetadata(meta, record, problem)).toEqual(meta);
  expect(validateMetadata({ ...meta, undoReceipt: {} }, record, problem)).toBeNull();
  expect(validateMetadata(meta, { ...record, attemptId: "B" }, problem)).toBeNull();
  expect(validateMetadata({ ...meta, resets: [{ ...meta.resets[0], record: { ...record, nextSteps: [] }, finding: { ...results(record).finding! } }] }, record, problem)).toBeNull();
});
it("export contains validated saved/current/history data, with no hidden authority or keystroke log", () => {
  const record = help({ ...fresh(), source: code }), ended = endAttempt(record, emptyMetadata(record), results(record).finding, now, problem), next = fresh("B");
  const result = exportLocalLearning([{ key: problem.id, value: next }, { key: historyKey(record.attemptId), value: ended }, { key: "corrupt", value: { secret: "never export" } }], next, emptyMetadata(next), [], problem, now, true);
  expect(result.exportVersion).toBe(1); expect(result.memoryDraft).toBeNull(); expect(result.history[0]).toEqual(ended); expect(result.omittedUnsupportedRecords).toBe(1);
  const text = JSON.stringify(result); expect(text).not.toContain("secret"); expect(text).not.toContain("keystroke"); expect(text).not.toContain("worker"); expect(text).not.toContain("recognition");
  expect(JSON.parse(text)).toEqual(result);
});
it("conflict export distinguishes the saved source from the exact unsaved draft and never merges help", () => {
  const stored = { ...fresh(), source: "# first" }, draft = { ...help(fresh()), source: "# second" };
  const result = exportLocalLearning([{ key: problem.id, value: stored }], draft, emptyMetadata(draft), [], problem, now, true);
  expect(result.current[0].source).toBe("# first"); expect(result.current[0].nextSteps).toEqual([]); expect(result.memoryDraft!.record).toEqual(draft); expect(result.memoryDraft!.storage).toBe("memory-only");
});
it("export rejects oversized draft rather than truncating it", () => expect(() => exportLocalLearning([], { ...fresh(), source: "x".repeat(51201) }, emptyMetadata(fresh()), [], problem, now, false)).toThrow("not truncated"));
it("metadata and history keys must match identities for export", () => {
  const record = fresh(), meta = emptyMetadata(record), ended = endAttempt(record, meta, null, now, problem);
  const result = exportLocalLearning([{ key: "wrong", value: ended }, { key: "wrong-meta", value: meta }, { key: "foreign-active", value: record }], record, meta, [], problem, now, true);
  expect(result.omittedUnsupportedRecords).toBe(3); expect(result.history).toEqual([]); expect(result.current).toEqual([]);
});
it("new-attempt transition saves an unsaved closing draft and original help, then uses clean history", async () => {
  const { controller, store } = session(); await controller.start();
  const old = help(controller.snapshot(), 2); controller.stepsReceived(old.nextSteps); controller.hintsReceived(old.hints); controller.sourceChanged(code);
  const current = controller.snapshot(), result = await controller.startNew(results(current).finding);
  expect(result.kind).toBe("restored"); expect(controller.snapshot().attemptId).toBe("attempt-B"); expect(controller.snapshot().nextSteps).toEqual([]); expect(controller.snapshot().source).toBe("");
  const ended = store.values.get(historyKey("attempt-A")) as HistoricalAttempt; expect(ended.record.source).toBe(code); expect(ended.finding!.completionKind).toBe("supported");
  controller.stepsReceived(old.nextSteps); expect(controller.snapshot().nextSteps).toEqual([]); await controller.dispose();
});
it("reload after a new attempt keeps the new identity and does not seed old help", async () => {
  const { controller, store } = session(); await controller.start(); await controller.startNew(null); await controller.dispose();
  const other = session(store, ["unneeded"]).controller; const restored = await other.start(); expect(restored.attemptId).toBe("attempt-B"); expect(restored.nextSteps).toEqual([]); expect(store.values.size).toBe(2); await other.dispose();
});
it("Reset snapshot persists in same attempt, retains exposure and survives restore", async () => {
  const { controller, store } = session(); await controller.start(); const old = help(controller.snapshot(), 2); controller.stepsReceived(old.nextSteps); controller.sourceChanged(code);
  controller.recordReset(results(controller.snapshot()).finding); controller.sourceChanged(""); await controller.flush();
  expect(controller.snapshot().attemptId).toBe("attempt-A"); expect(controller.snapshot().nextSteps).toEqual(old.nextSteps);
  controller.sourceChanged(code); expect(results(controller.snapshot()).classification.status).toBe("supported"); await controller.dispose();
  const restored = session(store).controller; await restored.start(); expect(restored.metadataSnapshot().resets[0].record.source).toBe(code); await restored.dispose();
});
it("Reset history follows its attempt into the closing archive", async () => {
  const { controller, store } = session(); await controller.start(); controller.sourceChanged("# before"); controller.recordReset(null); controller.sourceChanged(""); await controller.startNew(null);
  expect((store.values.get(historyKey("attempt-A")) as HistoricalAttempt).resets[0].record.source).toBe("# before"); expect(controller.metadataSnapshot().resets).toEqual([]); await controller.dispose();
});
it("deletion clears corrupt and historical records without parsing, then creates a unique fresh attempt", async () => {
  const { controller, store } = session(); await controller.start(); await controller.startNew(null); store.values.set("corrupt", { invalid: "anything" });
  expect((await controller.deleteLocal()).kind).toBe("restored"); expect(controller.snapshot().attemptId).toBe("attempt-C"); expect(store.values.size).toBe(1); expect(controller.snapshot().source).toBe(""); await controller.dispose();
});
it("deletion failure keeps source/history and does not claim success", async () => {
  const { controller, store } = session(); await controller.start(); controller.sourceChanged(code); await controller.flush(); const before = controller.snapshot(); store.failDelete = true;
  const result = await controller.deleteLocal(); expect(result.kind).toBe("failed"); expect(result).toHaveProperty("message", expect.stringContaining("failed")); expect(controller.snapshot()).toEqual(before); expect(store.values.get(problem.id)).toEqual(before); await controller.dispose();
});
it("archive/write failure does not reset source, identity or assistance", async () => {
  const { controller, store } = session(); await controller.start(); controller.sourceChanged("# closing"); store.fail = true;
  expect((await controller.startNew(null)).kind).toBe("failed"); expect(controller.snapshot().attemptId).toBe("attempt-A"); expect(controller.snapshot().source).toBe("# closing"); await controller.dispose();
});
it("failed archive does not strand a pending unsaved draft in a false perpetual saving state", async () => {
  const { controller, store, statuses } = session(); await controller.start(); controller.sourceChanged(code); store.fail = true;
  expect((await controller.startNew(null)).kind).toBe("failed"); await controller.flush(); expect(statuses.at(-1)!.state).toBe("unavailable"); expect(controller.snapshot().source).toBe(code); await controller.dispose();
});
it("conflict start-new cannot erase another tab’s newer source or evidence", async () => {
  const { controller, store, statuses } = session(); await controller.start(); const other = session(store).controller; await other.start();
  controller.sourceChanged("# saved A"); await controller.flush(); other.sourceChanged("# draft B");
  expect((await other.startNew(null)).kind).toBe("failed"); expect((store.values.get(problem.id) as LocalAttemptRecord).source).toBe("# saved A"); expect(other.snapshot().source).toBe("# draft B"); expect(statuses.at(-1)!.state).toBe("saved"); await other.dispose(); await controller.dispose();
});
it("reload recovery uses latest saved exact source/help and does not merge a conflicted draft", async () => {
  const { controller, store } = session(); await controller.start(); const other = session(store).controller; await other.start();
  controller.sourceChanged("# latest"); await controller.flush(); const helpB = help(other.snapshot()); other.stepsReceived(helpB.nextSteps); other.sourceChanged("# draft"); await other.flush();
  expect((await other.exportData()).memoryDraft!.record.source).toBe("# draft"); expect((await other.reloadSaved()).kind).toBe("restored"); expect(other.snapshot()).toEqual(controller.snapshot()); expect(other.snapshot().nextSteps).toEqual([]); await other.dispose(); await controller.dispose();
});
it("continue without saving preserves same ID/source/evidence across further work", async () => {
  const { controller, store, statuses } = session(); await controller.start(); const original = structuredClone(store.values.get(problem.id));
  await controller.pauseSaving(); controller.sourceChanged(code); controller.stepsReceived(help(controller.snapshot()).nextSteps); await controller.flush();
  expect(statuses.at(-1)!.state).toBe("paused"); expect(store.values.get(problem.id)).toEqual(original); expect(controller.snapshot().attemptId).toBe("attempt-A"); expect((await controller.exportData()).memoryDraft!.record.source).toBe(code); await controller.dispose();
});
it("explicit new attempt in paused memory preserves historical draft for export and does not touch saved data", async () => {
  const { controller, store, statuses } = session(); await controller.start(); await controller.pauseSaving(); controller.sourceChanged(code); await controller.startNew(results(controller.snapshot()).finding);
  expect(statuses.at(-1)!.state).toBe("paused"); expect((store.values.get(problem.id) as LocalAttemptRecord).attemptId).toBe("attempt-A"); const exported = await controller.exportData(); expect(exported.memoryHistory[0].record.source).toBe(code); expect(exported.memoryDraft!.record.attemptId).toBe("attempt-B"); await controller.dispose();
});
it("storage-unavailable supports explicit in-memory new attempt/export, but never claims deletion", async () => {
  const statuses: LocalSaveStatus[] = [], ids = ["A", "B"];
  const controller = new LocalAttemptSession(problem, (s) => statuses.push(s), async () => { throw new Error("Unavailable"); }, () => now, () => ids.shift()!);
  await controller.start(); controller.sourceChanged(code); expect((await controller.startNew(results(controller.snapshot()).finding)).kind).toBe("restored"); const data = await controller.exportData(); expect(data.storageAvailable).toBe(false); expect(data.memoryHistory[0].record.attemptId).toBe("A"); expect(data.memoryDraft!.record.attemptId).toBe("B"); expect((await controller.deleteLocal()).kind).toBe("failed"); await controller.dispose();
});
it.each(["corrupt", "incompatible"])("recovery from %s saved data keeps the current draft", async (kind) => {
  const { controller, store } = session(); await controller.start(); controller.sourceChanged("# keep"); await controller.pauseSaving(); store.values.set(problem.id, kind === "corrupt" ? {} : { ...fresh(), contentVersion: 2 });
  expect((await controller.reloadSaved()).kind).toBe("failed"); expect(controller.snapshot().source).toBe("# keep"); expect((await controller.exportData()).omittedUnsupportedRecords).toBe(1); await controller.dispose();
});
it("corrupt reset metadata cannot crash restoration or inject source; export omits it", async () => {
  const { controller, store } = session(); await controller.start(); await controller.dispose(); store.values.set(metadataKey("attempt-A"), { schemaVersion: 1, kind: "attempt-metadata", resets: [{ record: { source: "injected" } }] });
  const restored = session(store).controller; await restored.start(); expect(restored.snapshot().source).toBe(""); expect(restored.metadataSnapshot().resets).toEqual([]); expect((await restored.exportData()).omittedUnsupportedRecords).toBe(1); await restored.dispose();
});
it("corrupt reset history is retained rather than silently overwritten or erased at start-new", async () => {
  const { controller, store } = session(); await controller.start(); await controller.dispose(); const corrupt = { kind: "attempt-metadata", schemaVersion: 99 }; store.values.set(metadataKey("attempt-A"), corrupt);
  const active = session(store); await active.controller.start(); expect(active.statuses.at(-1)!.message).toContain("could not be verified");
  expect(() => active.controller.recordReset(null)).toThrow("kept"); expect((await active.controller.startNew(null)).kind).toBe("failed"); expect(store.values.get(metadataKey("attempt-A"))).toEqual(corrupt); await active.controller.dispose();
});
it("overlapping lifecycle requests cannot release another operation’s exclusive boundary", async () => {
  const { controller, store } = session(); await controller.start(); const original = store.lifecycle.entries; let release!: () => void;
  const gate = new Promise<void>((r) => { release = r; }); store.lifecycle.entries = async () => { await gate; return original(); };
  const first = controller.startNew(null); await Promise.resolve(); expect((await controller.deleteLocal()).kind).toBe("failed"); expect((await controller.reloadSaved()).kind).toBe("failed"); release();
  expect((await first).kind).toBe("restored"); expect(controller.snapshot().attemptId).toBe("attempt-B"); await controller.dispose();
});
it("duplicate fresh identity is rejected for history and current attempts", async () => {
  const { controller } = session(new Store(), ["A", "B", "A", "B"]); await controller.start(); await controller.startNew(null); expect((await controller.startNew(null)).kind).toBe("failed"); expect((await controller.deleteLocal()).kind).toBe("failed"); expect(controller.snapshot().attemptId).toBe("B"); await controller.dispose();
});
it("same inputs yield byte-identical export and archive without mutation", () => {
  const record = { ...fresh(), source: code }, metadata = emptyMetadata(record), before = structuredClone(record), finding = results(record).finding;
  expect(endAttempt(record, metadata, finding, now, problem)).toEqual(endAttempt(record, metadata, finding, now, problem));
  const entries = [{ key: problem.id, value: record }]; expect(exportLocalLearning(entries, record, metadata, [], problem, now, true)).toEqual(exportLocalLearning(entries, record, metadata, [], problem, now, true)); expect(record).toEqual(before);
});
it("Reset bound fails before changing source or dropping evidence", async () => {
  const { controller } = session(); await controller.start(); controller.sourceChanged("# original"); for (let i = 0; i < 100; i++) controller.recordReset(null);
  expect(() => controller.recordReset(null)).toThrow("kept"); expect(controller.snapshot().source).toBe("# original"); expect(controller.metadataSnapshot().resets).toHaveLength(100); await controller.dispose();
});
