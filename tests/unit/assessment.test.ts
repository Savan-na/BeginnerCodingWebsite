import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { Parser, Language } from "web-tree-sitter";
import { resolve } from "node:path";
import { addTwoNumbers as problem } from "../../content/variables/add-two-numbers";
import { additionAssessment as profile } from "../../content/variables/add-two-numbers-assessment";
import { validateAdditionAssessment } from "../../content/schema/addition-assessment";
import { snapshotSyntax } from "../../lib/parser/syntax-snapshot";
import { recogniseProblem } from "../../lib/step-engine/recognise";
import { assessProblem } from "../../lib/assessment/assess";
import { ASSESSMENT_POLICY, type AssessmentSnapshot, type ProblemAssessment, type RuntimeAssessmentEvidence } from "../../lib/contracts/assessment";
import type { ExecutionResult, RuntimeState } from "../../lib/contracts/runtime";
import type { SemanticRecognition } from "../../lib/contracts/semantic";
import { AssessmentSession } from "../../features/assessment/session";
import { RUNTIME_LIMITS } from "../../features/runtime/limits";

let parser: Parser;
beforeAll(async () => {
  await Parser.init(); parser = new Parser();
  parser.setLanguage(await Language.load(resolve("node_modules/tree-sitter-python/tree-sitter-python.wasm")));
});
afterAll(() => parser?.delete());
afterEach(() => vi.useRealTimers());
const canonical = "a=5\nb=10\nresult=a+b\nprint(result)\n";
const direct = "a=5\nb=10\nprint(a+b)\n";
const objective = "add_objective_stored_sum";
function recognise(source: string): SemanticRecognition {
  const tree = parser.parse(source)!;
  try { return recogniseProblem(snapshotSyntax(source, tree.rootNode), problem); } finally { tree.delete(); }
}
function snapshot(source = canonical): AssessmentSnapshot {
  return { workspaceId: "visit-1", sourceRevision: 1, source, problemId: problem.id, contentVersion: problem.version, assessmentPolicyVersion: ASSESSMENT_POLICY };
}
function result(source = canonical, stdout = "15\n", changes: Partial<ExecutionResult> = {}): ExecutionResult {
  return { source, stdout, stderr: "", runId: "run-1", mode: "run", status: "finished", error: null, trace: [], traceTruncated: false, ...changes };
}
function runtime(current: AssessmentSnapshot, execution = result(current.source)): RuntimeAssessmentEvidence {
  return { snapshot: current, runId: execution.runId, limits: RUNTIME_LIMITS,
    state: { status: execution.status, runId: execution.runId, result: execution, message: "Runtime evidence fixture" } };
}
function check(source: string, stdout = "15\n", changes: Partial<ExecutionResult> = {}) {
  const current = snapshot(source);
  return assessProblem(current, problem, profile, runtime(current, result(source, stdout, changes)), { snapshot: current, recognition: recognise(source) });
}

