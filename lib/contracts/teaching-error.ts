import type { ExecutionMode, PythonError, RuntimeState } from "./runtime";
import type { ProblemDefinition } from "../../content/schema/problem";

export const TEACHING_ERROR_POLICY = "authored-python-error-v1" as const;
export interface TeachingSnapshot {
  workspaceId: string; attemptId: string; problemId: string; contentVersion: number;
  source: string; sourceRevision: number;
}
export interface TeachingContext { snapshot: TeachingSnapshot; latestRunId: string | null; runtimeEpoch: number }
export interface TeachingRuntimeEvidence {
  snapshot: TeachingSnapshot; runId: string | null; runtimeEpoch: number;
  mode: ExecutionMode; state: RuntimeState;
}
export type ErrorLocation = { status: "mapped"; line: number; sourceLine: string } |
  { status: "unsupported" | "unavailable"; line: null; reason: string };
export interface TeachingErrorResult {
  policyVersion: typeof TEACHING_ERROR_POLICY;
  status: "explained" | "unsupported" | "unavailable" | "stale";
  snapshot: TeachingSnapshot; evidenceSnapshot: TeachingSnapshot | null;
  runId: string | null; runtimeEpoch: number;
  exceptionType: string | null; rawMessage: string | null; rawError: PythonError | null;
  runtimeStatus: RuntimeState["status"] | null;
  executionMode: ExecutionMode | null;
  registryId: string | null; registryContentVersion: number | null;
  authoredExplanationId: string | null; explanation: string | null; reason: string;
  location: ErrorLocation;
  actions: { debugAvailable: boolean; hint: { id: string; category: ProblemDefinition["hints"][number]["category"] } | null };
  codeRevealing: false;
}
