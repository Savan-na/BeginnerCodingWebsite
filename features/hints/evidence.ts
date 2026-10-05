import type { ProblemDefinition } from "../../content/schema/problem";
import type { AssistanceEvidence } from "../../lib/contracts/learning";

export type HintDefinition = ProblemDefinition["hints"][number];
export interface HintReveal extends AssistanceEvidence {
  id: string; problemId: string; hintId: string; strength: number; event: "hint_revealed";
}
// Pure evidence construction: neither source nor an editor handle is accepted.
export function recordHintReveal(problem: ProblemDefinition, hint: HintDefinition, attemptId: string, id: string, occurredAt: string): HintReveal {
  return { schemaVersion: 1, event: "hint_revealed", id, attemptId, problemId: problem.id, contentVersion: problem.version,
    hintId: hint.id, category: hint.category, strength: hint.strength, band: hint.band, codeRevealing: hint.codeRevealing,
    applied: false, occurredAt };
}
export const hintLabels = { tools: "Python tools", variables: "Variables needed", logic: "Programming logic", pseudocode: "Pseudocode", structure: "Code structure" } as const;
