import { describe, expect, it } from "vitest";
import { classifyAttempt } from "../../lib/evidence/classify-attempt";
import { AttemptSession } from "../../features/attempt/attempt-session";
import { recordHintReveal } from "../../features/hints/evidence";
import { addTwoNumbers as problem } from "../../content/variables/add-two-numbers";
import { ASSESSMENT_POLICY } from "../../lib/contracts/assessment";
import type { AttemptAssessment, AttemptClassification, AttemptContext } from "../../lib/contracts/attempt-classification";
import type { NextStepEvent } from "../../lib/contracts/next-step-flow";

const context: AttemptContext = { attemptId: "attempt-1", problemId: problem.id, contentVersion: 1, latestRunId: "run-1",
  snapshot: { workspaceId: "workspace-1", sourceRevision: 1, source: "a=5\nb=10\nr=a+b\nprint(r)", problemId: problem.id, contentVersion: 1, assessmentPolicyVersion: ASSESSMENT_POLICY } };
function passing(current = context): AttemptAssessment {
  return { attemptId: current.attemptId, problemId: current.problemId, contentVersion: current.contentVersion, assessment: {
    functional: { snapshot: { ...current.snapshot }, status: "pass", testId: "add_test_stdout", comparison: "exact", expectedStdout: "15\n", observedStdout: "15\n", observedStderr: "", runId: current.latestRunId, evidenceSnapshot: { ...current.snapshot }, error: null, reason: "Expected output" },
    concept: { snapshot: { ...current.snapshot }, status: "pass", requiredObjectiveIds: ["add_objective_stored_sum"], satisfiedObjectiveIds: ["add_objective_stored_sum"], missingObjectiveIds: [], uncertainObjectiveIds: [], evidenceIds: ["verified-source-evidence"], recognitionPolicyVersion: "addition-structural-v1", reason: "Objective demonstrated" },
  } };
}
function event(kind: NextStepEvent["kind"], requestId = "request-1", changes: Partial<NextStepEvent> = {}): NextStepEvent {
  return { schemaVersion: 1, sequence: 1, attemptId: context.attemptId, requestId, occurredAt: "2026-10-06T00:00:00Z", problemId: problem.id, contentVersion: 1, kind, stepId: "add_step_sum",
    codeRevealing: ["code_revealed", "next_step_applied", "next_step_redone"].includes(kind), ...changes };
}
const hint = (index = 0, id = "hint-request-1") => recordHintReveal(problem, problem.hints[index], context.attemptId, id, "2026-10-06T00:00:00Z");
const classify = (events: NextStepEvent[] = []) => classifyAttempt(context, passing(), [], events);

