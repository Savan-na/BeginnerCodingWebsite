import { z } from "zod";
import type { ProblemDefinition } from "../../content/schema/problem";
import type { LocalAttemptRecord } from "../contracts/local-attempt";
import { LOCAL_LIFECYCLE_POLICY, historyKey, metadataKey, type HistoricalFinding, type HistoricalAttempt, type LocalAttemptMetadata, type LocalLearningExport } from "../contracts/local-lifecycle";
import type { ProblemAssessment } from "../contracts/assessment";
import type { AttemptClassification } from "../contracts/attempt-classification";
import { validateLocalAttempt, LOCAL_LIMITS } from "./local-attempt-schema";
import { assessmentFor } from "../../content/variables/workspace-profiles";
import { SCAFFOLD_POLICY, type ScaffoldLevel } from "../contracts/learning-evidence";

const time = z.iso.datetime({ offset: true }), id = z.string().min(1).max(160);
const source = z.string().refine((s) => new TextEncoder().encode(s).length <= LOCAL_LIMITS.sourceBytes);
const findingSchema = z.strictObject({ attemptId: id, source, capturedAt: time,
  assessmentPolicyVersion: z.enum(["addition-assessment-v1", "multiplication-assessment-v1", "loop-assessment-v1", "builtin-average-assessment-v1"]), classificationPolicyVersion: z.literal("attempt-assistance-v1"),
  functionalStatus: z.enum(["pass", "fail", "not-run", "stale", "unavailable"]), conceptStatus: z.enum(["pass", "fail", "uncertain", "unavailable"]),
  completionKind: z.enum(["incomplete", "independent", "guided-independent", "supported"]), revealingRequestCount: z.number().int().nonnegative(), runId: id.nullable() });
