import type { AssessmentSnapshot, ProblemAssessment } from "./assessment";
import type { AssistanceBand, HintCategory } from "./learning";

export const CLASSIFICATION_POLICY = "attempt-assistance-v1" as const;
export interface AttemptIdentity { attemptId: string; problemId: string; contentVersion: number }
export interface AttemptContext extends AttemptIdentity { snapshot: AssessmentSnapshot; latestRunId: string | null }
export interface AttemptAssessment extends AttemptIdentity { assessment: ProblemAssessment }
export interface RevealingRequest { kind: "next-step" | "hint"; requestId: string }
export interface HintSummary {
  eventId: string; hintId: string; category: HintCategory; strength: number; band: AssistanceBand; codeRevealing: boolean;
}
export interface AttemptClassification extends AttemptIdentity {
  policyVersion: typeof CLASSIFICATION_POLICY;
  status: "incomplete" | "independent" | "guided-independent" | "supported";
  functionalStatus: ProblemAssessment["functional"]["status"] | null;
  conceptStatus: ProblemAssessment["concept"]["status"] | null;
  revealingRequestCount: number;
  revealingRequests: RevealingRequest[];
  hints: HintSummary[];
  nonRevealingHints: HintSummary[];
  snapshot: AssessmentSnapshot;
  runId: string | null;
  assessmentCurrent: boolean;
  reason: string;
  rematchMayBeNeeded: boolean;
}