describe("pure current-attempt completion and disclosure policy", () => {
  it.each([[0, "independent"], [1, "guided-independent"], [2, "supported"], [3, "supported"], [4, "supported"]] as const)("classifies %i distinct revealing requests as %s", (count, expected) => {
    const value = classify(Array.from({ length: count }, (_, i) => event("next_step_applied", `request-${i}`)));
    expect(value.status).toBe(expected); expect(value.revealingRequestCount).toBe(count);
    expect(value.rematchMayBeNeeded).toBe(count > 0);
  });
  it.each([
    ["next_step_requested", "code_revealed", "next_step_applied"],
    ["next_step_requested", "code_revealed", "repair_accepted", "next_step_applied"],
    ["code_revealed", "repair_cancelled"],
    ["next_step_applied", "next_step_undone"],
    ["next_step_applied", "next_step_undone", "next_step_redone"],
    ["code_revealed", "application_rejected"],
  ] as NextStepEvent["kind"][][])("retains one request across lifecycle %j", (...kinds) => {
    const value = classify(kinds.map((kind) => event(kind)));
    expect(value.status).toBe("guided-independent"); expect(value.revealingRequests).toEqual([{ kind: "next-step", requestId: "request-1" }]);
  });
  it("undo then a fresh request counts two without erasing the first", () => {
    expect(classify([event("next_step_applied"), event("next_step_undone"), event("next_step_applied", "request-2")]).status).toBe("supported");
  });
  it("a rejected unexposed plan, internal request and selection do not count", () => {
    const value = classify([event("next_step_requested"), event("proposal_resolved"), event("application_rejected")]);
    expect(value.revealingRequestCount).toBe(0); expect(value.status).toBe("independent");
  });
  it("repair wording alone does not override actual non-code disclosure metadata", () => {
    const value = classify([event("proposal_resolved", "repair", { resolution: "repair" }), event("repair_cancelled", "repair")]);
    expect(value.status).toBe("independent");
  });
  it.each([0, 1, 2, 3, 4])("retains authored non-revealing Hint %i strength without blocking Independent", (index) => {
    const reveal = hint(index), value = classifyAttempt(context, passing(), [reveal], []);
    expect(value.status).toBe("independent"); expect(value.nonRevealingHints).toEqual([{ eventId: reveal.id, hintId: reveal.hintId, category: reveal.category, strength: reveal.strength, band: reveal.band, codeRevealing: false }]);
  });
  it("many non-revealing Hints do not become a weighted penalty", () => {
    const hints = Array.from({ length: 12 }, (_, i) => hint(i % 5, `hint-${i}`));
    const value = classifyAttempt(context, passing(), hints, []);
    expect(value.status).toBe("independent"); expect(value.nonRevealingHints).toHaveLength(12); expect(value.revealingRequestCount).toBe(0);
  });
  it("honours an explicitly code-revealing authored Hint regardless of category", () => {
    const reveal = recordHintReveal(problem, { ...problem.hints[0], codeRevealing: true, band: "code-revealing" }, context.attemptId, "reveal-1", "now");
    const value = classifyAttempt(context, passing(), [reveal, reveal], []);
    expect(value.status).toBe("guided-independent"); expect(value.revealingRequestCount).toBe(1);
    expect(value.nonRevealingHints).toHaveLength(0); expect(value.hints[0].strength).toBe(problem.hints[0].strength);
  });
  it("different revealing Hint requests count separately and cannot collide with Next Step IDs", () => {
    const first = { ...hint(), codeRevealing: true }, second = { ...first, id: "hint-request-2" };
    const value = classifyAttempt(context, passing(), [first, second], [event("code_revealed", first.id)]);
    expect(value.status).toBe("supported"); expect(value.revealingRequestCount).toBe(3);
  });
  it.each(["fail", "not-run", "stale", "unavailable"] as const)("functional %s keeps even a heavily assisted attempt Incomplete", (status) => {
    const assessment = passing(); assessment.assessment.functional.status = status;
    const value = classifyAttempt(context, assessment, [], [event("code_revealed"), event("code_revealed", "request-2")]);
    expect(value.status).toBe("incomplete"); expect(value.rematchMayBeNeeded).toBe(false);
  });
  it.each(["fail", "uncertain", "unavailable"] as const)("concept %s cannot become Supported merely through help", (status) => {
    const assessment = passing(); assessment.assessment.concept.status = status;
    expect(classifyAttempt(context, assessment, [], [event("code_revealed"), event("code_revealed", "request-2")]).status).toBe("incomplete");
  });
  it("missing assessment is Incomplete", () => { expect(classifyAttempt(context, null, [], []).status).toBe("incomplete"); });
  it.each([{ attemptId: "another" }, { problemId: "another" }, { contentVersion: 2 }])("ignores foreign assistance and rejects foreign assessment %j", (foreign) => {
    expect(classifyAttempt(context, passing(), [{ ...hint(), ...foreign }], [{ ...event("code_revealed"), ...foreign }]).status).toBe("independent");
    expect(classifyAttempt(context, { ...passing(), ...foreign }, [], []).status).toBe("incomplete");
  });
  it.each([{ source: "print(15)" }, { sourceRevision: 2 }, { workspaceId: "new-workspace" }, { contentVersion: 2 }, { problemId: "another" }])("rejects passing assessment for an older snapshot %j", (changes) => {
    const current = { ...context, snapshot: { ...context.snapshot, ...changes } };
    const value = classifyAttempt(current, passing(), [], []);
    expect(value.status).toBe("incomplete"); expect(value.assessmentCurrent).toBe(false);
  });
  it("a newer Run ID invalidates older success even for identical text", () => {
    expect(classifyAttempt({ ...context, latestRunId: "run-2" }, passing(), [], []).status).toBe("incomplete");
  });
  it("functional and concept snapshots must both be current", () => {
    const assessment = passing(); assessment.assessment.concept.snapshot.sourceRevision++;
    expect(classifyAttempt(context, assessment, [], []).status).toBe("incomplete");
  });
  it("the underlying execution snapshot must be current as well", () => {
    const assessment = passing(); assessment.assessment.functional.evidenceSnapshot!.sourceRevision++;
    expect(classifyAttempt(context, assessment, [], []).status).toBe("incomplete");
  });
  it("correctness restoration uses retained help, not an old classification", () => {
    const events = [event("code_revealed"), event("next_step_undone")];
    const newer = { ...context, snapshot: { ...context.snapshot, sourceRevision: 3 }, latestRunId: "run-2" };
    expect(classifyAttempt(newer, passing(), [], events).status).toBe("incomplete");
    expect(classifyAttempt(newer, passing(newer), [], events).status).toBe("guided-independent");
    expect(classifyAttempt(newer, passing(newer), [], []).status).toBe("independent");
  });
  it("later disclosure reverses Independent without changing otherwise passing assessment", () => {
    expect(classify().status).toBe("independent"); expect(classify([event("code_revealed")]).status).toBe("guided-independent");
  });
  it("invalid or contradictory assistance cannot accidentally establish Independent", () => {
    expect(classify([event("code_revealed", "")]).status).toBe("incomplete");
    expect(classify([event("next_step_applied", "request-1", { codeRevealing: false })]).status).toBe("incomplete");
    expect(classifyAttempt(context, passing(), [hint(), { ...hint(), codeRevealing: true }], []).status).toBe("incomplete");
  });
  it("is deterministic, deduplicates repeated evidence and preserves source and event history", () => {
    const events = [event("code_revealed", "b"), event("next_step_applied", "a"), event("next_step_undone", "a")];
    const assessment = passing(), hints = [hint()], before = JSON.stringify({ context, assessment, hints, events });
    const first = classifyAttempt(context, assessment, hints, events);
    expect(classifyAttempt(context, assessment, hints, [...events, ...events])).toEqual(first);
    expect(classifyAttempt(context, assessment, hints, [...events].reverse())).toEqual(first);
    expect(JSON.stringify({ context, assessment, hints, events })).toBe(before);
    expect(first).not.toHaveProperty("score"); expect(first).not.toHaveProperty("mastery");
  });
});

