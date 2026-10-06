import type { ProblemDefinition } from "../../content/schema/problem";
import type { AdditionAssessmentProfile } from "../../content/schema/addition-assessment";
import { ASSESSMENT_POLICY, type AssessmentSnapshot, type ConceptAssessmentEvidence, type ProblemAssessment, type RuntimeAssessmentEvidence } from "../../lib/contracts/assessment";
import type { RuntimeState } from "../../lib/contracts/runtime";
import type { SemanticRecognition } from "../../lib/contracts/semantic";
import { assessProblem } from "../../lib/assessment/assess";
import { sameAssessmentSnapshot } from "../../lib/assessment/correlation";
import { parsePythonStructure } from "../../lib/parser/python-parser";
import { recogniseProblem } from "../../lib/step-engine/recognise";
import { RUNTIME_LIMITS } from "../runtime/limits";

type Analyse = (source: string, problem: ProblemDefinition) => Promise<SemanticRecognition>;
const analyse: Analyse = async (source, problem) => recogniseProblem(await parsePythonStructure(source), problem);

/** In-memory evidence coordinator. No editor access, assistance input, persistence or source mutation. */
export class AssessmentSession {
  private snapshot: AssessmentSnapshot;
  private recognition?: ConceptAssessmentEvidence;
  private runtime?: RuntimeAssessmentEvidence;
  private pendingRun?: AssessmentSnapshot;
  private timer?: ReturnType<typeof setTimeout>;
  private disposed = false;

  constructor(private readonly problem: ProblemDefinition, private readonly profile: AdditionAssessmentProfile,
    source: string, workspaceId: string, private readonly publish: (value: ProblemAssessment) => void,
    private readonly analyseSource: Analyse = analyse) {
    this.snapshot = { source, sourceRevision: 0, workspaceId, problemId: problem.id, contentVersion: problem.version, assessmentPolicyVersion: ASSESSMENT_POLICY };
  }
  start() { this.emit(); this.refreshRecognition(); }
  sourceSnapshot(): AssessmentSnapshot { return { ...this.snapshot }; }
  latestRunId(): string | null { return this.runtime?.runId ?? null; }
  current(): ProblemAssessment { return assessProblem(this.snapshot, this.problem, this.profile, this.runtime, this.recognition); }
  private emit() { if (!this.disposed) this.publish(this.current()); }

  sourceChanged(source: string) {
    if (this.disposed) return;
    this.snapshot = { ...this.snapshot, source, sourceRevision: this.snapshot.sourceRevision + 1 };
    this.recognition = undefined;
    this.emit(); // Remove historical success immediately, before asynchronous parsing.
    this.refreshRecognition();
  }
  private refreshRecognition() {
    clearTimeout(this.timer);
    const snapshot = this.snapshot;
    this.timer = setTimeout(() => {
      void this.analyseSource(snapshot.source, this.problem).then((recognition) => {
        if (!this.disposed && sameAssessmentSnapshot(this.snapshot, snapshot)) {
          this.recognition = { snapshot, recognition }; this.emit();
        }
      }).catch(() => {
        if (!this.disposed && sameAssessmentSnapshot(this.snapshot, snapshot)) {
          this.recognition = { snapshot, recognition: null }; this.emit();
        }
      });
    }, 150);
  }
  /** Must precede the worker client's synchronous loading publication. */
  captureRun(source: string): boolean {
    if (this.disposed || this.pendingRun || this.runtime?.state.status === "loading" || this.runtime?.state.status === "running") return false;
    if (source !== this.snapshot.source) this.sourceChanged(source);
    this.pendingRun = { ...this.snapshot };
    return true;
  }
  runtimeChanged(state: RuntimeState) {
    if (this.disposed) return;
    if (this.pendingRun && (state.status === "loading" || (state.status === "failed" && state.runId === null))) {
      this.runtime = { snapshot: this.pendingRun, runId: state.runId, limits: RUNTIME_LIMITS, state };
      this.pendingRun = undefined;
    } else if (this.runtime && state.runId === this.runtime.runId &&
        (this.runtime.state.status === "loading" || this.runtime.state.status === "running")) {
      this.runtime = { ...this.runtime, state };
    } else return; // Late/duplicate results cannot replace a newer or terminal Run.
    this.emit();
  }
  dispose() { this.disposed = true; clearTimeout(this.timer); this.pendingRun = undefined; }
}
