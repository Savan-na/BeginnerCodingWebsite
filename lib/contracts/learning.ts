export type HintCategory = "tools" | "variables" | "logic" | "pseudocode" | "structure";
export type AssistanceBand = "reference" | "reasoning" | "strong-scaffold" | "code-revealing";
export type CompletionKind = "Incomplete" | "Supported" | "Guided Independent" | "Independent";
export interface AssistanceEvidence {
  schemaVersion: 1;
  attemptId: string;
  contentVersion: number;
  category: HintCategory | "next-step";
  band: AssistanceBand;
  codeRevealing: boolean;
  applied: boolean;
  occurredAt: string;
}
export interface AssessmentResult {
  functional: "not-run" | "pass" | "fail";
  concept: "unverified" | "pass" | "missing";
  objectiveIds: string[];
}
// Contracts only in Phase 1: no attempt/evidence policy or persistence service.
