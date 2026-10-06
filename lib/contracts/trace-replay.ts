import type { ExecutionResult, TraceEvent } from "./runtime";

export const REPLAY_POLICY = "bounded-trace-replay-v1" as const;
export const REPLAY_INTERVAL_MS = 1500;
export interface TraceContext { attemptId: string; problemId: string; contentVersion: number; source: string; revision: number }
export interface ReplayTrace {
  policyVersion: typeof REPLAY_POLICY;
  context: TraceContext;
  runId: string;
  events: readonly TraceEvent[];
  truncated: boolean;
  outcome: ExecutionResult["status"];
}
export interface ReplayState {
  status: "idle" | "collecting" | "ready" | "empty" | "stale" | "unavailable";
  trace: ReplayTrace | null;
  index: number;
  playing: boolean;
  message: string;
}
export type TraceLineMapping = { status: "mapped"; source: string; line: number; text: string } | { status: "unsupported"; reason: string };
