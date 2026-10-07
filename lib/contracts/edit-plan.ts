import type { ProblemDefinition } from "../../content/schema/problem";
import type { SemanticRecognition, SyntaxSnapshot } from "./semantic";
import type { LatestRuntimeEvidence, NextActionProposal } from "./next-action";
import type { HintCategory } from "./learning";

export interface SourceSelection { source: string; start: number; end: number }
export interface PlanningInput {
  source: string; problem: ProblemDefinition; recognition: SemanticRecognition; proposal: NextActionProposal;
  latestRuntime?: LatestRuntimeEvidence; selection?: SourceSelection;
}
export type StructuralParser = (source: string) => Promise<SyntaxSnapshot>;
export interface CandidateOperation { start: number; end: number; text: string }
interface PlanBase {
  schemaVersion: 1; plannerPolicyVersion: "safe-edit-planner-v1"; authoringPolicyVersion: "addition-planning-v1" | "multiplication-planning-v1" | "loop-planning-v1" | "builtin-average-planning-v1";
  recognitionPolicyVersion: "addition-structural-v1" | "multiplication-structural-v1" | "loop-structural-v1" | "builtin-average-structural-v1"; selectorPolicyVersion: "read-only-next-action-v1";
  source: string; problemId: string; contentVersion: number; latestRunId: string | null;
  selection: SourceSelection | null; proposal: NextActionProposal; reason: string;
}
export type EditPlan = PlanBase & (
  | { kind: "candidate-edit" | "repair-proposal"; stepId: string; edit: CandidateOperation;
      prerequisiteIds: string[]; evidenceIds: string[]; requiresAcceptance: boolean;
      expectedEffect: "complete-selected-semantic-step";
      validation: { syntax: "parseable"; advancedStepIds: [string]; preservedStepIds: string[] } }
  | { kind: "hint-fallback"; hintId: string | null; category: HintCategory | null }
  | { kind: "no-edit" }
);
