import type { ProblemDefinition } from "../../content/schema/problem";
import type { SemanticRecognition } from "../contracts/semantic";

/**
 * Presentation only (decision 0006, D4). It derives which authored plan nodes have a
 * high-confidence completed recognition in the exact current source. This is not a
 * correctness, assessment, completion or mastery claim. Any doubt shows nothing.
 */
export interface PlanProgress {
  /** Authored logic node IDs whose linked steps are all completed with high confidence. */
  completedLogicNodeIds: string[];
  /** The earliest authored step not yet recognised, or null when unknown or all recognised. */
  suggestedStepId: string | null;
  /** True only when every authored step is recognised with high confidence. */
  allRecognised: boolean;
}

export const unknownPlanProgress: PlanProgress = { completedLogicNodeIds: [], suggestedStepId: null, allRecognised: false };

export function planProgress(problem: ProblemDefinition, recognition: SemanticRecognition | null, currentSource: string): PlanProgress {
  if (!recognition || recognition.source !== currentSource || recognition.problemId !== problem.id || recognition.contentVersion !== problem.version) return unknownPlanProgress;
  // Syntax or unsupported forms make structural recognition unreliable for display.
  if (recognition.syntaxBlocked || recognition.issues.some((issue) => issue.kind === "syntax" || issue.kind === "unsupported" || issue.kind === "ambiguous")) return unknownPlanProgress;
  const completed = new Set(recognition.steps.filter((step) => step.status === "completed" && step.confidence === "high").map((step) => step.stepId));
  const completedLogicNodeIds = problem.logicNodes.map((node) => node.id).filter((logicId) => {
    const stepIds = new Set(problem.mappings.filter((mapping) => mapping.logicNodeIds.includes(logicId)).flatMap((mapping) => mapping.stepIds));
    return stepIds.size > 0 && [...stepIds].every((id) => completed.has(id));
  });
  const allRecognised = problem.steps.length > 0 && problem.steps.every((step) => completed.has(step.id));
  const suggested = allRecognised ? null : problem.steps.find((step) => !completed.has(step.id)) ?? null;
  return { completedLogicNodeIds, suggestedStepId: suggested?.id ?? null, allRecognised };
}