describe("independent authored assessment with real Tree-sitter evidence", () => {
  it.each([
    [canonical, "15\n", "pass", "pass"],
    [direct, "15\n", "pass", "fail"],
    ["print(15)", "15\n", "pass", "fail"],
    [canonical.replace("b=10", "b=11"), "16\n", "fail", "pass"],
    ["print(12)", "12\n", "fail", "fail"],
    ['print("debug")\nprint(15)', "debug\n15\n", "fail", "fail"],
  ])("keeps both dimensions separate for %s", (source, output, functional, concept) => {
    const value = check(source, output);
    expect(value.functional.status).toBe(functional); expect(value.concept.status).toBe(concept);
    expect(value).not.toHaveProperty("correct");
    expect(value.concept.requiredObjectiveIds).toEqual([objective]);
    expect(value.concept.satisfiedObjectiveIds).toEqual(concept === "pass" ? [objective] : []);
    expect(value.concept.missingObjectiveIds).toEqual(concept === "fail" ? [objective] : []);
  });
  it.each([
    "x=5\ny=10\nanswer=x+y\nprint(answer)",
    "second=10\nfirst=5\ntotal=first+second\nprint(total)",
    "# 🌏\r\nα=5\r\nβ=10\r\nσύνολο=α+β\r\nprint(σύνολο)\r\n",
    "a=5; b=10; total=(b+a); print((total))",
    "a=5 # first\n\nb = 10\nresult = a + b # keep\nprint( result )",
  ])("uses dataflow rather than canonical spelling: %s", (source) => {
    const value = check(source); expect(value.concept.status).toBe("pass");
    expect(value.concept.evidenceIds).toHaveLength(5);
  });
  it("explains the direct-print concept gap without erasing functional success", () => {
    const value = check(direct);
    expect(value.concept.reason).toContain("printed directly"); expect(value.functional.status).toBe("pass");
  });
  it.each([
    "a=5\nb=10\na=a+b\nprint(a)",
    "a=5\nb=10\nresult=a+b\nresult=15\nprint(result)",
    "a=5\nb=10\nresult=a+b\nprint(a+b)",
    "a=5\nb=10\nprint(a+b)\nresult=a+b",
    "a=5\nresult=a+b\nb=10\nprint(result)",
  ])("does not infer missing distinct storage/output provenance: %s", (source) => {
    expect(check(source).concept.status).toBe("fail");
  });
  it.each(["a,b=5,10\nresult=a+b\nprint(result)", "print(sum([5,10]))", "a=5\nb=10\nc=20"]) ("keeps unsupported or ambiguous code uncertain: %s", (source) => {
    const value = check(source);
    expect(value.concept.status).toBe("uncertain"); expect(value.concept.missingObjectiveIds).toEqual([]);
    expect(value.concept.uncertainObjectiveIds).toEqual([objective]);
  });
  it("keeps concept evidence independent of a later NameError", () => {
    const value = check(canonical + "print(missing)", "15\n", { status: "failed", error: { type: "NameError", message: "name 'missing' is not defined", traceback: "original traceback", line: 5 } });
    expect(value.functional.status).toBe("fail"); expect(value.functional.error?.traceback).toBe("original traceback");
    expect(value.concept.status).toBe("pass");
  });
  it("an undefined operand does not demonstrate the stored-result objective", () => {
    const value = check("a=5\nb=10\nresult=a+missing\nprint(result)", "", { status: "failed", error: { type: "NameError", message: "missing", traceback: "error", line: 3 } });
    expect(value.functional.status).toBe("fail"); expect(value.concept.status).toBe("fail");
  });
  it.each(["a=5\nb=", "result=a+", "print("]) ("partial syntax only supports partial evidence: %s", (source) => {
    const value = check(source, "", { status: "failed", error: { type: "SyntaxError", message: "incomplete", traceback: "error", line: 1 } });
    expect(value.functional.status).toBe("fail"); expect(value.concept.status).toBe("fail");
  });
  it("supported structure remains demonstrated before a later syntax blocker, independently of execution", () => {
    const value = check(canonical + "print(", "", { status: "failed", error: { type: "SyntaxError", message: "incomplete", traceback: "error", line: 5 } });
    expect(value.functional.status).toBe("fail"); expect(value.concept.status).toBe("pass");
  });
  it.each(["15", "15\r\n", " 15\n", "15 \n", "15\n\n", "\n15\n", "debug\n15\n", "15.0\n", ""]) ("exact stdout rejects %j", (output) => {
    expect(check(canonical, output).functional.status).toBe("fail");
  });
  it("stderr remains evidence but is not an extra stdout criterion", () => {
    const value = check(canonical, "15\n", { stderr: "diagnostic\n" });
    expect(value.functional.status).toBe("pass"); expect(value.functional.observedStderr).toBe("diagnostic\n");
  });
  it("a fresh structural pass without execution is explicitly not-run", () => {
    const current = snapshot(); const value = assessProblem(current, problem, profile, undefined, { snapshot: current, recognition: recognise(canonical) });
    expect(value.functional.status).toBe("not-run"); expect(value.concept.status).toBe("pass");
  });
  it.each([
    { source: canonical + "# edit" }, { sourceRevision: 2 }, { workspaceId: "visit-2" },
    { problemId: "other" }, { contentVersion: 2 }, { assessmentPolicyVersion: "unverified" },
  ])("rejects runtime and recognition with changed correlation %j", (changes) => {
    const current = snapshot(), older = { ...current, ...changes } as AssessmentSnapshot;
    const value = assessProblem(current, problem, profile, runtime(older), { snapshot: older, recognition: recognise(older.source) });
    expect(value.functional.status).toBe("stale"); expect(value.concept.status).toBe("unavailable");
  });
  it("rejects mismatched raw source/run evidence even inside a matching envelope", () => {
    const current = snapshot(); const execution = runtime(current); execution.state.result!.runId = "older";
    expect(assessProblem(current, problem, profile, execution).functional.status).toBe("unavailable");
    const recognition = recognise("print(15)");
    expect(assessProblem(current, problem, profile, undefined, { snapshot: current, recognition }).concept.status).toBe("unavailable");
  });
  it("parser failure stays unavailable rather than claiming an objective is absent", () => {
    const current = snapshot(); expect(assessProblem(current, problem, profile, undefined, { snapshot: current, recognition: null }).concept.status).toBe("unavailable");
  });
  it("does not trust a cached list of recognised steps", () => {
    const current = snapshot(direct), recognition = recognise(direct); recognition.recognisedStepIds = problem.steps.map((step) => step.id);
    expect(assessProblem(current, problem, profile, undefined, { snapshot: current, recognition }).concept.status).toBe("fail");
  });
  it.each(["dependency", "range", "action"])("rejects inconsistent completed %s evidence", (kind) => {
    const current = snapshot(), recognition = recognise(canonical);
    if (kind === "dependency") recognition.steps[3].evidence[0].dependencyIds = [recognition.steps[0].evidence[0].id];
    if (kind === "range") recognition.steps[2].evidence[0].range.end = canonical.length + 1;
    if (kind === "action") recognition.actions.storage.status = "absent";
    expect(assessProblem(current, problem, profile, undefined, { snapshot: current, recognition }).concept.status).toBe("uncertain");
  });
  it("rejects unknown recognition policies and changed graph references", () => {
    const current = snapshot(), recognition = recognise(canonical);
    recognition.steps[2].prerequisiteIds = [];
    expect(assessProblem(current, problem, profile, undefined, { snapshot: current, recognition }).concept.status).toBe("unavailable");
    const unknown = { ...recognise(canonical), policyVersion: "new-policy" } as unknown as SemanticRecognition;
    expect(assessProblem(current, problem, profile, undefined, { snapshot: current, recognition: unknown }).concept.status).toBe("unavailable");
  });
  it.each([
    ["loading", "not-run"], ["running", "not-run"], ["stopped", "unavailable"], ["failed", "unavailable"], ["timeout", "fail"],
  ] as const)("reports runtime %s as %s without inventing a result", (status, expected) => {
    const current = snapshot(), execution = runtime(current); execution.state = { status, runId: execution.runId, result: null, message: "runtime status" };
    expect(assessProblem(current, problem, profile, execution).functional.status).toBe(expected);
  });
  it("output limits, incorrect bounds and trace-only evidence cannot pass", () => {
    expect(check(canonical, "15\n", { status: "output_limit" }).functional.status).toBe("fail");
    expect(check(canonical, "x".repeat(64 * 1024 + 1)).functional.status).toBe("fail");
    expect(check(canonical, "15\n", { mode: "trace" }).functional.status).toBe("unavailable");
    const current = snapshot(), execution = runtime(current); execution.limits = { ...RUNTIME_LIMITS, timeoutMs: 10_000 };
    expect(assessProblem(current, problem, profile, execution).functional.status).toBe("unavailable");
  });
  it("validates the profile without rewriting the authored problem", () => {
    expect(validateAdditionAssessment(profile, problem)).toEqual(profile);
    for (const patch of [{ contentVersion: 2 }, { outputComparison: "trim" }, { objectiveId: "missing" }, { inputStepIds: ["add_step_first", "add_step_first"] }]) {
      expect(() => validateAdditionAssessment({ ...profile, ...patch }, problem)).toThrow();
    }
    const changed = structuredClone(problem); changed.functionalTests[0].expectedStdout = "16\n";
    const value = assessProblem(snapshot(), changed, profile);
    expect(value.functional.status).toBe("unavailable"); expect(value.concept.status).toBe("unavailable");
  });
  it("is deterministic, preserves all inputs, and has no assistance/classification input", () => {
    const current = snapshot(), execution = runtime(current), recognition = { snapshot: current, recognition: recognise(canonical) };
    const before = JSON.stringify({ current, execution, recognition, problem, profile });
    const first = assessProblem(current, problem, profile, execution, recognition);
    expect(assessProblem(current, problem, profile, execution, recognition)).toEqual(first);
    expect(JSON.stringify({ current, execution, recognition, problem, profile })).toBe(before);
    expect(JSON.stringify(first)).not.toMatch(/Independent|Supported|mastery|assistance/);
  });
});

