"use client";
import type { TeachingErrorResult } from "../../lib/contracts/teaching-error";

export function TeachingErrorPanel({ value, disabled, onDebug, onHint }: { value: TeachingErrorResult | null; disabled: boolean; onDebug: (value: TeachingErrorResult) => void; onHint: (value: TeachingErrorResult) => void }) {
  const current = value && (value.status === "explained" || value.status === "unsupported");
  const failedUnavailable = value?.status === "unavailable" && value.executionMode === "run" && value.runtimeStatus === "failed";
  return <section className="teaching-error-panel" aria-label="Teaching error explanation" data-testid="teaching-error" data-status={value?.status ?? "unavailable"} data-run-id={value?.runId ?? ""} data-explanation-id={value?.authoredExplanationId ?? ""} data-code-revealing="false" hidden={!current && value?.status !== "stale" && !failedUnavailable}>
    <p className="sr-only" data-testid="teaching-error-announcement" role="status" aria-live="polite" aria-atomic="true">{current ? `Python reported ${value.exceptionType}. An ${value.status === "explained" ? "authored explanation" : "unsupported-error notice"} is available beside the raw report.` : value?.status === "stale" ? "The earlier error report no longer explains the current program." : failedUnavailable ? "A teaching explanation is unavailable. Inspect the runtime report." : ""}</p>
    {current && <details open><summary>What this error means · {value.exceptionType}</summary>
      <p data-testid="teaching-error-text">{value.explanation ?? value.reason}</p>
      {value.location.status === "mapped" ? <><p data-testid="teaching-error-location">Python reported line {value.location.line} in this Run.</p><pre>{value.location.sourceLine}</pre></> : <p className="note">{value.location.reason}</p>}
      <div className="controls">
        {value.actions.debugAvailable && <button disabled={disabled} onClick={() => onDebug(value)}>Inspect with Step Through</button>}
        {value.actions.hint && <button disabled={disabled} onClick={() => onHint(value)}>Open relevant Hint</button>}
      </div>
    </details>}
    {!current && <p>{value?.reason}</p>}
  </section>;
}
