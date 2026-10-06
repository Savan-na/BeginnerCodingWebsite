import type { ProblemAssessment } from "./assessment";
import type { AttemptClassification } from "./attempt-classification";
import type { NextStepEvent } from "./next-step-flow";
import type { HintReveal } from "../../features/hints/evidence";
import type { TeachingErrorResult } from "./teaching-error";

/** Read-only local inspection for tests/audit. No evidence is rendered as a learner timeline. */
export interface LearnerEvidenceSnapshot {
  assessment: ProblemAssessment | null;
  classification: AttemptClassification | null;
  hints: readonly HintReveal[];
  nextSteps: readonly NextStepEvent[];
  teachingError: TeachingErrorResult | null;
}
export interface LearnerInspectionElement extends HTMLElement { readLearningEvidence(): LearnerEvidenceSnapshot }
