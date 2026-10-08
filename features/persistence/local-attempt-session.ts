import type { ProblemDefinition } from "../../content/schema/problem";
import type { HintReveal } from "../hints/evidence";
import type { NextStepEvent } from "../../lib/contracts/next-step-flow";
import type { LocalAttemptRecord, LocalAttemptStore, LocalSaveState, LocalSaveStatus } from "../../lib/contracts/local-attempt";
import { validateLocalAttempt } from "../../lib/persistence/local-attempt-schema";
import { openAttemptStore } from "../../lib/persistence/indexeddb-attempt-store";
import { emptyMetadata, freshLocalAttempt, endAttempt, exportLocalLearning, validateMetadata } from "../../lib/persistence/local-lifecycle-policy";
import { metadataKey, type LocalAttemptMetadata, type HistoricalFinding, type HistoricalAttempt, type LifecycleResult, type LocalLearningExport } from "../../lib/contracts/local-lifecycle";
import { cloudAttemptOpened, cloudAssistance,discardDeviceOutbound } from "../../lib/persistence/cloud/browser-session";
import {registerLearnerMemory} from "../../lib/persistence/learner-memory";

const messages: Record<LocalSaveState, string> = {
  loading: "Opening local progress…", pending: "Saving locally on this browser…", saved: "Saved locally on this browser",
  unavailable: "Local saving unavailable. You can keep learning in memory; new changes may not survive reload.",
  incompatible: "Saved attempt is incompatible. You can learn in memory; the existing saved record has been kept.",
  invalid: "Saved attempt could not be verified. You can learn in memory; the existing saved record has been kept.",
  conflict: "Local save conflict: another tab changed this attempt. Saving is paused; your work remains in this tab.",
  paused: "Local saving paused by you. Your work remains in this tab; changes are not saved locally.",
};
/** Owns continuity, append-only evidence and serialized saves. No assessment or editor authority. */
export class LocalAttemptSession {
  private record!: LocalAttemptRecord;
  private store?: LocalAttemptStore;
  private expectedRevision: number | null = null;
  private dirty = false;
  private generation = 0;
  private blocked = false;
  private disposed = false;
  private timer?: ReturnType<typeof setTimeout>;
  private writing?: Promise<void>;
  private metadata!: LocalAttemptMetadata;
  private memoryHistory: HistoricalAttempt[] = [];
  private operating = false;
  private intentionallyPaused = false;
  private historyWarning = false;
  private removeExport?:()=>void;
  constructor(private readonly problem: ProblemDefinition, private readonly publish: (status: LocalSaveStatus) => void,
    private readonly open: () => Promise<LocalAttemptStore> = openAttemptStore,
    private readonly clock: () => string = () => new Date().toISOString(), private readonly newId: () => string = () => crypto.randomUUID()) {}
  private status(state: LocalSaveState) { if (!this.disposed) this.publish({ state, message: messages[state] + (this.historyWarning ? " Some reset history could not be verified. It was kept in storage; export omits unsupported records. Source editing can continue." : "") }); }
  async start(): Promise<LocalAttemptRecord> {
    this.status("loading");
    const now = this.clock();
    this.record = { schemaVersion: 1, classificationPolicyVersion: "attempt-assistance-v1", attemptId: this.newId(), problemId: this.problem.id,
      contentVersion: this.problem.version, startedAt: now, updatedAt: now, revision: 1, sourceRevision: 0, source: this.problem.execution.starterSource, hints: [], nextSteps: [] };
    this.metadata = emptyMetadata(this.record);
    this.removeExport=registerLearnerMemory(`attempt:${this.problem.id}`,()=>[{key:this.problem.id,value:this.snapshot()},{key:metadataKey(this.record.attemptId),value:this.metadataSnapshot()},...this.memoryHistory.map(h=>({key:`history:${h.record.attemptId}`,value:h}))]);
    try {
      this.store = await this.open();
      if (this.disposed) { this.store.close(); return this.snapshot(); }
      const value = await this.store.read(this.problem.id);
      if (this.disposed) { this.store.close(); return this.snapshot(); }
      if (value !== null) {
        const restoration = validateLocalAttempt(value, this.problem);
        if (restoration.kind !== "compatible") { this.blocked = true; this.status(restoration.kind); }
        else { this.record = restoration.record; this.expectedRevision = this.record.revision; await this.restoreMetadata(); this.status("saved"); }
      } else { this.dirty = true; await this.flush(); }
    } catch { this.blocked = true; this.status("unavailable"); }
    cloudAttemptOpened(this.snapshot(),this.problem);
    return this.snapshot();
  }
  snapshot(): LocalAttemptRecord { return structuredClone(this.record); }
  metadataSnapshot(): LocalAttemptMetadata { return structuredClone(this.metadata); }
  sourceChanged(source: string) {
    if (this.disposed || this.record.source === source) return;
    this.record.source = source; this.record.sourceRevision++; this.changed(false);
  }
  hintsReceived(events: readonly HintReveal[]) { this.merge("hints", events); }
  stepsReceived(events: readonly NextStepEvent[]) { this.merge("nextSteps", events); }
  private merge(key: "hints" | "nextSteps", events: readonly (HintReveal | NextStepEvent)[]) {
    if (this.disposed) return;
    const previous = this.record[key] as Array<HintReveal | NextStepEvent>;
    const identity = (event: HintReveal | NextStepEvent) => "id" in event ? event.id : String(event.sequence);
    let added = false;
    for (const event of events) {
      if (event.attemptId !== this.record.attemptId || event.problemId !== this.record.problemId || event.contentVersion !== this.record.contentVersion) continue; // Disposed workspace callbacks have no authority over a new attempt.
      const found = previous.find((entry) => identity(entry) === identity(event));
      if (found) { if (JSON.stringify(found) !== JSON.stringify(event)) { this.blocked = true; this.status("conflict"); } }
      else { previous.push(structuredClone(event)); added = true; }
    }
    if (added) { this.changed(true); cloudAssistance(this.snapshot(),this.problem); }
  }
  private changed(immediate: boolean) {
    this.generation++; this.dirty = true;
    if (this.blocked) return;
    this.status("pending"); clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.flush(), immediate ? 0 : 350);
  }
  async flush(): Promise<void> {
    clearTimeout(this.timer);
    if (this.writing) return this.writing;
    if (!this.dirty || !this.store || this.blocked || this.operating) return;
    this.writing = (async () => {
      try {
        while (this.dirty && !this.blocked) {
          const generation = this.generation;
          const candidate = { ...this.snapshot(), revision: (this.expectedRevision ?? 0) + 1, updatedAt: this.clock() };
          if (validateLocalAttempt(candidate, this.problem).kind !== "compatible" || !validateMetadata(this.metadata, candidate, this.problem)) { this.blocked = true; this.status("unavailable"); break; }
          if (await this.store!.save(candidate, this.expectedRevision, this.metadata.resets.length ? this.metadataSnapshot() : undefined) === "conflict") { this.blocked = true; this.status("conflict"); break; }
          this.expectedRevision = candidate.revision; this.record.revision = candidate.revision; this.record.updatedAt = candidate.updatedAt;
          this.dirty = this.generation !== generation;
        }
        if (!this.blocked) this.status("saved");
      } catch { this.blocked = true; this.status("unavailable"); }
    })();
    try { await this.writing; } finally { this.writing = undefined; }
  }
  private async restoreMetadata() {
    this.metadata = emptyMetadata(this.record); this.historyWarning = false;
    try { const value = await this.store!.read(metadataKey(this.record.attemptId)); if (value !== null) { const validated = validateMetadata(value, this.record, this.problem); if (validated) this.metadata = validated; else this.historyWarning = true; } }
    catch { this.historyWarning = true; } // Metadata never supplies current authority.
  }
  /** Meaningful Reset snapshot only, not a keystroke history. Call before a guarded editor reset. */
  recordReset(finding: HistoricalFinding | null) {
    if (this.historyWarning) throw new Error("Existing reset history could not be verified; it has been kept. Export or deliberately delete local data before resetting source.");
    const candidate = { ...this.metadataSnapshot(), resets: [...this.metadata.resets, { occurredAt: this.clock(), record: this.snapshot(), finding }] };
    if (!validateMetadata(candidate, this.record, this.problem)) throw new Error("Reset history is full or invalid; source has been kept. Export before continuing.");
    this.metadata = candidate; this.changed(true);
  }
  async pauseSaving() {
    this.blocked = true; this.intentionallyPaused = true; clearTimeout(this.timer); await this.writing; this.status("paused");
  }
  private async beginOperation() {
    if (this.operating || this.disposed) throw new Error("Another local-data action is in progress");
    this.operating = true; clearTimeout(this.timer); await this.writing;
  }
  private finishOperation() {
    this.operating = false;
    if (this.dirty && !this.blocked) void this.flush(); // Failed/cancelled recovery must not strand a pending draft after clearing its debounce.
  }
  private adopt(record: LocalAttemptRecord) {
    this.record = structuredClone(record); this.expectedRevision = record.revision; this.metadata = emptyMetadata(record);
    this.dirty = false; this.blocked = false; this.intentionallyPaused = false; this.historyWarning = false; this.generation++; this.status("saved");
    cloudAttemptOpened(this.snapshot(),this.problem);
  }
  async reloadSaved(): Promise<LifecycleResult> {
    if (this.operating || this.disposed) return { kind: "failed", message: "Another local-data action is in progress; your current work has been kept." };
    try {
      await this.beginOperation();
      if (!this.store) this.store = await this.open();
      const restored = validateLocalAttempt(await this.store.read(this.problem.id), this.problem);
      if (restored.kind !== "compatible") return { kind: "failed", message: "No compatible saved attempt could be loaded. Your current work has been kept." };
      this.adopt(restored.record); await this.restoreMetadata(); this.status("saved"); return { kind: "restored", record: this.snapshot() };
    } catch { return { kind: "failed", message: "Saved attempt could not be loaded. Your current work has been kept." }; }
    finally { this.finishOperation(); }
  }
  async startNew(finding: HistoricalFinding | null): Promise<LifecycleResult> {
    if (this.operating || this.disposed) return { kind: "failed", message: "Another local-data action is in progress; your current work has been kept." };
    try {
      await this.beginOperation();
      if (this.historyWarning) return { kind: "failed", message: "Closing reset history could not be verified. No new attempt was created; the existing data was kept. Export or deliberately delete local data to recover." };
      const entries = this.store?.lifecycle ? await this.store.lifecycle.entries() : [];
      const ids = entries.flatMap(({ value }) => value && typeof value === "object" ? [String((value as { attemptId?: unknown }).attemptId ?? ""), String((value as { record?: { attemptId?: unknown } }).record?.attemptId ?? "")] : []);
      const previous = this.snapshot(), now = this.clock();
      const next = freshLocalAttempt(this.problem, this.newId(), now, [previous.attemptId, ...ids, ...this.memoryHistory.map((h) => h.record.attemptId)]);
      const history = endAttempt(previous, this.metadata, finding, now, this.problem);
      if (!this.store?.lifecycle || this.intentionallyPaused) {
        const paused = this.intentionallyPaused;
        this.memoryHistory.push(history); this.adopt(next); this.expectedRevision = null; this.blocked = true; this.intentionallyPaused = paused; this.status(paused ? "paused" : "unavailable");
        return { kind: "restored", record: this.snapshot() };
      }
      if (await this.store.lifecycle.replace(previous, this.expectedRevision, next, history) === "conflict") { this.blocked = true; this.status("conflict"); return { kind: "failed", message: "Another tab changed the saved attempt. No new attempt was created; your work remains here." }; }
      this.adopt(next); return { kind: "restored", record: this.snapshot() };
    } catch { return { kind: "failed", message: "Could not preserve the closing attempt. No new attempt was created; your work has been kept." }; }
    finally { this.finishOperation(); }
  }
  async deleteLocal(): Promise<LifecycleResult> {
    if (this.operating || this.disposed) return { kind: "failed", message: "Another local-data action is in progress; your current work has been kept." };
    try {
      await this.beginOperation();
      if (!this.store) this.store = await this.open();
      if (!this.store.lifecycle) throw new Error("Local deletion unavailable");
      const entries = await this.store.lifecycle.entries();
      const ids = entries.flatMap(({ value }) => value && typeof value === "object" ? [String((value as { attemptId?: unknown }).attemptId ?? ""), String((value as { record?: { attemptId?: unknown } }).record?.attemptId ?? "")] : []);
      const next = freshLocalAttempt(this.problem, this.newId(), this.clock(), [this.record.attemptId, ...ids, ...this.memoryHistory.map((h) => h.record.attemptId)]);
      await discardDeviceOutbound();
      await this.store.lifecycle.clearAndCreate(next);
      this.memoryHistory = []; this.adopt(next); return { kind: "restored", record: this.snapshot() };
    } catch { return { kind: "failed", message: "Local deletion failed. The old browser data has not been reported as removed; your current work has been kept." }; }
    finally { this.finishOperation(); }
  }
  async exportData(): Promise<LocalLearningExport> {
    await this.flush();
    let entries: Array<{ key: IDBValidKey; value: unknown }> = [], available = false;
    try { if (this.store?.lifecycle) { entries = await this.store.lifecycle.entries(); available = true; } } catch { /* Export the explicitly labelled memory draft if storage cannot be read. */ }
    return exportLocalLearning(entries, this.snapshot(), this.metadataSnapshot(), this.memoryHistory, this.problem, this.clock(), available);
  }
  async dispose() { this.disposed = true; this.removeExport?.(); clearTimeout(this.timer); await this.flush(); this.store?.close(); }
}