describe("assessment evidence coordination", () => {
  function session(analyse = async (source: string) => recognise(source)) {
    vi.useFakeTimers(); const values: ProblemAssessment[] = [];
    const coordinator = new AssessmentSession(problem, profile, canonical, "visit-1", (value) => values.push(value), analyse);
    coordinator.start(); return { coordinator, values };
  }
  function run(coordinator: AssessmentSession, source = canonical, id = "run-1") {
    expect(coordinator.captureRun(source)).toBe(true);
    coordinator.runtimeChanged({ status: "loading", runId: id, result: null, message: "loading" });
    coordinator.runtimeChanged({ status: "running", runId: id, result: null, message: "running" });
    const execution = result(source, "15\n", { runId: id });
    const finished: RuntimeState = { status: "finished", runId: id, result: execution, message: "finished" };
    coordinator.runtimeChanged(finished); return finished;
  }
  it("edit and exact-text undo keep historical success stale while recognition refreshes", async () => {
    const { coordinator } = session(); await vi.advanceTimersByTimeAsync(150); run(coordinator);
    expect(coordinator.current().functional.status).toBe("pass");
    coordinator.sourceChanged(direct); expect(coordinator.current().functional.status).toBe("stale");
    expect(coordinator.current().concept.status).toBe("unavailable"); await vi.advanceTimersByTimeAsync(150);
    expect(coordinator.current().concept.status).toBe("fail");
    coordinator.sourceChanged(canonical); await vi.advanceTimersByTimeAsync(150);
    expect(coordinator.current().concept.status).toBe("pass"); expect(coordinator.current().functional.status).toBe("stale");
    run(coordinator, canonical, "run-2"); expect(coordinator.current().functional.status).toBe("pass"); coordinator.dispose();
  });
  it("drops asynchronous recognition for an older revision even when exact source is restored", async () => {
    const waiting: Array<{ source: string; resolve: (value: SemanticRecognition) => void }> = [];
    const { coordinator } = session((source) => new Promise((resolve) => waiting.push({ source, resolve })));
    await vi.advanceTimersByTimeAsync(150); coordinator.sourceChanged(direct); await vi.advanceTimersByTimeAsync(150);
    coordinator.sourceChanged(canonical); await vi.advanceTimersByTimeAsync(150);
    waiting[0].resolve(recognise(canonical)); await Promise.resolve(); expect(coordinator.current().concept.status).toBe("unavailable");
    waiting[2].resolve(recognise(canonical)); await Promise.resolve(); expect(coordinator.current().concept.status).toBe("pass");
    waiting[1].resolve(recognise(direct)); await Promise.resolve(); expect(coordinator.current().concept.status).toBe("pass"); coordinator.dispose();
  });
  it("an edit during execution makes the eventual runtime result stale", () => {
    const { coordinator } = session(); coordinator.captureRun(canonical);
    coordinator.runtimeChanged({ status: "loading", runId: "run-1", result: null, message: "loading" });
    coordinator.sourceChanged(direct);
    coordinator.runtimeChanged({ status: "finished", runId: "run-1", result: result(), message: "finished" });
    expect(coordinator.current().functional.status).toBe("stale"); coordinator.dispose();
  });
  it("rejects late old-run and duplicate terminal messages after a newer Run starts", () => {
    const { coordinator } = session(); const old = run(coordinator);
    coordinator.captureRun(canonical); coordinator.runtimeChanged({ status: "loading", runId: "run-2", result: null, message: "loading" });
    coordinator.runtimeChanged(old); expect(coordinator.current().functional.status).toBe("not-run");
    coordinator.runtimeChanged({ status: "finished", runId: "run-2", result: result(canonical, "16\n", { runId: "run-2" }), message: "finished" });
    coordinator.runtimeChanged({ ...old, runId: "run-2", result: result(canonical, "15\n", { runId: "run-2" }) });
    expect(coordinator.current().functional.status).toBe("fail"); coordinator.dispose();
  });
  it("does not capture duplicate Run while active and recovers after Stop", () => {
    const { coordinator } = session(); coordinator.captureRun(canonical);
    coordinator.runtimeChanged({ status: "loading", runId: "run-1", result: null, message: "loading" });
    expect(coordinator.captureRun(canonical)).toBe(false);
    coordinator.runtimeChanged({ status: "stopped", runId: "run-1", result: null, message: "stopped" });
    expect(coordinator.current().functional.status).toBe("unavailable");
    run(coordinator, canonical, "run-2"); expect(coordinator.current().functional.status).toBe("pass"); coordinator.dispose();
  });
  it("handles parser failure without preventing a real runtime evidence check", async () => {
    const { coordinator } = session(async () => { throw new Error("parser unavailable"); });
    await vi.advanceTimersByTimeAsync(150); expect(coordinator.current().concept.status).toBe("unavailable");
    run(coordinator); expect(coordinator.current().functional.status).toBe("pass"); coordinator.dispose();
  });
  it("handles a rejected oversized source without getting stuck awaiting a run ID", () => {
    const { coordinator } = session(); coordinator.captureRun(canonical);
    coordinator.runtimeChanged({ status: "failed", runId: null, result: null, message: "Source exceeds bounds" });
    expect(coordinator.current().functional.status).toBe("unavailable"); run(coordinator); expect(coordinator.current().functional.status).toBe("pass"); coordinator.dispose();
  });
  it("disposal prevents outstanding recognition from publishing", async () => {
    let resolve!: (value: SemanticRecognition) => void;
    const { coordinator, values } = session(() => new Promise((r) => { resolve = r; }));
    await vi.advanceTimersByTimeAsync(150); const count = values.length; coordinator.dispose();
    resolve(recognise(canonical)); await Promise.resolve(); expect(values).toHaveLength(count);
  });
});
