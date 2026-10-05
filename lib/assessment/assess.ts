import type { ProblemDefinition } from "../../content/schema/problem";
import { validateAdditionAssessment, type AdditionAssessmentProfile } from "../../content/schema/addition-assessment";
import { ASSESSMENT_POLICY, type AssessmentSnapshot, type ConceptAssessmentEvidence, type ProblemAssessment, type RuntimeAssessmentEvidence } from "../contracts/assessment";
import { assessFunctional } from "./functional";
import { assessConcept } from "./concept";

export function assessProblem(snapshot: AssessmentSnapshot, problem: ProblemDefinition, profileInput: AdditionAssessmentProfile,
  runtime?: RuntimeAssessmentEvidence, recognition?: ConceptAssessmentEvidence): ProblemAssessment {
  let profile: AdditionAssessmentProfile;
  try {
    profile = validateAdditionAssessment(profileInput, problem);
    if (snapshot.problemId !== problem.id || snapshot.contentVersion !== problem.version || snapshot.assessmentPolicyVersion !== ASSESSMENT_POLICY ||
        !snapshot.workspaceId || !Number.isSafeInteger(snapshot.sourceRevision) || snapshot.sourceRevision < 0) throw new Error("Invalid current correlation");
  } catch {
    const reason = "Assessment is unavailable for this problem or policy version. Your source is preserved.";
    const ids = problem.conceptObjectives.filter((o) => o.required).map((o) => o.id);
    return {
      functional: { snapshot, status: "unavailable", testId: null, comparison: "exact", expectedStdout: null, observedStdout: null, observedStderr: null, runId: null, evidenceSnapshot: null, error: null, reason },
      concept: { snapshot, status: "unavailable", requiredObjectiveIds: ids, satisfiedObjectiveIds: [], missingObjectiveIds: [], uncertainObjectiveIds: ids, evidenceIds: [], recognitionPolicyVersion: null, reason },
    };
  }
  return { functional: assessFunctional(snapshot, problem, profile, runtime), concept: assessConcept(snapshot, problem, profile, recognition) };
}
