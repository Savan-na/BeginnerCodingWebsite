import type { ProblemDefinition } from "../../content/schema/problem";
import type { CandidateOperation, EditPlan, SourceSelection } from "./edit-plan";
import type { LatestRuntimeEvidence } from "./next-action";
import type { SemanticRecognition } from "./semantic";

export type ApplicablePlan = Extract<EditPlan, { edit: CandidateOperation }>;
export interface ApplicationContext { problem: ProblemDefinition; latestRuntime?: LatestRuntimeEvidence }
export interface EditorSnapshot { source: string; modelId: string; version: number; selection: SourceSelection }
export interface EditorTransaction { after: EditorSnapshot; rollback(): Promise<boolean>; release(): void }
export interface EditEditorPort {
  read(): EditorSnapshot;
  begin(before: EditorSnapshot, edit: CandidateOperation): EditorTransaction | null;
  undo(expected: EditorSnapshot): Promise<boolean>;
  observe(listener: (state: EditorSnapshot, undoing: boolean) => void): { dispose(): void };
}
export interface ApplicationAnalysis {
  prepare(source: string, context: ApplicationContext, selection?: SourceSelection): Promise<EditPlan>;
  recognise(source: string, context: ApplicationContext): Promise<SemanticRecognition>;
}
export type ApplicationFailure = "stale-plan" | "source-mismatch" | "invalid-range" | "acceptance-required" |
  "post-edit-validation-failed" | "editor-application-failed" | "already-applied" | "not-applicable" | "rollback-failed";
export type ApplicationResult =
  | { status: "applied"; applicationId: string; before: string; after: string; recognition: SemanticRecognition }
  | { status: "rejected"; reason: ApplicationFailure; message: string };
export type AssistanceEventKind = "next-step-requested" | "code-revealed" | "repair-accepted" | "edit-applied" | "edit-undone";
export interface AssistanceEvent {
  schemaVersion: 1; sequence: number; kind: AssistanceEventKind; problemId: string; contentVersion: number;
  stepId: string | null; referenceId: string | null; codeRevealing: boolean;
}
