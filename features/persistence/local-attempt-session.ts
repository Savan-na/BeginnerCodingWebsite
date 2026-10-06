import type { ProblemDefinition } from "../../content/schema/problem";
import type { HintReveal } from "../hints/evidence";
import type { NextStepEvent } from "../../lib/contracts/next-step-flow";
import type { LocalAttemptRecord, LocalAttemptStore, LocalSaveState, LocalSaveStatus } from "../../lib/contracts/local-attempt";
import { validateLocalAttempt } from "../../lib/persistence/local-attempt-schema";
import { openAttemptStore } from "../../lib/persistence/indexeddb-attempt-store";

const messages: Record<LocalSaveState, string> = {
  loading: "Opening local progress…", pending: "Saving locally on this browser…", saved: "Saved locally on this browser",
  unavailable: "Local saving unavailable. You can keep learning in memory; new changes may not survive reload.",
  incompatible: "Saved attempt is incompatible. You can learn in memory; the existing saved record has been kept.",
  invalid: "Saved attempt could not be verified. You can learn in memory; the existing saved record has been kept.",
  conflict: "Local save conflict: another tab changed this attempt. Saving is paused; your work remains in this tab.",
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
  constructor(private readonly problem: ProblemDefinition, private readonly publish: (status: LocalSaveStatus) => void,
    private readonly open: () => Promise<LocalAttemptStore> = openAttemptStore,
    private readonly clock: () => string = () => new Date().toISOString(), private readonly newId: () => string = () => crypto.randomUUID()) {}
  private status(state: LocalSaveState) { if (!this.disposed) this.publish({ state, message: messages[state] }); }
  async start(): Promise<LocalAttemptRecord> {
    this.status("loading");
    const now = this.clock();
    this.record = { schemaVersion: 1, classificationPolicyVersion: "attempt-assistance-v1", attemptId: this.newId(), problemId: this.problem.id,
      contentVersion: this.problem.version, startedAt: now, updatedAt: now, revision: 1, sourceRevision: 0, source: this.problem.execution.starterSource, hints: [], nextSteps: [] };
    try {
      this.store = await this.open();
      if (this.disposed) { this.store.close(); return this.snapshot(); }
      const value = await this.store.read(this.problem.id);
      if (this.disposed) { this.store.close(); return this.snapshot(); }
      if (value !== null) {
        const restoration = validateLocalAttempt(value, this.problem);
        if (restoration.kind !== "compatible") { this.blocked = true; this.status(restoration.kind); }
        else { this.record = restoration.record; this.expectedRevision = this.record.revision; this.status("saved"); }
      } else { this.dirty = true; await this.flush(); }
    } catch { this.blocked = true; this.status("unavailable"); }
    return this.snapshot();
  }
  snapshot(): LocalAttemptRecord { return structuredClone(this.record); }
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
      const found = previous.find((entry) => identity(entry) === identity(event));
      if (found) { if (JSON.stringify(found) !== JSON.stringify(event)) { this.blocked = true; this.status("conflict"); } }
      else { previous.push(structuredClone(event)); added = true; }
    }
    if (added) this.changed(true);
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
    if (!this.dirty || !this.store || this.blocked) return;
    this.writing = (async () => {
      try {
        while (this.dirty && !this.blocked) {
          const generation = this.generation;
          const candidate = { ...this.snapshot(), revision: (this.expectedRevision ?? 0) + 1, updatedAt: this.clock() };
          if (validateLocalAttempt(candidate, this.problem).kind !== "compatible") { this.blocked = true; this.status("unavailable"); break; }
          if (await this.store!.save(candidate, this.expectedRevision) === "conflict") { this.blocked = true; this.status("conflict"); break; }
          this.expectedRevision = candidate.revision; this.record.revision = candidate.revision; this.record.updatedAt = candidate.updatedAt;
          this.dirty = this.generation !== generation;
        }
        if (!this.blocked) this.status("saved");
      } catch { this.blocked = true; this.status("unavailable"); }
    })();
    try { await this.writing; } finally { this.writing = undefined; }
  }
  async dispose() { this.disposed = true; clearTimeout(this.timer); await this.flush(); this.store?.close(); }
}
