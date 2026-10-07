import type { ProblemDefinition } from "../../content/schema/problem";
import type { ArithmeticAssessmentProfile } from "../../content/variables/workspace-profiles";
import type { AssessmentSnapshot, FunctionalAssessment, RuntimeAssessmentEvidence } from "../contracts/assessment";
import { sameAssessmentSnapshot } from "./correlation";

/** Called with a validated profile by assessProblem. No parser or editor dependency. */
export function assessFunctional(snapshot: AssessmentSnapshot, problem: ProblemDefinition, profile: ArithmeticAssessmentProfile, evidence?: RuntimeAssessmentEvidence): FunctionalAssessment {
  const test = problem.functionalTests.find((test) => test.id === profile.functionalTestId)!;
  const result = evidence?.state.result;
  const base = { snapshot, testId: test.id, comparison: profile.outputComparison, expectedStdout: test.expectedStdout,
    observedStdout: result?.stdout ?? null, observedStderr: result?.stderr ?? null, runId: evidence?.runId ?? null,
    evidenceSnapshot: evidence?.snapshot ?? null, error: result?.error ?? null };
  const verdict = (status: FunctionalAssessment["status"], reason: string): FunctionalAssessment => ({ ...base, status, reason });
  if (!evidence) return verdict("not-run", "Not checked yet — run the current program.");
  if (!sameAssessmentSnapshot(snapshot, evidence.snapshot)) return verdict("stale", "The code changed after this Run. Run the current program to check its output.");
  const { state, limits } = evidence;
  if (state.runId !== evidence.runId || (result && (result.runId !== evidence.runId || result.source !== snapshot.source))) {
    return verdict("unavailable", "The execution evidence does not match this Run. Run again for a fresh check.");
  }
  if (state.status === "loading" || state.status === "running") return verdict("not-run", "The current program is running. Its output has not been checked yet.");
  if (state.status === "stopped") return verdict("unavailable", "This Run was stopped. Run the current program when you are ready to check it.");
  if (state.status === "timeout") return verdict("fail", "The program reached the execution time limit before completing.");
  if (!result || !evidence.runId) return verdict("unavailable", "Python did not provide a completed execution result. Check the runtime message and try Run again.");
  if (state.status !== result.status) return verdict("unavailable", "The execution status is inconsistent. Run again for a fresh check.");
  if (result.mode !== "run") return verdict("unavailable", "Trace capture is for inspecting execution. Use Run to check the output contract.");
  if (result.error || result.status === "failed") return verdict("fail", result.error ? `Python reported ${result.error.type}. Inspect the error below before running again.` : "The program did not complete successfully.");
  const bytes = (text: string) => new TextEncoder().encode(text).length;
  if (result.status === "output_limit" || bytes(result.stdout) + bytes(result.stderr) > limits.outputBytes) return verdict("fail", "The program exceeded the output limit before a valid result could be checked.");
  if (limits.timeoutMs !== test.timeoutMs || limits.sourceBytes !== 50 * 1024 || limits.outputBytes !== 64 * 1024 ||
      bytes(snapshot.source) > limits.sourceBytes) return verdict("unavailable", "The execution bounds do not match this problem's verified runtime contract.");
  // Authored exact comparison: no trimming, newline conversion, numeric coercion or extra-output filtering.
  if(test.expectedStdout.split("\n").length>2) return result.stdout===test.expectedStdout ? verdict("pass","Your program produced the expected ordered output lines.") : verdict("fail","The output does not yet match the expected ordered lines with their final newlines. Compare expected and observed output.");
  return result.stdout === test.expectedStdout
    ? verdict("pass", `Your program produced the expected output: ${test.expectedStdout.slice(0, -1)} on one line.`)
    : verdict("fail", `The output does not yet match ${test.expectedStdout.slice(0, -1)} on one line with its final newline. Compare expected and observed output.`);
}
