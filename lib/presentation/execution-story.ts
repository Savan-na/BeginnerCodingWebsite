import type { ExecutionResult, TraceEvent } from "../contracts/runtime";
import { capturedStdout } from "../debugger/stdout-progress";

/** Interpret captured pre-line states only. No Python emulation or invented values. */
export function executionStory(result: ExecutionResult) {
  const lines = result.source.split(/\r?\n/);
  const rows = result.trace.flatMap((event, index) => {
    if (event.event !== "line") return [];
    const next: TraceEvent | undefined = result.trace[index + 1];
    const changed = next ? Object.entries(next.locals).filter(([name, value]) => {
      const old = event.locals[name];
      return !old || old.kind !== value.kind || old.display !== value.display;
    }).map(([name, value]) => ({ name, before: event.locals[name]?.display ?? null, after: value.display })) : [];
    const beforeOutput = capturedStdout(result, index), afterOutput = capturedStdout(result, index + 1);
    const output = beforeOutput !== null && afterOutput !== null ? afterOutput.slice(beforeOutput.length) : null;
    return [{ index, line: event.line, code: lines[event.line - 1] ?? "", changed, output, failed: next?.event === "exception", observed: !!next }];
  });
  const final = result.trace.at(-1)?.locals ?? {};
  return { rows: rows.slice(0, 40), final, capped: rows.length > 40 || result.traceTruncated };
}
