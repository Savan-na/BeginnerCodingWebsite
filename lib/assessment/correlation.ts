import { ASSESSMENT_POLICY, type AssessmentSnapshot } from "../contracts/assessment";

export function sameAssessmentSnapshot(a: AssessmentSnapshot, b: AssessmentSnapshot): boolean {
  return a.assessmentPolicyVersion === ASSESSMENT_POLICY && b.assessmentPolicyVersion === ASSESSMENT_POLICY &&
    a.workspaceId === b.workspaceId && a.sourceRevision === b.sourceRevision && a.source === b.source &&
    a.problemId === b.problemId && a.contentVersion === b.contentVersion;
}
