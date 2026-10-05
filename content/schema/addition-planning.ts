import { z } from "zod";
import type { ProblemDefinition } from "./problem";

const identifier = z.string().regex(/^[a-z][a-z0-9_]*$/);
const schema = z.strictObject({
  schemaVersion: z.literal(1), policyVersion: z.literal("addition-planning-v1"),
  problemId: z.string(), contentVersion: z.number().int().positive(),
  inputs: z.tuple([
    z.strictObject({ stepId: z.string(), defaultName: identifier, value: z.number().finite() }),
    z.strictObject({ stepId: z.string(), defaultName: identifier, value: z.number().finite() }),
  ]),
  storageStepId: z.string(), outputStepId: z.string(), resultName: identifier,
});

/** Scoped to the approved fixed two-number objective, never a whole-file answer. */
export function validateAdditionPlanning(input: unknown, problem: ProblemDefinition) {
  const profile = schema.parse(input);
  const ids = [...profile.inputs.map((i) => i.stepId), profile.storageStepId, profile.outputStepId];
  const names = [...profile.inputs.map((i) => i.defaultName), profile.resultName];
  const expectedRecognisers = ["numeric_input_assignment", "numeric_input_assignment", "stored_input_sum", "print_stored_result"];
  if (profile.problemId !== problem.id || profile.contentVersion !== problem.version || problem.execution.mode !== "fixed_script" ||
      new Set(ids).size !== 4 || ids.some((id, index) => problem.steps.find((s) => s.id === id)?.recogniserId !== expectedRecognisers[index]) ||
      new Set(names).size !== 3 || names.some((name) => ["print", "__builtins__"].includes(name)) || profile.inputs[0].value === profile.inputs[1].value) {
    throw new Error("Invalid addition planning references, names, or fixed-input contract");
  }
  // This scoped profile implements the existing learner-visible 5/10 -> 15 contract.
  // A different dataset requires a separately reviewed profile/contract version.
  if (profile.inputs[0].value !== 5 || profile.inputs[1].value !== 10 ||
      !problem.functionalTests.some((test) => test.expectedStdout === "15\n")) throw new Error("Planning values contradict the approved fixed dataset");
  return profile;
}
