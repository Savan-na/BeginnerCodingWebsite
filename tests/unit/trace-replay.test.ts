import { describe, expect, test } from "vitest";
import { TraceReplayController, eventMeaning, isTraceCurrent, traceLine, traceSteps, variablesAt } from "../../lib/debugger/replay";
import { REPLAY_POLICY } from "../../lib/contracts/trace-replay";
import type { ExecutionResult, RuntimeState, TraceEvent } from "../../lib/contracts/runtime";
import { addTwoNumbers as problem } from "../../content/variables/add-two-numbers";
import type { SemanticRecognition } from "../../lib/contracts/semantic";
const source = "a=5\nb=10\nresult=a+b\nprint(result)\n";
const events: TraceEvent[] = [
  { event: "line", line: 1, locals: {} },
  { event: "line", line: 2, locals: { a: { kind: "int", display: "5" } } },
  { event: "line", line: 3, locals: { a: { kind: "int", display: "5" }, b: { kind: "int", display: "10" } } },
  { event: "line", line: 4, locals: { result: { kind: "int", display: "15" } } },
];
const result = (changes: Partial<ExecutionResult> = {}): ExecutionResult => ({ runId: "trace-A", source, mode: "trace", status: "finished", stdout: "15\n", stderr: "", error: null, trace: structuredClone(events), traceTruncated: false, ...changes });
const runtime = (changes: Partial<RuntimeState> = {}): RuntimeState => ({ status: "finished", runId: "trace-A", result: result(), message: "Finished", ...changes });
function session() { return new TraceReplayController({ attemptId: "attempt-A", problemId: problem.id, contentVersion: problem.version, source }, () => {}); }
function loaded(changes: Partial<ExecutionResult> = {}) { const c = session(); c.begin("trace"); c.runtimeChanged(runtime({ status: "loading", result: null })); c.runtimeChanged(runtime({ result: result(changes), status: changes.status ?? "finished" })); return c; }
describe("bounded replay policy", () => {
  test("trace carries policy, immutable exact source, attempt and unique run identity", () => {
    const c = loaded(), t = c.current().trace!; expect(t.context).toEqual({ attemptId: "attempt-A", problemId: problem.id, contentVersion: 1, source, revision: 0 }); expect(t.runId).toBe("trace-A"); expect(t.policyVersion).toBe(REPLAY_POLICY); expect(Object.isFrozen(t.events[1].locals.a)).toBe(true);
  });
  test("preserves event order and copies payload without mutating runtime", () => {
    const payload = result(), before = structuredClone(payload), c = session(); c.begin("trace"); c.runtimeChanged(runtime({ status: "loading", result: null })); c.runtimeChanged(runtime({ result: payload })); expect(payload).toEqual(before); payload.trace[1].locals.a.display = "999"; expect(c.current().trace!.events[1].locals.a.display).toBe("5"); expect(c.current().trace!.events.map((e) => e.line)).toEqual([1, 2, 3, 4]);
  });
  test("Previous and Next each move exactly one event, bounded at both ends", () => { const c = loaded(); c.navigate(-1); expect(c.current().index).toBe(0); c.navigate(1); expect(c.current().index).toBe(1); c.navigate(1); c.navigate(-1); expect(c.current().index).toBe(1); for (let i = 0; i < 10; i++) c.navigate(1); expect(c.current().index).toBe(3); });
  test("Play advances only through recorded events; Pause and last event stop movement", () => { const c = loaded(); c.play(); c.tick("trace-A"); expect(c.current().index).toBe(1); c.pause(); c.tick("trace-A"); expect(c.current().index).toBe(1); c.play(); c.tick("trace-A"); c.tick("trace-A"); expect(c.current().playing).toBe(false); expect(c.current().index).toBe(3); c.play(); expect(c.current().playing).toBe(false); });
  test("manual navigation pauses Play", () => { const c = loaded(); c.play(); c.navigate(1); expect(c.current().playing).toBe(false); });
  test("stale timer ID cannot advance a newer trace", () => { const c = loaded(); c.play(); c.tick("old-trace"); expect(c.current().index).toBe(0); });
  test("pre-line state does not manufacture assignment effect", () => { const t = loaded().current().trace!; expect(variablesAt(t, t.events[2]).find((v) => v.name === "result")!.value).toBeNull(); expect(variablesAt(t, t.events[3]).find((v) => v.name === "result")!.value!.display).toBe("15"); });
  test("missing value differs from captured Python None", () => { const c = loaded({ trace: [{ event: "line", line: 1, locals: {} }, { event: "line", line: 2, locals: { value: { kind: "NoneType", display: "None" } } }] }); const t = c.current().trace!; expect(variablesAt(t, t.events[0])[0].value).toBeNull(); expect(variablesAt(t, t.events[1])[0].value).toEqual({ kind: "NoneType", display: "None" }); });
  test("bounded displays are preserved without evaluation or repr", () => { const c = loaded({ trace: [{ event: "line", line: 2, locals: { deep: { kind: "list", display: "[<depth limit>, ...]" } } }] }); expect(variablesAt(c.current().trace!, c.current().trace!.events[0])[0].value!.display).toBe("[<depth limit>, ...]"); });
  test.each(["manual edit", "Next Step", "Undo", "Reset"])("%s invalidates trace and playback synchronously", () => { const c = loaded(); c.play(); c.sourceChanged(source + "# edit"); expect(c.current().status).toBe("stale"); expect(c.current().trace).toBeNull(); expect(c.current().playing).toBe(false); c.tick("trace-A"); expect(c.current().index).toBe(0); });
  test("Undo or even same-text model change never revives trace", () => { const c = loaded(), t = c.current().trace!; c.sourceChanged(source); expect(isTraceCurrent(t, c.sourceContext())).toBe(false); c.sourceChanged(source + "#x"); c.sourceChanged(source); expect(isTraceCurrent(t, c.sourceContext())).toBe(false); });
  test.each(["attemptId", "problemId", "source", "revision", "contentVersion"] as const)("%s participates in trace freshness", (key) => { const c = loaded(), ctx = c.sourceContext(); const changed = { ...ctx, [key]: typeof ctx[key] === "number" ? Number(ctx[key]) + 1 : "other" }; expect(isTraceCurrent(c.current().trace!, changed)).toBe(false); });
  test("new controller for reload/new/delete/restoration starts without trace", () => { loaded(); expect(session().current().status).toBe("idle"); expect(session().current().trace).toBeNull(); });
  test("normal Run discards old trace and cannot manufacture events", () => { const c = loaded(); c.begin("run"); c.runtimeChanged(runtime({ result: result({ mode: "run" }) })); expect(c.current().trace).toBeNull(); });
  test("new Debug supersedes old; late old result cannot overwrite current replay", () => { const c = loaded(); c.begin("trace"); c.runtimeChanged(runtime({ status: "loading", runId: "trace-B", result: null })); c.runtimeChanged(runtime()); expect(c.current().status).toBe("collecting"); c.runtimeChanged(runtime({ runId: "trace-B", result: result({ runId: "trace-B" }) })); expect(c.current().trace!.runId).toBe("trace-B"); c.runtimeChanged(runtime()); expect(c.current().trace!.runId).toBe("trace-B"); });
  test("source edit during collection rejects captured result", () => { const c = session(); c.begin("trace"); c.runtimeChanged(runtime({ status: "loading", result: null })); c.sourceChanged(source + "# edit"); c.runtimeChanged(runtime()); expect(c.current().status).toBe("stale"); });
  test.each(["stopped", "timeout", "failed"] as const)("%s without returned events is unavailable", (status) => { const c = session(); c.begin("trace"); c.runtimeChanged(runtime({ status: "loading", result: null })); c.runtimeChanged(runtime({ status, result: null })); expect(c.current().status).toBe("unavailable"); expect(c.current().trace).toBeNull(); });
  test("empty trace has no navigation or invalid indices", () => { const c = loaded({ trace: [] }); expect(c.current().status).toBe("empty"); c.play(); c.navigate(1); expect(c.current().index).toBe(0); expect(c.current().playing).toBe(false); });
  test("failed execution retains actual exception events without invented continuation", () => { const exception: TraceEvent = { event: "exception", line: 4, locals: {} }; const c = loaded({ status: "failed", trace: [...events, exception] }); expect(c.current().trace!.outcome).toBe("failed"); expect(c.current().trace!.events.at(-1)).toEqual(exception); });
  test("capped trace retains cap independently from execution outcome", () => { const t = loaded({ traceTruncated: true }).current().trace!; expect(t.truncated).toBe(true); expect(t.outcome).toBe("finished"); expect(t.events).toHaveLength(4); });
  test.each([0, -1, 100, 1.5, NaN])("invalid source line %s returns explicit unsupported mapping", (line) => { expect(traceLine(source, { ...events[0], line }).status).toBe("unsupported"); });
  test("blank line mapping is unsupported, CRLF and Unicode remain exact", () => { expect(traceLine("a=5\r\n\r\nπ=10", { ...events[0], line: 2 }).status).toBe("unsupported"); expect(traceLine("a=5\r\n\r\nπ=10", { ...events[0], line: 3 })).toEqual({ status: "mapped", source: "a=5\r\n\r\nπ=10", line: 3, text: "π=10" }); });
  test("all captured event kinds retain their distinct meanings", () => { expect(eventMeaning.line).toContain("Before"); expect(eventMeaning.call).toContain("Entering"); expect(eventMeaning.return).toContain("unwinding"); expect(eventMeaning.exception).toContain("exception"); });
  test("mapping requires current high-confidence authored evidence, never arbitrary events", () => {
    const c = loaded(), t = c.current().trace!;
    const recognition: SemanticRecognition = { schemaVersion: 1, policyVersion: "addition-structural-v1", problemId: problem.id, contentVersion: 1, source, syntaxBlocked: false, issues: [], steps: [{ stepId: "add_step_sum", recogniserId: "stored_input_sum", prerequisiteIds: [], prerequisitesSatisfied: true, status: "completed", confidence: "high", reason: "Evidence", evidence: [{ id: "e", nodeType: "assignment", range: { start: 9, end: 19, line: 3, column: 1 }, dependencyIds: [], reason: "Stored sum" }] }], actions: { calculation: { status: "absent", confidence: "high", reason: "", evidence: [] }, storage: { status: "absent", confidence: "high", reason: "", evidence: [] }, output: { status: "absent", confidence: "high", reason: "", evidence: [] } }, recognisedStepIds: [] };
    expect(traceSteps(t, c.sourceContext(), t.events[2], recognition, problem)).toEqual(["add_step_sum"]);
    expect(traceSteps(t, c.sourceContext(), t.events[0], recognition, problem)).toEqual([]);
    expect(traceSteps(t, c.sourceContext(), { ...t.events[2], event: "return" }, recognition, problem)).toEqual([]);
    expect(traceSteps(t, c.sourceContext(), t.events[2], { ...recognition, source: "stale" }, problem)).toEqual([]);
    expect(traceSteps(t, c.sourceContext(), t.events[2], { ...recognition, issues: [{ kind: "unsupported", reason: "Unknown" }] }, problem)).toEqual([]);
  });
  test("same event sequence and controls give deterministic source-preserving state", () => { const a = loaded(), b = loaded(); for (const c of [a, b]) { c.navigate(1); c.play(); c.tick("trace-A"); c.pause(); c.navigate(-1); } expect(a.current()).toEqual(b.current()); expect(a.sourceContext().source).toBe(source); });
  test.each([{ source: "old source" }, { mode: "run" as const }, { runId: "other" }])("mismatched result cannot become a trace: %j", (changes) => { expect(loaded(changes).current().status).toBe("unavailable"); });
  test("unsupported replay policy cannot be used as current", () => { const c = loaded(); expect(isTraceCurrent({ ...c.current().trace!, policyVersion: "future" as typeof REPLAY_POLICY }, c.sourceContext())).toBe(false); });
});