describe("append-only current-attempt coordination", () => {
  function session() {
    const values: AttemptClassification[] = [];
    const coordinator = new AttemptSession(context, (value) => values.push(value));
    coordinator.assessmentChanged(passing().assessment, context.snapshot, context.latestRunId);
    return { coordinator, values, latest: () => values.at(-1)! };
  }
  it("keeps exposure when later snapshots omit it, including after Undo", () => {
    const { coordinator, latest } = session(); coordinator.nextStepsReceived([event("code_revealed")]);
    coordinator.nextStepsReceived([event("next_step_undone")]); coordinator.nextStepsReceived([]);
    expect(latest().status).toBe("guided-independent"); expect(latest().revealingRequestCount).toBe(1);
  });
  it("retains Hint metadata and doesn't count reread event arrays twice", () => {
    const { coordinator, latest } = session(); const reveal = { ...hint(), codeRevealing: true };
    coordinator.hintsReceived([reveal]); coordinator.hintsReceived([reveal]); coordinator.hintsReceived([]);
    expect(latest().revealingRequestCount).toBe(1); expect(latest().hints).toHaveLength(1);
  });
  it("recalculates completion after edit and fresh Run with the same monotonic evidence", () => {
    const { coordinator, latest } = session(); coordinator.nextStepsReceived([event("code_revealed")]);
    const newer = { ...context, snapshot: { ...context.snapshot, sourceRevision: 2 }, latestRunId: "run-2" };
    coordinator.assessmentChanged(passing().assessment, newer.snapshot, newer.latestRunId); expect(latest().status).toBe("incomplete");
    coordinator.assessmentChanged(passing(newer).assessment, newer.snapshot, newer.latestRunId); expect(latest().status).toBe("guided-independent");
  });
  it("copies incoming events so later caller mutation cannot erase exposure", () => {
    const { coordinator, latest } = session(); const reveal = event("code_revealed"); coordinator.nextStepsReceived([reveal]);
    reveal.codeRevealing = false; coordinator.nextStepsReceived([]); expect(latest().revealingRequestCount).toBe(1);
  });
  it("does not leak another attempt's history", () => {
    const { coordinator, latest } = session(); coordinator.nextStepsReceived([event("code_revealed", "other", { attemptId: "attempt-2" })]);
    expect(latest().status).toBe("independent");
  });
  it("does not publish after disposal", () => {
    const { coordinator, values } = session(); const count = values.length; coordinator.dispose();
    coordinator.nextStepsReceived([event("code_revealed")]); coordinator.hintsReceived([hint()]);
    coordinator.assessmentChanged(passing().assessment, context.snapshot, context.latestRunId); expect(values).toHaveLength(count);
  });
});
