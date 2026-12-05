import { firstDifference, type MistakeInput } from "./review-record";

/**
 * What one checked run adds to the review record (decision 0009). Pure: the pages pass in what
 * their own checks already decided, and this never re-judges the learner's code.
 *
 * - An untouched starter is not the learner's mistake, so it adds nothing.
 * - A check that could not decide (unavailable, uncertain, still running) adds nothing.
 * - Otherwise the first unmet check is the mistake, in this order: Python error, main output,
 *   a test case, the practised idea. Passing every check stores the code as a working solution.
 */
export interface RunFacts {
  files: readonly { name: string; source: string }[];
  /** The run's files are exactly the starter files. */
  untouched: boolean;
  error: { type: string; message: string; file?: string | null; line?: number | null } | null;
  expected: string;
  printed: string;
  functional: "pass" | "fail" | "other";
  /** Advanced only: the first failing test case, or "pass" when all pass; omitted elsewhere. */
  tests?: "pass" | "other" | { value: string; expected: string; printed: string };
  concept: "pass" | "fail" | "other";
  /** The authored reason the practised idea is missing (concept "fail"). */
  conceptReason: string;
}
export type RunOutcome = { kind: "solution"; files: RunFacts["files"] } | { kind: "mistake"; mistake: MistakeInput } | null;

export function runOutcome(f: RunFacts): RunOutcome {
  if (f.untouched) return null;
  const files = f.files;
  if (f.error) {
    const file = f.error.file && f.error.file !== "main.py" ? f.error.file : undefined;
    return { kind: "mistake", mistake: { kind: "error", errorType: f.error.type, message: f.error.message, ...(file ? { file } : {}), ...(f.error.line ? { line: f.error.line } : {}), files } };
  }
  if (f.functional === "fail") return { kind: "mistake", mistake: { kind: "output", ...firstDifference(f.expected, f.printed), files } };
  if (f.functional !== "pass") return null;
  if (f.tests !== undefined && typeof f.tests === "object") {
    return { kind: "mistake", mistake: { kind: "test", value: f.tests.value, ...firstDifference(f.tests.expected, f.tests.printed), files } };
  }
  if (f.concept === "fail") return { kind: "mistake", mistake: { kind: "idea", reason: f.conceptReason, files } };
  if (f.concept === "pass" && (f.tests === undefined || f.tests === "pass")) return { kind: "solution", files };
  return null;
}
