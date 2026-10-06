import type { LocalAttemptRecord } from "../contracts/local-attempt";
import type { ProblemDefinition } from "../../content/schema/problem";
import { LOCAL_LIFECYCLE_POLICY } from "../contracts/local-lifecycle";

/** Whole-source reset is explicit and consented, never a Next Step. Retain its exact inverse. */
export function planSourceReset(record: LocalAttemptRecord, source: string, problem: ProblemDefinition) {
  if (record.source !== source || record.problemId !== problem.id || record.contentVersion !== problem.version) return null;
  return { attemptId: record.attemptId, problemId: record.problemId, contentVersion: record.contentVersion, lifecyclePolicyVersion: LOCAL_LIFECYCLE_POLICY, source, sourceRevision: record.sourceRevision, replacement: problem.execution.starterSource, priorSource: source };
}
export function isSourceResetCurrent(plan: NonNullable<ReturnType<typeof planSourceReset>>, record: LocalAttemptRecord, source: string) {
  return plan.attemptId === record.attemptId && plan.problemId === record.problemId && plan.contentVersion === record.contentVersion && plan.lifecyclePolicyVersion === LOCAL_LIFECYCLE_POLICY && plan.sourceRevision === record.sourceRevision && plan.source === source && source === record.source;
}
