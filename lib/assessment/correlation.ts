import { ASSESSMENT_POLICY, type AssessmentSnapshot } from "../contracts/assessment";

export function sameAssessmentSnapshot(a: AssessmentSnapshot, b: AssessmentSnapshot): boolean {
  return [ASSESSMENT_POLICY, "multiplication-assessment-v1", "loop-assessment-v1", "builtin-average-assessment-v1"].includes(a.assessmentPolicyVersion) && a.assessmentPolicyVersion === b.assessmentPolicyVersion &&
    a.workspaceId === b.workspaceId && a.sourceRevision === b.sourceRevision && a.source === b.source &&
    a.problemId === b.problemId && a.contentVersion === b.contentVersion;
}
