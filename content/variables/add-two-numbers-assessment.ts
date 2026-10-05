import type { AdditionAssessmentProfile } from "../schema/addition-assessment";

export const additionAssessment: AdditionAssessmentProfile = {
  schemaVersion: 1, policyVersion: "addition-assessment-v1",
  problemId: "add_two_numbers", contentVersion: 1,
  functionalTestId: "add_test_stdout", outputComparison: "exact",
  objectiveId: "add_objective_stored_sum", recognitionPolicyVersion: "addition-structural-v1",
  inputStepIds: ["add_step_first", "add_step_second"], storageStepId: "add_step_sum", outputStepId: "add_step_output",
};
