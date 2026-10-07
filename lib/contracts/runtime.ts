export const PROTOCOL_VERSION = 1 as const;
export type RuntimeStatus = "idle" | "loading" | "running" | "finished" | "stopped" | "failed" | "timeout" | "output_limit";
export type ExecutionMode = "run" | "trace";
export interface RuntimeLimits { timeoutMs: number; outputBytes: number; sourceBytes: number; traceEvents: number; valueDepth: number }
export interface PythonError { type: string; message: string; traceback: string; line: number | null }
export interface TraceValue { kind: string; display: string }
export interface TraceEvent { event: "line" | "call" | "return" | "exception"; line: number; locals: Record<string, TraceValue>; stdoutCodePointEnd?: number }
export interface ExecutionResult {
  runId: string;
  source: string;
  mode: ExecutionMode;
  status: "finished" | "failed" | "output_limit";
  stdout: string;
  stderr: string;
  error: PythonError | null;
  trace: TraceEvent[];
  traceTruncated: boolean;
  /** Additive capture extension. Absent on legacy results and ordinary Run. */
  stdoutCaptureVersion?: 1;
}
export type WorkerRequest =
  | { v: 1; type: "initialise"; requestId: string }
  | { v: 1; type: "execute"; requestId: string; runId: string; source: string; mode: ExecutionMode; limits: RuntimeLimits };
export type WorkerResponse =
  | { v: 1; type: "ready"; requestId: string }
  | { v: 1; type: "result"; requestId: string; runId: string; result: ExecutionResult }
  | { v: 1; type: "error"; requestId: string; runId?: string; category: "initialisation" | "worker"; message: string };
export interface RuntimeState {
  status: RuntimeStatus;
  runId: string | null;
  result: ExecutionResult | null;
  message: string;
}
