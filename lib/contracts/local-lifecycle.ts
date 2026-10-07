import type { LocalAttemptRecord } from "./local-attempt";
import type { ProblemAssessment } from "./assessment";
import type { AttemptClassification } from "./attempt-classification";

export const LOCAL_LIFECYCLE_POLICY = "local-attempt-lifecycle-v1" as const;
/** Descriptive historical findings only. Never accepted by assessment/Step Engine. */
export interface HistoricalFinding {
  attemptId: string; source: string; capturedAt: string;
  assessmentPolicyVersion: "addition-assessment-v1" | "multiplication-assessment-v1" | "loop-assessment-v1" | "builtin-average-assessment-v1";
  classificationPolicyVersion: "attempt-assistance-v1";
  functionalStatus: ProblemAssessment["functional"]["status"];
  conceptStatus: ProblemAssessment["concept"]["status"];
  completionKind: AttemptClassification["status"];
  revealingRequestCount: number; runId: string | null;
}
export interface ResetSnapshot { occurredAt: string; record: LocalAttemptRecord; finding: HistoricalFinding | null }
export interface LocalAttemptMetadata {
  schemaVersion: 1; kind: "attempt-metadata"; attemptId: string; problemId: string; contentVersion: number;
  resets: ResetSnapshot[];
}
export interface HistoricalAttempt {
  schemaVersion: 1; kind: "ended-attempt"; lifecyclePolicyVersion: typeof LOCAL_LIFECYCLE_POLICY;
  endedAt: string; endReason: "started-new-attempt"; record: LocalAttemptRecord;
  finding: HistoricalFinding | null; resets: ResetSnapshot[];
}
export interface LocalLifecycleStore {
  entries(): Promise<Array<{ key: IDBValidKey; value: unknown }>>;
  replace(previous: LocalAttemptRecord, expectedRevision: number | null, next: LocalAttemptRecord, history: HistoricalAttempt): Promise<"saved" | "conflict">;
  clearAndCreate(next: LocalAttemptRecord): Promise<void>;
}
export interface LocalLearningExport {
  exportVersion: 1; lifecyclePolicyVersion: typeof LOCAL_LIFECYCLE_POLICY; exportedAt: string;
  scope: "this-browser-local-learning-data";
  current: LocalAttemptRecord[]; history: HistoricalAttempt[]; metadata: LocalAttemptMetadata[];
  memoryDraft: { storage: "memory-only"; record: LocalAttemptRecord; metadata: LocalAttemptMetadata } | null;
  memoryHistory: HistoricalAttempt[]; omittedUnsupportedRecords: number; storageAvailable: boolean;
}
export type LifecycleResult = { kind: "restored"; record: LocalAttemptRecord } | { kind: "failed"; message: string };
export const historyKey = (attemptId: string) => `history:${attemptId}`;
export const metadataKey = (attemptId: string) => `metadata:${attemptId}`;
