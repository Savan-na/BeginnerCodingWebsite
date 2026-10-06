import { describe, expect, test } from "vitest";
import { addTwoNumbers as problem } from "../../content/variables/add-two-numbers";
import { additionAssessment } from "../../content/variables/add-two-numbers-assessment";
import { pythonTeachingErrors } from "../../content/python/teaching-errors";
import type { TeachingErrorRegistry } from "../../content/schema/teaching-error";
import { TeachingErrorSession } from "../../features/teaching-errors/session";
import { recordHintReveal } from "../../features/hints/evidence";
import { ASSESSMENT_POLICY } from "../../lib/contracts/assessment";
import type { ExecutionResult, PythonError, RuntimeState } from "../../lib/contracts/runtime";
import { TEACHING_ERROR_POLICY, type TeachingContext, type TeachingErrorResult, type TeachingRuntimeEvidence, type TeachingSnapshot } from "../../lib/contracts/teaching-error";
import { assessProblem } from "../../lib/assessment/assess";
import { classifyAttempt } from "../../lib/evidence/classify-attempt";
import { errorLocation, explainTeachingError, isTeachingResultCurrent, sameTeachingSnapshot } from "../../lib/teaching-errors/explain";
import { RUNTIME_LIMITS } from "../../features/runtime/limits";

const source = "a = 5\nb = 10\nprint(total)\n";
const snapshot: TeachingSnapshot = { workspaceId: "workspace-A", attemptId: "attempt-A", problemId: problem.id, contentVersion: problem.version, source, sourceRevision: 0 };
const context: TeachingContext = { snapshot, latestRunId: "run-A", runtimeEpoch: 2 };
const error = (changes: Partial<PythonError> = {}): PythonError => ({ type: "NameError", message: "name 'total' is not defined", traceback: "Traceback (most recent call last):\n  File \"<student>\", line 3, in <module>\nNameError: name 'total' is not defined\n", line: 3, ...changes });
const result = (changes: Partial<ExecutionResult> = {}): ExecutionResult => ({ runId: "run-A", source, mode: "run", status: "failed", stdout: "", stderr: "", error: error(), trace: [], traceTruncated: false, ...changes });
const state = (changes: Partial<RuntimeState> = {}): RuntimeState => ({ status: "failed", runId: "run-A", result: result(), message: "Python reported an error.", ...changes });
const evidence = (changes: Partial<TeachingRuntimeEvidence> = {}): TeachingRuntimeEvidence => ({ snapshot: { ...snapshot }, runId: "run-A", runtimeEpoch: 2, mode: "run", state: state(), ...changes });
function explainWithError(value: unknown) { return explainTeachingError(context, problem, evidence({ state: state({ result: result({ error: value as PythonError }) }) })); }
function noActions(value: TeachingErrorResult) { expect(value.actions).toEqual({ debugAvailable: false, hint: null }); expect(value.codeRevealing).toBe(false); }
function session() {
  const values: TeachingErrorResult[] = [];
  const coordinator = new TeachingErrorSession(problem, { ...snapshot }, (value) => values.push(value));
  return { coordinator, values };
}
function start(coordinator: TeachingErrorSession, runId = "run-A", epoch = 1, mode: ExecutionResult["mode"] = "run") {
  expect(coordinator.captureRun(coordinator.currentContext().snapshot.source, mode)).toBe(true);
  coordinator.runtimeChanged(state({ status: "loading", runId, result: null }), epoch);
  coordinator.runtimeChanged(state({ status: "running", runId, result: null }), epoch);
}
function complete(coordinator: TeachingErrorSession, changes: Partial<ExecutionResult> = {}, epoch = 2) {
  const execution = result(changes);
  coordinator.runtimeChanged(state({ status: execution.status, runId: execution.runId, result: execution }), epoch);
}
function loaded() { const value = session(); start(value.coordinator); complete(value.coordinator); return value; }

