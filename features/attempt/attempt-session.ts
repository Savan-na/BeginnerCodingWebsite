import type { HintReveal } from "../hints/evidence";
import type { NextStepEvent } from "../../lib/contracts/next-step-flow";
import type { AssessmentSnapshot, ProblemAssessment } from "../../lib/contracts/assessment";
import type { AttemptClassification, AttemptContext, AttemptIdentity } from "../../lib/contracts/attempt-classification";
import { classifyAttempt } from "../../lib/evidence/classify-attempt";

/** Retains append-only event copies for this mounted attempt; no editor/runtime control. */
export class AttemptSession {
  private hints: HintReveal[] = [];
  private steps: NextStepEvent[] = [];
  private seenHints = new Set<string>();
  private seenSteps = new Set<string>();
  private context?: AttemptContext;
  private assessment?: ProblemAssessment;
  private disposed = false;
  constructor(private readonly identity: AttemptIdentity, private readonly publish: (value: AttemptClassification) => void) {}
  assessmentChanged(assessment: ProblemAssessment, snapshot: AssessmentSnapshot, latestRunId: string | null) {
    if (this.disposed) return;
    this.context = { ...this.identity, snapshot: { ...snapshot }, latestRunId };
    this.assessment = assessment; this.emit();
  }
  hintsReceived(events: readonly HintReveal[]) {
    if (this.disposed) return;
    for (const event of events) {
      const key = JSON.stringify(event);
      if (!this.seenHints.has(key)) { this.seenHints.add(key); this.hints.push(structuredClone(event)); }
    }
    this.emit();
  }
  nextStepsReceived(events: readonly NextStepEvent[]) {
    if (this.disposed) return;
    for (const event of events) {
      const key = JSON.stringify(event);
      if (!this.seenSteps.has(key)) { this.seenSteps.add(key); this.steps.push(structuredClone(event)); }
    }
    this.emit();
  }
  private emit() {
    if (!this.disposed && this.context && this.assessment) this.publish(classifyAttempt(this.context,
      { ...this.identity, assessment: this.assessment }, this.hints, this.steps));
  }
  dispose() { this.disposed = true; }
}
