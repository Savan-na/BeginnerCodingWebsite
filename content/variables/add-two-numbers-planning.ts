// Versioned authoring defaults for one-action planning; not a reference solution.
export const additionPlanning = {
  schemaVersion: 1, policyVersion: "addition-planning-v1", problemId: "add_two_numbers", contentVersion: 1,
  inputs: [
    { stepId: "add_step_first", defaultName: "first_number", value: 5 },
    { stepId: "add_step_second", defaultName: "second_number", value: 10 },
  ],
  storageStepId: "add_step_sum", outputStepId: "add_step_output", resultName: "result",
} as const;
