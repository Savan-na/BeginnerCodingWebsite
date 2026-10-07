import type { SourceRange } from "./analysis";

/** Offsets are UTF-16 code units into the exact source; end is exclusive. */
export interface SyntaxNode {
  type: string; named: boolean; field: string | null; range: SourceRange;
  hasError: boolean; missing: boolean; children: SyntaxNode[];
}
export interface SyntaxSnapshot { source: string; root: SyntaxNode }
export type RecognitionStatus = "completed" | "incomplete" | "uncertain" | "absent";
export interface SemanticEvidence {
  id: string; nodeType: string; range: SourceRange; dependencyIds: string[]; reason: string;
}
export interface ActionRecognition {
  status: RecognitionStatus; confidence: "high" | "low"; reason: string; evidence: SemanticEvidence[];
}
export interface StepRecognition extends ActionRecognition {
  stepId: string; recogniserId: string; prerequisiteIds: string[]; prerequisitesSatisfied: boolean;
}
export interface SemanticRecognition {
  schemaVersion: 1; policyVersion: "addition-structural-v1" | "multiplication-structural-v1" | "loop-structural-v1" | "builtin-average-structural-v1"; problemId: string; contentVersion: number;
  source: string; syntaxBlocked: boolean;
  issues: Array<{ kind: "syntax" | "unsupported" | "dependency" | "ambiguous"; reason: string; range?: SourceRange }>;
  steps: StepRecognition[];
  actions: { calculation: ActionRecognition; storage: ActionRecognition; output: ActionRecognition };
  recognisedStepIds: string[];
  boundaryEvidence?: { kind: "extra" | "safe"; collectionName:string; indexName:string; values:number[]; stopRange:SourceRange; bodyRange:SourceRange; loopRange:SourceRange; expectedPrefix:string };
  // Semantic evidence only: no functional verdict, completion label or edit plan.
}
