export interface SourceRange { start: number; end: number; line: number; column: number }
export interface ParseDiagnostic extends SourceRange { kind: "error" | "missing"; message: string }
export interface CodeAnalysis {
  source: string;
  syntaxState: "empty" | "incomplete-or-invalid" | "parseable";
  diagnostics: ParseDiagnostic[];
  rootType: string;
  rootExpression: string;
  namedNodeCount: number;
}
// Analysis is syntax evidence only. Phase 2 recognisers must not infer success
// from parseability or exact source equality.
export interface SemanticAnalysis {
  source: string;
  recognisedStepIds: string[];
  recognisedConceptObjectiveIds: string[];
  confidence: "high" | "medium" | "low";
}
export interface AtomicEditPlan {
  sourceBefore: string;
  stepId: string;
  why: string;
  requiresRepairAcceptance: boolean;
  edits: Array<{ start: number; end: number; text: string }>;
}
