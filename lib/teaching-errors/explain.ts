import type { ProblemDefinition } from "../../content/schema/problem";
import { pythonTeachingErrors } from "../../content/python/teaching-errors";
import { validateTeachingErrorRegistry, type TeachingErrorRegistry } from "../../content/schema/teaching-error";
import { TEACHING_ERROR_POLICY, type ErrorLocation, type TeachingContext, type TeachingErrorResult, type TeachingRuntimeEvidence, type TeachingSnapshot } from "../contracts/teaching-error";
import type { PythonError } from "../contracts/runtime";

export function sameTeachingSnapshot(a: TeachingSnapshot, b: TeachingSnapshot) {
  return a.workspaceId === b.workspaceId && a.attemptId === b.attemptId && a.problemId === b.problemId && a.contentVersion === b.contentVersion && a.source === b.source && a.sourceRevision === b.sourceRevision;
}
export function isTeachingResultCurrent(result: TeachingErrorResult, current: TeachingContext) {
  return result.policyVersion === TEACHING_ERROR_POLICY && (result.status === "explained" || result.status === "unsupported") &&
    sameTeachingSnapshot(result.snapshot, current.snapshot) && !!result.evidenceSnapshot && sameTeachingSnapshot(result.evidenceSnapshot, current.snapshot) &&
    !!result.runId && result.runId === current.latestRunId && result.runtimeEpoch === current.runtimeEpoch;
}
export function errorLocation(source: string, line: number | null): ErrorLocation {
  if (line === null) return { status: "unavailable", line: null, reason: "Python did not provide a source line." };
  const lines = source.split(/\r\n|\n|\r/);
  if (!Number.isSafeInteger(line) || line < 1 || line > lines.length || !lines[line - 1].trim()) return { status: "unsupported", line: null, reason: "Python's reported line cannot be mapped safely to this source." };
  return { status: "mapped", line, sourceLine: lines[line - 1] };
}
function structuredError(value: unknown): value is PythonError {
  if (!value || typeof value !== "object") return false;
  const error = value as Partial<PythonError>;
  // Python slices count Unicode code points; UTF-16 length would reject valid astral-character messages.
  return typeof error.type === "string" && !!error.type.trim() &&
    typeof error.message === "string" && [...error.message].length <= 2048 && typeof error.traceback === "string" && !!error.traceback.trim() && [...error.traceback].length <= 8192 &&
    (error.line === null || typeof error.line === "number");
}
/** Technical type lookup only: never regex-diagnoses console text, repairs code or calculates a misconception. */
export function explainTeachingError(current: TeachingContext, problem: ProblemDefinition, evidence?: TeachingRuntimeEvidence,
  registryInput: TeachingErrorRegistry = pythonTeachingErrors): TeachingErrorResult {
  const base: TeachingErrorResult = {
    policyVersion: TEACHING_ERROR_POLICY, status: "unavailable", snapshot: { ...current.snapshot }, evidenceSnapshot: evidence ? { ...evidence.snapshot } : null,
    runId: evidence?.runId ?? null, runtimeEpoch: current.runtimeEpoch, runtimeStatus: evidence?.state.status ?? null, executionMode: evidence?.mode ?? null,
    exceptionType: null, rawMessage: null, rawError: null, registryId: null, registryContentVersion: null, authoredExplanationId: null, explanation: null,
    reason: "A current normal Run has not reported a supported Python error.", location: { status: "unavailable", line: null, reason: "No current error location." }, actions: { debugAvailable: false, hint: null }, codeRevealing: false,
  };
  const unavailable = (reason: string) => ({ ...base, reason });
  const snapshot = current.snapshot;
  if (snapshot.problemId !== problem.id || snapshot.contentVersion !== problem.version || !snapshot.workspaceId || !snapshot.attemptId ||
      !Number.isSafeInteger(snapshot.sourceRevision) || snapshot.sourceRevision < 0 || !Number.isSafeInteger(current.runtimeEpoch) || current.runtimeEpoch < 0) return unavailable("Teaching help is unavailable for this source or content identity.");
  if (!evidence) return base;
  const result = evidence.state.result;
  if (!sameTeachingSnapshot(snapshot, evidence.snapshot) || evidence.runId !== current.latestRunId || evidence.runtimeEpoch !== current.runtimeEpoch) {
    return evidence.mode === "run" && result?.mode === "run" && result.status === "failed" && result.error
      ? { ...base, status: "stale", reason: "This error belongs to earlier code or execution. Run the current program for a fresh report." }
      : base;
  }
  if (evidence.mode !== "run" || (result && result.mode !== "run")) return unavailable("Debug is inspection. Use normal Run for a current teaching-error report.");
  if (!evidence.runId || evidence.state.runId !== evidence.runId || !result || result.runId !== evidence.runId || result.source !== snapshot.source || result.status !== evidence.state.status) return unavailable("The structured error evidence does not match the current Run.");
  if (result.status !== "failed") return base;
  if (!structuredError(result.error)) return unavailable("Python did not return usable structured error details. The original runtime report remains available.");
  const error = { ...result.error };
  const valid = { ...base, exceptionType: error.type, rawMessage: error.message, rawError: error, location: errorLocation(snapshot.source, error.line) };
  let registry: TeachingErrorRegistry;
  try { registry = validateTeachingErrorRegistry(registryInput); } catch { return { ...valid, reason: "The authored teaching content is unavailable. The raw Python error is preserved." }; }
  const authored = registry.explanations.find((entry) => entry.exceptionType === error.type);
  if (!authored) return { ...valid, status: "unsupported", reason: "Python reported this error, but this version does not yet have an authored teaching explanation for it." };
  const hint = problem.hints.find((entry) => entry.category === authored.hintCategory && !entry.codeRevealing);
  return { ...valid, status: "explained", registryId: registry.id, registryContentVersion: registry.contentVersion, authoredExplanationId: authored.id, explanation: authored.explanation,
    reason: "Authored technical explanation for this current Python error.", actions: { debugAvailable: authored.debugAvailable, hint: hint ? { id: hint.id, category: hint.category } : null } };
}
