import { z } from "zod";
import type { ProblemDefinition } from "./problem";
const boundaryRuleSchema = z.strictObject({
  schemaVersion: z.literal(1), version: z.literal(1),
  id: z.literal("off_by_one_boundary"), problemId: z.literal("collection_boundary_repair"),
  relatedSkillId: z.literal("detect_boundary_error"),
  evidencePredicate: z.literal("indexed-length-plus-one-v1"),
  remediationProblemIds: z.tuple([z.literal("collection_boundary_repair")]),
  explanation: z.string().trim().min(1),
});
/** One authored predicate, not a general exception-to-misconception classifier. */
export function validateBoundaryRule(input: unknown, problems: ProblemDefinition[], skillIds: string[]) {
  const rule = boundaryRuleSchema.parse(input);
  const problem = problems.find((p) => p.id === rule.problemId);
  if (!problem || !skillIds.includes(rule.relatedSkillId) ||
      problem.patternId !== "loop_boundary_debugging" ||
      !problem.misconceptionRuleIds?.includes(rule.id) ||
      !rule.remediationProblemIds.every((id) => problems.some((p) => p.id === id))) {
    throw new Error("Broken boundary misconception reference");
  }
  return rule;
}