describe("authored technical-error policy", () => {
  test.each([
    ["NameError", "python_error_name", "name 'total' is not defined"],
    ["SyntaxError", "python_error_syntax", "invalid syntax"],
    ["TypeError", "python_error_type", "unsupported operand type(s) for +: 'int' and 'str'"],
    ["ZeroDivisionError", "python_error_zero_division", "division by zero"],
    ["IndexError", "python_error_index", "list index out of range"],
  ])("%s preserves raw structured evidence and selects only authored %s", (type, id, message) => {
    const raw = error({ type, message, traceback: `${type}: ${message}\n` });
    const value = explainWithError(raw), authored = pythonTeachingErrors.explanations.find((entry) => entry.id === id)!;
    expect(value).toMatchObject({ status: "explained", policyVersion: TEACHING_ERROR_POLICY, exceptionType: type, rawMessage: message, rawError: raw,
      runId: "run-A", runtimeEpoch: 2, runtimeStatus: "failed", executionMode: "run", authoredExplanationId: id, explanation: authored.explanation,
      registryId: pythonTeachingErrors.id, registryContentVersion: pythonTeachingErrors.contentVersion, codeRevealing: false });
    expect(value.rawError).not.toBe(raw);
    expect(value.snapshot).toEqual(snapshot); expect(value.evidenceSnapshot).toEqual(snapshot);
    expect(value.location).toEqual({ status: "mapped", line: 3, sourceLine: "print(total)" });
    expect(isTeachingResultCurrent(value, context)).toBe(true);
    expect(value.actions.debugAvailable).toBe(type !== "SyntaxError");
    expect(value).not.toHaveProperty("misconception"); expect(value).not.toHaveProperty("replacementText"); expect(value).not.toHaveProperty("edit");
  });
  test("technical IndexError never claims an off-by-one or another misconception", () => {
    const value = explainWithError(error({ type: "IndexError", message: "list index out of range" }));
    expect(value.explanation).not.toMatch(/off.by.one|misconception/i); expect(value).not.toHaveProperty("misconceptionId");
  });
  test("NameError explanation does not guess a variable or create solution code", () => {
    const value = explainWithError(error());
    expect(value.explanation).not.toMatch(/total\s*=|result\s*=|misspelled|you forgot/i);
    expect(value.actions.hint).toEqual({ id: "add_hint_variables", category: "variables" });
  });
  test.each(["ValueError", "IndentationError", "Ошибка", "错误"])("unsupported structured class %s retains raw error without invented text or actions", (type) => {
    const raw = error({ type, message: "custom detail", traceback: `${type}: custom detail\n` }), value = explainWithError(raw);
    expect(value.status).toBe("unsupported"); expect(value.exceptionType).toBe(type); expect(value.rawError).toEqual(raw);
    expect(value.authoredExplanationId).toBeNull(); expect(value.explanation).toBeNull(); expect(value.reason).toContain("does not yet have an authored teaching explanation");
    noActions(value); expect(isTeachingResultCurrent(value, context)).toBe(true);
  });
  test("empty original exception message remains a valid string rather than being invented", () => {
    const value = explainWithError(error({ type: "ValueError", message: "", traceback: "ValueError\n" }));
    expect(value.status).toBe("unsupported"); expect(value.rawMessage).toBe("");
  });
  test.each([
    ["missing error", null], ["string error", "NameError: total"], ["missing fields", {}],
    ["invalid type", error({ type: 7 as unknown as string })], ["empty type", error({ type: "" })],
    ["invalid message", error({ message: null as unknown as string })], ["overlong message", error({ message: "x".repeat(2049) })],
    ["missing traceback", { type: "NameError", message: "total", line: 3 }], ["empty traceback", error({ traceback: " \n" })],
    ["invalid traceback", error({ traceback: 4 as unknown as string })], ["overlong traceback", error({ traceback: "x".repeat(8193) })],
    ["missing line field", { type: "NameError", message: "total", traceback: "NameError: total" }],
    ["invalid line field", error({ line: "3" as unknown as number })],
  ])("malformed structured evidence (%s) produces explicit unavailable state without guessing", (_name, raw) => {
    const value = explainWithError(raw); expect(value.status).toBe("unavailable"); expect(value.reason).toContain("structured error");
    expect(value.authoredExplanationId).toBeNull(); expect(value.explanation).toBeNull(); noActions(value);
  });
  test("legitimate astral-character message and traceback honour Python codepoint bounds", () => {
    const raw = error({ type: "TypeError", message: "🌟".repeat(2048), traceback: "🌟".repeat(8192) }), value = explainWithError(raw);
    expect(raw.message.length).toBe(4096); expect(raw.traceback.length).toBe(16384);
    expect(value.status).toBe("explained"); expect(value.rawMessage).toBe(raw.message); expect(value.rawError!.traceback).toBe(raw.traceback);
  });
  test("a long but genuine unknown exception class preserves its exact type as unsupported", () => {
    const type = "Custom".repeat(100), value = explainWithError(error({ type }));
    expect(value.status).toBe("unsupported"); expect(value.exceptionType).toBe(type); noActions(value);
  });
  test.each(["message", "traceback"] as const)("astral %s beyond its codepoint bound remains unavailable", (field) => {
    const limit = field === "message" ? 2048 : 8192;
    expect(explainWithError(error({ [field]: "🌟".repeat(limit + 1) })).status).toBe("unavailable");
  });
  test.each([null, 0, -1, 99, 1.5, NaN, Infinity])("unreliable reported line %s never highlights unrelated source", (line) => {
    const value = explainWithError(error({ line })); expect(value.status).toBe("explained"); expect(value.location.status).not.toBe("mapped");
    expect(value.location.line).toBeNull(); expect(value.rawError!.line).toBe(line);
  });
  test("blank lines have no mapping while CRLF and Unicode source lines stay exact", () => {
    expect(errorLocation("a=5\r\n   \r\nπ=10\r\n", 2).status).toBe("unsupported");
    expect(errorLocation("a=5\r\n   \r\nπ=10\r\n", 3)).toEqual({ status: "mapped", line: 3, sourceLine: "π=10" });
  });
  test.each(["workspaceId", "attemptId", "problemId", "contentVersion", "source", "sourceRevision"] as const)("evidence snapshot %s mismatch rejects stale error authority", (key) => {
    const changed = { ...snapshot, [key]: typeof snapshot[key] === "number" ? Number(snapshot[key]) + 1 : "changed" };
    const value = explainTeachingError(context, problem, evidence({ snapshot: changed }));
    expect(value.status).toBe("stale"); expect(value.explanation).toBeNull(); noActions(value);
    expect(sameTeachingSnapshot(snapshot, changed)).toBe(false);
  });
  test.each([{ latestRunId: "run-B" }, { runtimeEpoch: 3 }])("new execution correlation %j stales the earlier error", (changes) => {
    const value = explainTeachingError({ ...context, ...changes }, problem, evidence()); expect(value.status).toBe("stale"); noActions(value);
  });
  test.each([
    { workspaceId: "" }, { attemptId: "" }, { problemId: "other-problem" }, { contentVersion: 99 }, { sourceRevision: -1 }, { sourceRevision: 0.5 },
  ])("invalid current identity %j makes teaching help unavailable", (changes) => {
    const value = explainTeachingError({ ...context, snapshot: { ...snapshot, ...changes } }, problem, evidence());
    expect(value.status).toBe("unavailable"); noActions(value);
  });
  test.each([-1, NaN, 1.5])("invalid current epoch %s is unavailable", (runtimeEpoch) => {
    expect(explainTeachingError({ ...context, runtimeEpoch }, problem, evidence()).status).toBe("unavailable");
  });
  test.each([
    ["state run ID", state({ runId: "other-run" })],
    ["result run ID", state({ result: result({ runId: "other-run" }) })],
    ["result source", state({ result: result({ source: "print(15)" }) })],
    ["result status", state({ result: result({ status: "finished" }) })],
    ["missing result", state({ result: null })],
  ])("inconsistent %s does not create a teaching diagnosis", (_name, runtime) => {
    const value = explainTeachingError(context, problem, evidence({ state: runtime })); expect(value.status).toBe("unavailable"); noActions(value);
  });
  test.each(["loading", "running", "finished", "stopped", "timeout", "output_limit"] as const)("%s is not a Python-error diagnosis, even after source changes", (status) => {
    const execution = status === "finished" ? result({ status, error: null }) : status === "output_limit" ? result({ status }) : null;
    const runtime = state({ status, result: execution }), current = explainTeachingError(context, problem, evidence({ state: runtime }));
    expect(current.status).toBe("unavailable"); noActions(current);
    const edited = { ...context, snapshot: { ...snapshot, source: `${source}# edit`, sourceRevision: 1 } };
    expect(explainTeachingError(edited, problem, evidence({ state: runtime })).status).toBe("unavailable");
  });
  test("Debug error evidence is unavailable rather than current or stale normal-Run teaching", () => {
    const traceEvidence = evidence({ mode: "trace", state: state({ result: result({ mode: "trace" }) }) });
    const value = explainTeachingError(context, problem, traceEvidence); expect(value.status).toBe("unavailable"); noActions(value);
    expect(explainTeachingError({ ...context, snapshot: { ...snapshot, sourceRevision: 1 } }, problem, traceEvidence).status).toBe("unavailable");
    expect(explainTeachingError(context, problem, evidence({ state: traceEvidence.state })).status).toBe("unavailable");
  });
  test("absence of runtime evidence requires a fresh normal Run", () => {
    const value = explainTeachingError(context, problem); expect(value.status).toBe("unavailable"); noActions(value);
  });
  test("missing relevant authored Hint does not invent one or prevent the explanation", () => {
    const value = explainTeachingError(context, { ...problem, hints: [] }, evidence());
    expect(value.status).toBe("explained"); expect(value.actions.hint).toBeNull();
  });
  test.each(["ZeroDivisionError", "IndexError"])("%s offers no unrelated assignment/addition/print Hint", (type) => {
    const value = explainWithError(error({ type })); expect(value.status).toBe("explained"); expect(value.actions.hint).toBeNull();
  });
  test("code-revealing category content is never offered as a technical explanation Hint", () => {
    const value = explainTeachingError(context, { ...problem, hints: problem.hints.map((entry) => ({ ...entry, codeRevealing: true })) }, evidence());
    expect(value.status).toBe("explained"); expect(value.actions.hint).toBeNull();
  });
  test("unavailable or invalid authored registry preserves raw evidence and returns no invented text", () => {
    const registry = { ...pythonTeachingErrors, explanations: [] } as unknown as TeachingErrorRegistry;
    const value = explainTeachingError(context, problem, evidence(), registry);
    expect(value.status).toBe("unavailable"); expect(value.rawError).toEqual(error()); expect(value.rawMessage).toBe(error().message);
    expect(value.reason).toContain("authored teaching content is unavailable"); noActions(value);
  });
  test("viewing a technical explanation does not itself reveal any Hint or create assistance evidence", () => {
    const value = explainTeachingError(context, problem, evidence());
    expect(value).not.toHaveProperty("assistanceEvidence"); expect(value).not.toHaveProperty("hintRevealed"); expect(value.codeRevealing).toBe(false);
    const authored = problem.hints.find((entry) => entry.id === value.actions.hint!.id)!;
    const explicitReveal = recordHintReveal(problem, authored, snapshot.attemptId, "explicit-hint", "2026-10-06T00:00:00Z");
    expect(explicitReveal).toMatchObject({ attemptId: snapshot.attemptId, hintId: "add_hint_variables", category: "variables", strength: 2, band: "reasoning", codeRevealing: false, applied: false });
  });
  test("assessment and assistance classification for identical evidence are unchanged by explanation evaluation", () => {
    const assessmentSnapshot = { workspaceId: snapshot.workspaceId, sourceRevision: snapshot.sourceRevision, source, problemId: problem.id, contentVersion: problem.version, assessmentPolicyVersion: ASSESSMENT_POLICY };
    const runEvidence = { snapshot: assessmentSnapshot, runId: "run-A", limits: RUNTIME_LIMITS, state: state() };
    const before = assessProblem(assessmentSnapshot, problem, additionAssessment, runEvidence);
    const attemptContext = { attemptId: snapshot.attemptId, problemId: problem.id, contentVersion: problem.version, snapshot: assessmentSnapshot, latestRunId: "run-A" };
    const classify = () => classifyAttempt(attemptContext, { attemptId: snapshot.attemptId, problemId: problem.id, contentVersion: problem.version, assessment: before }, [], []);
    const classification = classify(); explainTeachingError(context, problem, evidence());
    expect(assessProblem(assessmentSnapshot, problem, additionAssessment, runEvidence)).toEqual(before); expect(classify()).toEqual(classification);
    expect(classification.functionalStatus).toBe("fail"); expect(classification.revealingRequestCount).toBe(0);
  });
  test("same inputs produce identical results and preserve all source, content and runtime bytes", () => {
    const current = structuredClone(context), run = evidence(), authored = structuredClone(pythonTeachingErrors), content = structuredClone(problem);
    const before = JSON.stringify({ current, run, authored, content }), first = explainTeachingError(current, content, run, authored);
    expect(explainTeachingError(current, content, run, authored)).toEqual(first);
    expect(JSON.stringify({ current, run, authored, content })).toBe(before); expect(first.snapshot.source).toBe(source);
    first.rawError!.message = "caller change"; expect(run.state.result!.error!.message).toBe(error().message);
  });
  test.each([
    { snapshot: { ...snapshot, sourceRevision: 1 } }, { snapshot: { ...snapshot, attemptId: "attempt-B" } },
    { latestRunId: "run-B" }, { runtimeEpoch: 3 },
  ])("action freshness rejects changed current state %j", (changes) => {
    const value = explainTeachingError(context, problem, evidence()); expect(isTeachingResultCurrent(value, { ...context, ...changes })).toBe(false);
  });
  test("unsupported policy version cannot authorise an action", () => {
    const value = explainTeachingError(context, problem, evidence());
    expect(isTeachingResultCurrent({ ...value, policyVersion: "future" as typeof TEACHING_ERROR_POLICY }, context)).toBe(false);
  });
});

