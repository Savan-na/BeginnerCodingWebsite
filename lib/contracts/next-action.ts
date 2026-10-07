import type { ExecutionResult } from "./runtime";
import type { HintCategory } from "./learning";

/** Caller supplies only the latest result for this problem visit, never a searched history. */
export interface LatestRuntimeEvidence { problemId: string; contentVersion: number; result: ExecutionResult }
interface ProposalBase {
  schemaVersion: 1; selectorPolicyVersion: "read-only-next-action-v1";
  recognitionPolicyVersion: "addition-structural-v1" | "multiplication-structural-v1" | "loop-structural-v1" | "builtin-average-structural-v1";
  source: string; problemId: string; contentVersion: number; latestRunId: string | null;
  explanation: string; prerequisiteIds: string[]; evidenceIds: string[];
}
export type NextActionProposal = ProposalBase & (
  | { kind: "semantic"; status: "proposed"; confidence: "high"; stepId: string; futureChange: "insertion" | "completion" }
  | { kind: "syntax-recovery"; status: "proposed"; confidence: "high"; recoveryReason: "incomplete-syntax"; futureChange: "completion" }
  | { kind: "runtime-recovery"; status: "proposed"; confidence: "high"; recoveryReason: "matching-name-error" | "supported-boundary-overrun"; futureChange: "repair" }
  | { kind: "hint"; status: "fallback" | "unavailable"; confidence: "low"; hintId: string | null; category: HintCategory | null; futureChange: "none" }
  | { kind: "none"; status: "structurally-complete"; confidence: "high"; futureChange: "none" }
);
