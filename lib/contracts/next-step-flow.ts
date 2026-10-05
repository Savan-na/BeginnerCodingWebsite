import type { ApplicationContext, EditEditorPort, EditorSnapshot } from "./edit-application";
import type { ApplicablePlan } from "./edit-application";
import type { SourceRange } from "./analysis";
import type { CandidateOperation } from "./edit-plan";

export interface FlowContext extends ApplicationContext { runtimeEpoch: number }
export interface HistorySnapshot extends EditorSnapshot { undoVersion: number }
export interface LearnerEditorPort extends EditEditorPort {
  read(): HistorySnapshot;
  observeHistory(listener: (before: HistorySnapshot, after: HistorySnapshot, undo: boolean, redo: boolean) => void): { dispose(): void };
}
export interface StepHighlight { source: string; stepId: string; ranges: SourceRange[] }
export type NextStepEventKind = "next_step_requested" | "proposal_resolved" | "code_revealed" | "next_step_applied" |
  "repair_accepted" | "repair_cancelled" | "next_step_undone" | "next_step_redone" | "application_rejected";
export interface NextStepEvent {
  schemaVersion: 1; sequence: number; attemptId: string; requestId: string; occurredAt: string;
  problemId: string; contentVersion: number; kind: NextStepEventKind; stepId: string | null;
  codeRevealing: boolean; resolution?: "semantic" | "repair" | "hint" | "none"; reason?: string;
  /** Meaningful assistance snapshots only; never a per-keystroke history. */
  sourceSnapshot?: string; resultSnapshot?: string; edit?: CandidateOperation;
}
export interface NextStepState {
  busy: boolean; message: string; canUndo: boolean;
  repair: { plan: ApplicablePlan; revealId: string; requestId: string; stale: boolean } | null;
  why: { stepId: string; reason: string; requestId: string } | null;
  highlight: StepHighlight | null;
}