const resetSchema = z.strictObject({ occurredAt: time, record: z.unknown(), finding: findingSchema.nullable() });
const resets = z.array(resetSchema).max(100);
const metadataSchema = z.strictObject({ schemaVersion: z.literal(1), kind: z.literal("attempt-metadata"), attemptId: id, problemId: id, contentVersion: z.number().int().positive(), resets });
const historySchema = z.strictObject({ schemaVersion: z.literal(1), kind: z.literal("ended-attempt"), lifecyclePolicyVersion: z.literal(LOCAL_LIFECYCLE_POLICY), endedAt: time, endReason: z.literal("started-new-attempt"), record: z.unknown(), finding: findingSchema.nullable(), resets });
const bounded = (value: unknown) => new TextEncoder().encode(JSON.stringify(value)).length <= LOCAL_LIMITS.recordBytes;
function findingMatches(finding: HistoricalFinding | null, record: LocalAttemptRecord) {
  const revealing = new Set([...record.hints.filter((h) => h.codeRevealing).map((h) => `hint:${h.id}`), ...record.nextSteps.filter((s) => s.codeRevealing).map((s) => `next-step:${s.requestId}`)]);
  return !finding || (finding.attemptId === record.attemptId && finding.source === record.source &&
    finding.assessmentPolicyVersion === assessmentFor({id:record.problemId,version:record.contentVersion}).policyVersion &&
    finding.revealingRequestCount === revealing.size && Date.parse(finding.capturedAt) >= Date.parse(record.startedAt) &&
    (finding.completionKind === "incomplete" || (finding.functionalStatus === "pass" && finding.conceptStatus === "pass" && !!finding.runId)) &&
    (finding.completionKind !== "independent" || finding.revealingRequestCount === 0));
}
function validResets(values: z.infer<typeof resets>, record: Pick<LocalAttemptRecord, "attemptId" | "problemId" | "contentVersion">, problem: ProblemDefinition) {
  return values.every((item) => { const result = validateLocalAttempt(item.record, problem); return result.kind === "compatible" &&
    result.record.attemptId === record.attemptId && result.record.problemId === record.problemId && result.record.contentVersion === record.contentVersion && Date.parse(item.occurredAt) >= Date.parse(result.record.startedAt) && findingMatches(item.finding, result.record); });
}
export function validateMetadata(value: unknown, record: Pick<LocalAttemptRecord, "attemptId" | "problemId" | "contentVersion">, problem: ProblemDefinition): LocalAttemptMetadata | null {
  const result = metadataSchema.safeParse(value);
  if (!result.success || !bounded(result.data) || result.data.attemptId !== record.attemptId || result.data.problemId !== record.problemId || result.data.contentVersion !== record.contentVersion || !validResets(result.data.resets, record, problem)) return null;
  return result.data as LocalAttemptMetadata;
}
export function validateHistory(value: unknown, problem: ProblemDefinition): HistoricalAttempt | null {
  const result = historySchema.safeParse(value);
  if (!result.success || !bounded(result.data)) return null;
  const restored = validateLocalAttempt(result.data.record, problem);
  if (restored.kind !== "compatible" || Date.parse(result.data.endedAt) < Date.parse(restored.record.startedAt) || !findingMatches(result.data.finding, restored.record) || !validResets(result.data.resets, restored.record, problem)) return null;
  return { ...result.data, record: restored.record } as HistoricalAttempt;
}
export function emptyMetadata(record: LocalAttemptRecord): LocalAttemptMetadata {
  return { schemaVersion: 1, kind: "attempt-metadata", attemptId: record.attemptId, problemId: record.problemId, contentVersion: record.contentVersion, resets: [] };
}
export function freshLocalAttempt(problem: ProblemDefinition, attemptId: string, now: string, priorIds: readonly string[], scaffold: ScaffoldLevel = "guided"): LocalAttemptRecord {
  if (priorIds.includes(attemptId)) throw new Error("A new attempt must have a new identity");
  const record: LocalAttemptRecord = { schemaVersion: 1, classificationPolicyVersion: "attempt-assistance-v1", attemptId, problemId: problem.id, contentVersion: problem.version,
    startedAt: now, updatedAt: now, revision: 1, sourceRevision: 0, source: problem.execution.starterSource, hints: [], nextSteps: [],
    ...(scaffold === "guided" ? {} : { scaffoldLevelStart: scaffold, scaffoldPolicyVersion: SCAFFOLD_POLICY }) };
  if (validateLocalAttempt(record, problem).kind !== "compatible") throw new Error("Invalid fresh attempt");
  return record;
}
/** Copy only current correlated descriptive outcomes, never executable runtime evidence. */
export function historicalFinding(record: LocalAttemptRecord, assessment: ProblemAssessment | null, classification: AttemptClassification | null, now: string): HistoricalFinding | null {
  if (!assessment || !classification || classification.attemptId !== record.attemptId || classification.problemId !== record.problemId || classification.contentVersion !== record.contentVersion || classification.snapshot.source !== record.source ||
    classification.snapshot.problemId !== record.problemId || classification.snapshot.contentVersion !== record.contentVersion ||
    assessment.functional.snapshot.problemId !== record.problemId || assessment.functional.snapshot.contentVersion !== record.contentVersion ||
    assessment.concept.snapshot.problemId !== record.problemId || assessment.concept.snapshot.contentVersion !== record.contentVersion ||
    classification.functionalStatus !== assessment.functional.status || classification.conceptStatus !== assessment.concept.status ||
    (classification.status !== "incomplete" && !classification.assessmentCurrent) ||
    assessment.functional.snapshot.source !== record.source || assessment.concept.snapshot.source !== record.source ||
    assessment.functional.snapshot.workspaceId !== classification.snapshot.workspaceId || assessment.functional.snapshot.sourceRevision !== classification.snapshot.sourceRevision ||
    assessment.concept.snapshot.workspaceId !== classification.snapshot.workspaceId || assessment.concept.snapshot.sourceRevision !== classification.snapshot.sourceRevision) return null;
  const finding: HistoricalFinding = { attemptId: record.attemptId, source: record.source, capturedAt: now, assessmentPolicyVersion: assessment.functional.snapshot.assessmentPolicyVersion, classificationPolicyVersion: classification.policyVersion,
    functionalStatus: assessment.functional.status, conceptStatus: assessment.concept.status, completionKind: classification.status, revealingRequestCount: classification.revealingRequestCount, runId: classification.runId };
  return findingSchema.safeParse(finding).success && findingMatches(finding, record) ? finding : null;
}
export function endAttempt(record: LocalAttemptRecord, metadata: LocalAttemptMetadata, finding: HistoricalFinding | null, now: string, problem: ProblemDefinition): HistoricalAttempt {
  const value: HistoricalAttempt = { schemaVersion: 1, kind: "ended-attempt", lifecyclePolicyVersion: LOCAL_LIFECYCLE_POLICY, endedAt: now, endReason: "started-new-attempt", record: structuredClone(record), finding, resets: structuredClone(metadata.resets) };
  if (!validateHistory(value, problem)) throw new Error("Closing evidence could not be verified");
  return value;
}
/** Exactly the authorised validated records. Unknown records are counted, never serialized. */
export function exportLocalLearning(entries: readonly { key: IDBValidKey; value: unknown }[], draft: LocalAttemptRecord, metadata: LocalAttemptMetadata, memoryHistory: readonly HistoricalAttempt[], problem: ProblemDefinition, now: string, storageAvailable: boolean): LocalLearningExport {
  const current: LocalAttemptRecord[] = [], history: HistoricalAttempt[] = [], storedMetadata: LocalAttemptMetadata[] = [];
  let omittedUnsupportedRecords = 0;
  for (const entry of entries) {
    const active = validateLocalAttempt(entry.value, problem);
    const ended = validateHistory(entry.value, problem);
    const header = entry.value as Partial<LocalAttemptMetadata> | null;
    const meta = header && typeof header === "object" && typeof header.attemptId === "string" ? validateMetadata(entry.value, { attemptId: header.attemptId, problemId: problem.id, contentVersion: problem.version }, problem) : null;
    if (active.kind === "compatible" && entry.key === active.record.problemId) current.push(active.record);
    else if (ended && entry.key === historyKey(ended.record.attemptId)) history.push(ended);
    else if (meta && entry.key === metadataKey(meta.attemptId)) storedMetadata.push(meta);
    else omittedUnsupportedRecords++;
  }
  if (validateLocalAttempt(draft, problem).kind !== "compatible" || !validateMetadata(metadata, draft, problem)) throw new Error("Current draft is outside export bounds; it was not truncated");
  const isStored = current.some((r) => JSON.stringify(r) === JSON.stringify(draft)) && (!metadata.resets.length || storedMetadata.some((m) => JSON.stringify(m) === JSON.stringify(metadata)));
  return { exportVersion: 1, lifecyclePolicyVersion: LOCAL_LIFECYCLE_POLICY, scope: "this-browser-local-learning-data", exportedAt: now, current, history, metadata: storedMetadata,
    memoryDraft: isStored ? null : { storage: "memory-only", record: structuredClone(draft), metadata: structuredClone(metadata) },
    memoryHistory: memoryHistory.filter((h) => validateHistory(h, problem) && !history.some((s) => s.record.attemptId === h.record.attemptId)).map((h) => structuredClone(h)), omittedUnsupportedRecords, storageAvailable };
}