describe("transient teaching-error source/run coordination", () => {
  test("normal Run pins its ID and accepts the later terminal result epoch", () => {
    const { coordinator } = loaded(); expect(coordinator.current()).toMatchObject({ status: "explained", runId: "run-A", runtimeEpoch: 2 });
    expect(coordinator.currentContext()).toEqual(context); expect(isTeachingResultCurrent(coordinator.current(), coordinator.currentContext())).toBe(true);
  });
  test.each(["manual edit", "Next Step", "Undo", "Reset"])("%s synchronously invalidates prior teaching and actions", () => {
    const { coordinator } = loaded(), old = coordinator.current(); coordinator.sourceChanged(`${source}# changed`);
    expect(coordinator.current().status).toBe("stale"); noActions(coordinator.current()); expect(isTeachingResultCurrent(old, coordinator.currentContext())).toBe(false);
    expect(coordinator.currentContext().snapshot.sourceRevision).toBe(1);
  });
  test("same-text model notification and Undo never revive the previous error authority", () => {
    const { coordinator } = loaded(), old = coordinator.current(); coordinator.sourceChanged(source); expect(coordinator.current().status).toBe("stale");
    coordinator.sourceChanged(`${source}# edit`); coordinator.sourceChanged(source);
    expect(coordinator.currentContext().snapshot.source).toBe(source); expect(coordinator.currentContext().snapshot.sourceRevision).toBe(3);
    expect(isTeachingResultCurrent(old, coordinator.currentContext())).toBe(false); expect(coordinator.current().status).toBe("stale");
  });
  test("loading and running source edits never invent an earlier Python error notice", () => {
    const { coordinator } = session(); start(coordinator); coordinator.sourceChanged(`${source}# edit`);
    expect(coordinator.current().status).toBe("unavailable"); expect(coordinator.current().exceptionType).toBeNull();
    complete(coordinator); expect(coordinator.current().status).toBe("stale");
  });
  test("editing after a successful Run remains unavailable, not a fabricated stale error", () => {
    const { coordinator } = session(); start(coordinator); complete(coordinator, { status: "finished", error: null, stdout: "15\n" });
    coordinator.sourceChanged(`${source}# edit`); expect(coordinator.current().status).toBe("unavailable"); expect(coordinator.current().rawError).toBeNull();
  });
  test("a new successful Run immediately supersedes the earlier NameError", () => {
    const { coordinator } = loaded(); start(coordinator, "run-B", 3);
    expect(coordinator.current().status).toBe("unavailable"); expect(coordinator.current().exceptionType).toBeNull();
    complete(coordinator, { runId: "run-B", status: "finished", error: null, stdout: "15\n" }, 4);
    expect(coordinator.current().status).toBe("unavailable"); expect(coordinator.currentContext().latestRunId).toBe("run-B");
  });
  test("a new TypeError replaces rather than merges the old NameError", () => {
    const { coordinator } = loaded(); start(coordinator, "run-B", 3);
    complete(coordinator, { runId: "run-B", error: error({ type: "TypeError", message: "incompatible types", traceback: "TypeError: incompatible types\n" }) }, 4);
    expect(coordinator.current()).toMatchObject({ status: "explained", exceptionType: "TypeError", authoredExplanationId: "python_error_type", runId: "run-B" });
    expect(coordinator.current().explanation).not.toContain("NameError");
  });
  test("Debug clears normal-Run teaching immediately and its own exception is not teaching authority", () => {
    const { coordinator } = loaded(); start(coordinator, "trace-B", 3, "trace"); complete(coordinator, { runId: "trace-B", mode: "trace" }, 4);
    expect(coordinator.current().status).toBe("unavailable"); noActions(coordinator.current());
    coordinator.sourceChanged(source); expect(coordinator.current().status).toBe("unavailable");
  });
  test("late old-run and duplicate terminal callbacks cannot overwrite the current result", () => {
    const { coordinator, values } = loaded(); start(coordinator, "run-B", 3); const count = values.length;
    complete(coordinator); expect(values).toHaveLength(count); expect(coordinator.currentContext().latestRunId).toBe("run-B");
    complete(coordinator, { runId: "run-B", error: error({ type: "TypeError" }) }, 4); const current = coordinator.current(), finalCount = values.length;
    complete(coordinator, { runId: "run-B", error: error({ type: "IndexError" }) }, 5); complete(coordinator, {}, 6);
    expect(values).toHaveLength(finalCount); expect(coordinator.current()).toEqual(current); expect(coordinator.currentContext().runtimeEpoch).toBe(4);
  });
  test.each(["loading", "running"] as const)("a second capture cannot replace active %s work", (status) => {
    const { coordinator } = session(); expect(coordinator.captureRun(source, "run")).toBe(true);
    coordinator.runtimeChanged(state({ status: "loading", result: null }), 1);
    if (status === "running") coordinator.runtimeChanged(state({ status, result: null }), 1);
    expect(coordinator.captureRun("print(15)", "run")).toBe(false); expect(coordinator.currentContext().snapshot.source).toBe(source);
    complete(coordinator); expect(coordinator.current().status).toBe("explained");
  });
  test("a second pending capture is rejected before the loading callback", () => {
    const { coordinator } = session(); expect(coordinator.captureRun(source, "run")).toBe(true); expect(coordinator.captureRun("changed", "run")).toBe(false);
    expect(coordinator.currentContext().snapshot.source).toBe(source);
  });
  test("older or malformed epochs cannot update runtime authority", () => {
    const { coordinator, values } = session(); start(coordinator, "run-A", 5); const count = values.length;
    for (const runtimeEpoch of [4, -1, 1.5, NaN]) complete(coordinator, {}, runtimeEpoch);
    expect(values).toHaveLength(count); expect(coordinator.current().status).toBe("unavailable"); complete(coordinator, {}, 6);
    expect(coordinator.current().status).toBe("explained"); expect(coordinator.currentContext().runtimeEpoch).toBe(6);
  });
  test("source change before loading rejects the uncaptured older execution", () => {
    const { coordinator } = session(); coordinator.captureRun(source, "run"); coordinator.sourceChanged("print(15)");
    coordinator.runtimeChanged(state({ status: "loading", result: null }), 1); complete(coordinator);
    expect(coordinator.current().status).toBe("unavailable"); expect(coordinator.currentContext().latestRunId).toBeNull();
  });
  test.each(["stopped", "timeout", "failed"] as const)("%s without a returned Python error does not invent explanation", (status) => {
    const { coordinator } = session(); start(coordinator); coordinator.runtimeChanged(state({ status, result: null }), 2);
    expect(coordinator.current().status).toBe("unavailable"); noActions(coordinator.current());
  });
  test("null-run source-limit failure is explicit unavailable and permits a new capture", () => {
    const { coordinator } = session(); coordinator.captureRun(source, "run"); coordinator.runtimeChanged(state({ status: "failed", runId: null, result: null }), 1);
    expect(coordinator.current().status).toBe("unavailable"); expect(coordinator.captureRun(source, "run")).toBe(true);
  });
  test("actual captured source updates correlation when an editor notification has not arrived", () => {
    const { coordinator } = session(), currentSource = "print(missing)\n"; start(coordinator);
    complete(coordinator); expect(coordinator.captureRun(currentSource, "run")).toBe(true);
    coordinator.runtimeChanged(state({ status: "loading", runId: "run-B", result: null }), 3);
    complete(coordinator, { runId: "run-B", source: currentSource, error: error({ line: 1 }) }, 4);
    expect(coordinator.current().status).toBe("explained"); expect(coordinator.current().snapshot).toMatchObject({ source: currentSource, sourceRevision: 1 });
  });
  test.each(["reload", "Start New Attempt", "local delete", "conflict replacement"])("%s starts a fresh coordinator without runtime teaching authority", () => {
    loaded(); const { coordinator } = session(); expect(coordinator.current().status).toBe("unavailable"); expect(coordinator.current().runId).toBeNull();
    expect(coordinator.current().rawError).toBeNull(); noActions(coordinator.current());
  });
  test("disposal prevents publication, source changes and late runtime updates", () => {
    const { coordinator, values } = loaded(), count = values.length, before = coordinator.currentContext(); coordinator.dispose();
    coordinator.sourceChanged("changed"); expect(coordinator.captureRun(source, "run")).toBe(false); complete(coordinator, { runId: "late" }, 10);
    expect(values).toHaveLength(count); expect(coordinator.currentContext()).toEqual(before);
  });
  test("returned context copies cannot mutate the live source or attempt identity", () => {
    const { coordinator } = loaded(), returned = coordinator.currentContext(); returned.snapshot.source = "changed"; returned.snapshot.attemptId = "another";
    expect(coordinator.currentContext()).toEqual(context); expect(coordinator.current().snapshot.source).toBe(source);
  });
});
