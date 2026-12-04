import type { HintReveal } from "../../features/hints/evidence";
import type { NextStepEvent } from "./next-step-flow";
import type { LocalAttemptMetadata, LocalLifecycleStore } from "./local-lifecycle";
import type { ScaffoldLevel } from "./learning-evidence";

export const LOCAL_SCHEMA_VERSION = 1;
export const LOCAL_DATABASE = "beginner-coding-local-v1";
export const LOCAL_STORE = "attempts";
/** Continuity only: no assessment, worker, recognition, plan, consent or undo receipt. */
export interface LocalAttemptRecord {
  schemaVersion: 1; classificationPolicyVersion: "attempt-assistance-v1";
  attemptId: string; problemId: string; contentVersion: number;
  startedAt: string; updatedAt: string; revision: number; sourceRevision: number;
  source: string; hints: HintReveal[]; nextSteps: NextStepEvent[];
  /** Present only for attempts opened after scaffold selection was connected. Older attempts were guided. */
  scaffoldLevelStart?: ScaffoldLevel;
  scaffoldPolicyVersion?: "evidence-scaffold-v1";
}
export interface LocalAttemptStore {
  read(problemId: string): Promise<unknown | null>;
  save(record: LocalAttemptRecord, expectedRevision: number | null, metadata?: LocalAttemptMetadata): Promise<"saved" | "conflict">;
  lifecycle?: LocalLifecycleStore;
  close(): void;
}
export type LocalSaveState = "loading" | "pending" | "saved" | "unavailable" | "incompatible" | "invalid" | "conflict" | "paused";
export interface LocalSaveStatus { state: LocalSaveState; message: string }
