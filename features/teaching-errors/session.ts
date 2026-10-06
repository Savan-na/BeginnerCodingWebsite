import type { ProblemDefinition } from "../../content/schema/problem";
import type { ExecutionMode, RuntimeState } from "../../lib/contracts/runtime";
import type { TeachingContext, TeachingErrorResult, TeachingRuntimeEvidence, TeachingSnapshot } from "../../lib/contracts/teaching-error";
import { explainTeachingError } from "../../lib/teaching-errors/explain";

/** Transient run/source coordinator; never edits, reveals help, grades or persists. */
export class TeachingErrorSession {
  private context: TeachingContext;
  private evidence?: TeachingRuntimeEvidence;
  private pending?: { snapshot: TeachingSnapshot; mode: ExecutionMode };
  private disposed = false;
  constructor(private readonly problem: ProblemDefinition, snapshot: Omit<TeachingSnapshot, "sourceRevision">, private readonly publish: (result: TeachingErrorResult) => void) {
    this.context = { snapshot: { ...snapshot, sourceRevision: 0 }, latestRunId: null, runtimeEpoch: 0 };
  }
  currentContext(): TeachingContext { return { ...this.context, snapshot: { ...this.context.snapshot } }; }
  current() { return explainTeachingError(this.context, this.problem, this.evidence); }
  private emit() { if (!this.disposed) this.publish(this.current()); }
  sourceChanged(source: string) {
    if (this.disposed) return;
    this.context = { ...this.context, snapshot: { ...this.context.snapshot, source, sourceRevision: this.context.snapshot.sourceRevision + 1 } };
    this.pending = undefined; this.emit();
  }
  captureRun(source: string, mode: ExecutionMode) {
    if (this.disposed || this.pending || (this.evidence && ["loading", "running"].includes(this.evidence.state.status))) return false;
    if (source !== this.context.snapshot.source) this.sourceChanged(source);
    this.pending = { snapshot: { ...this.context.snapshot }, mode };
    this.evidence = undefined;
    this.context = { ...this.context, latestRunId: null };
    this.emit(); return true;
  }
  runtimeChanged(state: RuntimeState, runtimeEpoch: number) {
    if (this.disposed || !Number.isSafeInteger(runtimeEpoch) || runtimeEpoch < this.context.runtimeEpoch) return;
    if (this.pending && (state.status === "loading" || (state.status === "failed" && !state.runId))) {
      this.evidence = { ...this.pending, runId: state.runId, runtimeEpoch, state }; this.pending = undefined;
    } else if (this.evidence && state.runId === this.evidence.runId && ["loading", "running"].includes(this.evidence.state.status)) {
      this.evidence = { ...this.evidence, state, runtimeEpoch };
    } else return; // Ignore old, duplicate and terminal callbacks.
    this.context = { ...this.context, latestRunId: state.runId, runtimeEpoch }; this.emit();
  }
  dispose() { this.disposed = true; this.pending = undefined; }
}
