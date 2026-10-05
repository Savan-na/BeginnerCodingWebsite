import { z } from "zod";
import type { ProblemDefinition } from "./problem";

const schema = z.strictObject({
  schemaVersion: z.literal(1), policyVersion: z.literal("addition-assessment-v1"),
  problemId: z.string(), contentVersion: z.number().int().positive(),
  functionalTestId: z.string(), outputComparison: z.literal("exact"),
  objectiveId: z.string(), recognitionPolicyVersion: z.literal("addition-structural-v1"),
  inputStepIds: z.tuple([z.string(), z.string()]), storageStepId: z.string(), outputStepId: z.string(),
});
export type AdditionAssessmentProfile = z.infer<typeof schema>;

/** Versioned interpretation of existing authored contracts, not a second problem definition. */
export function validateAdditionAssessment(input: unknown, problem: ProblemDefinition): AdditionAssessmentProfile {
  const profile = schema.parse(input);
  const ids = [...profile.inputStepIds, profile.storageStepId, profile.outputStepId];
  const recognisers = ["numeric_input_assignment", "numeric_input_assignment", "stored_input_sum", "print_stored_result"];
  const steps = ids.map((id) => problem.steps.find((step) => step.id === id));
  const test = problem.functionalTests.find((test) => test.id === profile.functionalTestId);
  const required = problem.conceptObjectives.filter((objective) => objective.required);
  if (problem.id !== profile.problemId || problem.version !== profile.contentVersion || problem.patternId !== "combine_store_display" ||
      problem.execution.mode !== "fixed_script" || problem.steps.length !== 4 || new Set(ids).size !== 4 ||
      steps.some((step, i) => step?.recogniserId !== recognisers[i]) ||
      steps.slice(0, 2).some((step) => step!.prerequisiteIds.length !== 0) ||
      steps[2]!.prerequisiteIds.length !== 2 || !profile.inputStepIds.every((id) => steps[2]!.prerequisiteIds.includes(id)) ||
      steps[3]!.prerequisiteIds.length !== 1 || steps[3]!.prerequisiteIds[0] !== profile.storageStepId ||
      !steps[2]!.objectiveIds.includes(profile.objectiveId) || required.length !== 1 || required[0].id !== profile.objectiveId ||
      required[0].recogniserId !== "stored_input_sum" || problem.functionalTests.length !== 1 ||
      test?.mode !== "fixed_script" || test.expectedStdout !== "15\n" || test.timeoutMs !== 5000) {
    throw new Error("Assessment profile does not match the approved fixed-output and stored-result contracts");
  }
  return profile;
}
