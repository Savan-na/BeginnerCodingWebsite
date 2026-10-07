import type { RuntimeLimits, RuntimeState, PythonError } from "./runtime";
import type { SemanticRecognition } from "./semantic";

export const ASSESSMENT_POLICY = "addition-assessment-v1" as const;
/** Revision increases within one workspace, including undo/redo. No edit history is retained. */
export interface AssessmentSnapshot {
  workspaceId: string;
  sourceRevision: number;
  source: string;
  problemId: string;
  contentVersion: number;
  assessmentPolicyVersion: typeof ASSESSMENT_POLICY | "multiplication-assessment-v1" | "loop-assessment-v1" | "builtin-average-assessment-v1";
}
export interface RuntimeAssessmentEvidence {
  snapshot: AssessmentSnapshot;
  runId: string | null;
  limits: Readonly<RuntimeLimits>;
  state: RuntimeState;
}
export interface ConceptAssessmentEvidence {
  snapshot: AssessmentSnapshot;
  recognition: SemanticRecognition | null;
}
export interface FunctionalAssessment {
  snapshot: AssessmentSnapshot;
  status: "pass" | "fail" | "not-run" | "stale" | "unavailable";
  testId: string | null;
  comparison: "exact";
  expectedStdout: string | null;
  observedStdout: string | null;
  observedStderr: string | null;
  runId: string | null;
  evidenceSnapshot: AssessmentSnapshot | null;
  error: PythonError | null;
  reason: string;
}
export interface ConceptAssessment {
  snapshot: AssessmentSnapshot;
  status: "pass" | "fail" | "uncertain" | "unavailable";
  requiredObjectiveIds: string[];
  satisfiedObjectiveIds: string[];
  missingObjectiveIds: string[];
  uncertainObjectiveIds: string[];
  evidenceIds: string[];
  recognitionPolicyVersion: string | null;
  reason: string;
}
/** These dimensions deliberately have no aggregate correctness/completion flag. */
export interface ProblemAssessment { functional: FunctionalAssessment; concept: ConceptAssessment }
