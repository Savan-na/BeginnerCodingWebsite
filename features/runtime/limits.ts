import type { RuntimeLimits } from "../../lib/contracts/runtime";
export const RUNTIME_LIMITS: Readonly<RuntimeLimits> = Object.freeze({
  timeoutMs: 5_000, outputBytes: 64 * 1024, sourceBytes: 50 * 1024,
  traceEvents: 10_000, valueDepth: 2,
});
export const INITIALISATION_TIMEOUT_MS = 60_000;
