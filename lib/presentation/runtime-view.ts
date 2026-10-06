import type { ProblemAssessment } from "../contracts/assessment";
import type { RuntimeState } from "../contracts/runtime";
import type { ReplayTrace } from "../contracts/trace-replay";
import { sameAssessmentSnapshot } from "../assessment/correlation";
import { traceLine } from "../debugger/replay";

export type RuntimeView = "idle" | "changed" | "run" | "trace";
/** Presentation only: never grades, executes, revives evidence or changes policy. */
export function runtimeView(mode: "run" | "trace" | null, assessment: ProblemAssessment | null): RuntimeView {
  if (!mode) return "idle";
  const finding = assessment?.functional;
  if (finding?.evidenceSnapshot && !sameAssessmentSnapshot(finding.snapshot, finding.evidenceSnapshot)) return "changed";
  return mode;
}
export function showRunAssessment(value: ProblemAssessment | null, runtime: RuntimeState): boolean {
  const functional = value?.functional;
  return !!functional && !!runtime.result && runtime.result.mode === "run" && runtime.result.runId === functional.runId &&
    runtime.result.source === functional.snapshot.source && !!functional.evidenceSnapshot && sameAssessmentSnapshot(functional.snapshot, functional.evidenceSnapshot) &&
    (functional.status === "pass" || functional.status === "fail");
}
/** Launch at the first real mappable line; prefix events remain reachable with Previous. */
export function firstReplayLine(trace: ReplayTrace): number {
  const index = trace.events.findIndex((event) => event.event === "line" && traceLine(trace.context.source, event).status === "mapped");
  return Math.max(0, index);
}
