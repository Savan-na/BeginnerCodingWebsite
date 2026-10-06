import type { HintReveal } from "../../features/hints/evidence";
import type { NextStepEvent } from "../contracts/next-step-flow";
import { CLASSIFICATION_POLICY, type AttemptAssessment, type AttemptClassification, type AttemptContext, type AttemptIdentity, type HintSummary, type RevealingRequest } from "../contracts/attempt-classification";
import { sameAssessmentSnapshot } from "../assessment/correlation";

const belongs = (event: AttemptIdentity, context: AttemptIdentity) => event.attemptId === context.attemptId &&
  event.problemId === context.problemId && event.contentVersion === context.contentVersion;

/** Current-attempt policy only. Events are immutable inputs, never reduced to a replacement history. */
export function classifyAttempt(context: AttemptContext, envelope: AttemptAssessment | null,
  hintEvents: readonly HintReveal[], nextStepEvents: readonly NextStepEvent[]): AttemptClassification {
  const hints = new Map<string, HintSummary>(), requests = new Map<string, RevealingRequest>();
  let invalidEvidence = !context.attemptId || !context.problemId || !Number.isSafeInteger(context.contentVersion) || context.contentVersion < 1;
  for (const event of hintEvents) {
    if (!belongs(event, context)) continue;
    if (event.schemaVersion !== 1 || !event.id || typeof event.codeRevealing !== "boolean") { invalidEvidence = true; continue; }
    const summary: HintSummary = { eventId: event.id, hintId: event.hintId, category: event.category as HintSummary["category"], strength: event.strength, band: event.band, codeRevealing: event.codeRevealing };
    const earlier = hints.get(event.id);
    if (earlier && JSON.stringify(earlier) !== JSON.stringify(summary)) invalidEvidence = true;
    hints.set(event.id, summary);
    // Each actual Hint reveal already has its own stable event ID: that is its request identity.
    if (event.codeRevealing) requests.set(`hint:${event.id}`, { kind: "hint", requestId: event.id });
  }
  for (const event of nextStepEvents) {
    if (!belongs(event, context)) continue;
    if (event.schemaVersion !== 1 || !event.requestId || typeof event.codeRevealing !== "boolean" ||
        (event.kind === "next_step_applied" && !event.codeRevealing)) { invalidEvidence = true; continue; }
    // Actual disclosure metadata is authoritative. Planning/rejection/cancellation alone is not disclosure.
    // Reveal, application and redo of one request all retain the SAME key; undo cannot remove it.
    if (event.codeRevealing) requests.set(`next-step:${event.requestId}`, { kind: "next-step", requestId: event.requestId });
  }
  const revealingRequests = [...requests.values()].sort((a, b) => `${a.kind}:${a.requestId}` < `${b.kind}:${b.requestId}` ? -1 : `${a.kind}:${a.requestId}` > `${b.kind}:${b.requestId}` ? 1 : 0);
  const summaries = [...hints.values()].sort((a, b) => a.eventId < b.eventId ? -1 : a.eventId > b.eventId ? 1 : 0);
  const matching = envelope && belongs(envelope, context) ? envelope.assessment : null;
  const functional = matching?.functional, concept = matching?.concept;
  const assessmentCurrent = !!functional && !!concept && context.problemId === context.snapshot.problemId && context.contentVersion === context.snapshot.contentVersion &&
    sameAssessmentSnapshot(context.snapshot, functional.snapshot) && sameAssessmentSnapshot(context.snapshot, concept.snapshot) &&
    !!context.latestRunId && functional.runId === context.latestRunId && !!functional.evidenceSnapshot && sameAssessmentSnapshot(context.snapshot, functional.evidenceSnapshot);
  const complete = !invalidEvidence && assessmentCurrent && functional?.status === "pass" && concept?.status === "pass";
  const count = revealingRequests.length;
  const status = !complete ? "incomplete" : count === 0 ? "independent" : count === 1 ? "guided-independent" : "supported";
  const reasons = {
    incomplete: "This attempt is still in progress. Both current program checks need to pass.",
    independent: "You completed this attempt without code-revealing help.",
    "guided-independent": "You completed this attempt with one code-revealing help request.",
    supported: "You completed this attempt with multiple code-revealing help requests.",
  };
  return { attemptId: context.attemptId, problemId: context.problemId, contentVersion: context.contentVersion,
    policyVersion: CLASSIFICATION_POLICY, status, functionalStatus: functional?.status ?? null, conceptStatus: concept?.status ?? null,
    revealingRequestCount: count, revealingRequests, hints: summaries, nonRevealingHints: summaries.filter((hint) => !hint.codeRevealing),
    snapshot: { ...context.snapshot }, runId: context.latestRunId, assessmentCurrent,
    reason: invalidEvidence ? "This attempt is still in progress. Its assistance evidence could not be verified." : reasons[status],
    rematchMayBeNeeded: complete && count > 0 };
}
