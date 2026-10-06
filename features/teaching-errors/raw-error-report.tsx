import type { PythonError } from "../../lib/contracts/runtime";

/** Preserve usable original fields; malformed transport fields must not become React children. */
export function RawErrorReport({ error, learner, stale }: { error: PythonError | null | undefined; learner: boolean; stale: boolean }) {
  if (!error) return null;
  const type = typeof error.type === "string" ? error.type : "Python error";
  const message = typeof error.message === "string" ? error.message : "Structured error message unavailable.";
  const traceback = typeof error.traceback === "string" ? error.traceback : "Structured traceback unavailable. Run again for a fresh runtime report.";
  return <div role={learner ? "region" : "alert"} aria-label={learner ? "Python error report" : undefined}>
    <h3>{type}</h3>
    {learner && <><p data-testid="python-message">{type}: {message}</p>{stale && <p className="note">Raw report from an earlier Run; it does not describe the current code.</p>}</>}
    <pre data-testid="python-error">{traceback}</pre>
  </div>;
}
