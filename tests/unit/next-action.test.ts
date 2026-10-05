import { beforeAll, afterAll, expect, it } from "vitest";
import { Parser, Language } from "web-tree-sitter";
import { resolve } from "node:path";
import { addTwoNumbers as problem } from "../../content/variables/add-two-numbers";
import { snapshotSyntax } from "../../lib/parser/syntax-snapshot";
import { recogniseProblem } from "../../lib/step-engine/recognise";
import { selectNextAction, isProposalCurrent } from "../../lib/step-engine/select-next-action";
import type { LatestRuntimeEvidence } from "../../lib/contracts/next-action";

let parser: Parser;
beforeAll(async () => { await Parser.init(); parser = new Parser(); parser.setLanguage(await Language.load(resolve("node_modules/tree-sitter-python/tree-sitter-python.wasm"))); });
afterAll(() => parser?.delete());
function recognise(source: string) {
  const tree = parser.parse(source)!;
  try { return recogniseProblem(snapshotSyntax(source, tree.rootNode), problem); } finally { tree.delete(); }
}
function select(source: string, runtime?: LatestRuntimeEvidence) { return selectNextAction(source, problem, recognise(source), runtime); }
function failedRun(source: string): LatestRuntimeEvidence {
  return { problemId: problem.id, contentVersion: problem.version, result: { source, runId: "run-current", mode: "run", status: "failed", stdout: "", stderr: "", trace: [], traceTruncated: false,
    error: { type: "NameError", message: "name 'missing' is not defined", line: 1, traceback: "NameError: name 'missing' is not defined" } } };
}
const cases = [
  ["", "add_step_first"], ["# starting\n", "add_step_first"], ["first_number = 5", "add_step_second"],
  ["x=5", "add_step_second"], ["a=5\nb=10", "add_step_sum"], ["b=10\na=5", "add_step_sum"],
  ["a=5\nb=10\nprint(a+b)", "add_step_sum"], ["x=5\ny=10\nanswer=x+y", "add_step_output"],
  ["one=5; two=10; combined=one+two", "add_step_output"],
] as const;
for (const [source, stepId] of cases) it(`selects only ${stepId} for ${JSON.stringify(source)}`, () => {
  const recognition = recognise(source), proposal = selectNextAction(source, problem, recognition);
  expect(proposal).toMatchObject({ kind: "semantic", status: "proposed", stepId, confidence: "high", source });
  expect(proposal.prerequisiteIds.every((id) => recognition.recognisedStepIds.includes(id))).toBe(true);
  expect(proposal).not.toHaveProperty("steps"); expect(proposal).not.toHaveProperty("edits"); expect(proposal).not.toHaveProperty("range");
});
for (const source of ["x=5\ny=10\nanswer=x+y\nprint(answer)", "b=10;a=5;total=b+a;print(total)"]) it("structural completion creates no extra work", () => {
  expect(select(source)).toMatchObject({ kind: "none", status: "structurally-complete", futureChange: "none" });
  expect(select(source)).not.toHaveProperty("stepId");
});
for (const source of ["a=5\nb=", "result = a +", "print("]) it(`syntax wins over runtime and graph: ${source}`, () => {
  const proposal = select(source, failedRun(source));
  expect(proposal).toMatchObject({ kind: "syntax-recovery", recoveryReason: "incomplete-syntax", futureChange: "completion" });
  expect(proposal).not.toHaveProperty("stepId");
});
it("matching known runtime blocker takes priority over incomplete semantic dependencies", () => {
  const source = "print(missing)", runtime = failedRun(source);
  expect(select(source, runtime)).toMatchObject({ kind: "runtime-recovery", recoveryReason: "matching-name-error", futureChange: "repair", evidenceIds: ["runtime:run-current:error"] });
});
it("ignores a runtime result from earlier source", () => {
  expect(select("a=5", failedRun("print(missing)"))).toMatchObject({ kind: "semantic", stepId: "add_step_second", latestRunId: null });
});
it("ignores a runtime result for another problem/version", () => {
  const runtime = failedRun("a=5"); runtime.contentVersion = 2;
  expect(select("a=5", runtime).kind).toBe("semantic");
  runtime.contentVersion = 1; runtime.problemId = "other";
  expect(select("a=5", runtime).kind).toBe("semantic");
});
it("does not infer an unsupported runtime diagnosis", () => {
  const runtime = failedRun("a=5"); runtime.result.error!.type = "TypeError";
  expect(select("a=5", runtime)).toMatchObject({ kind: "hint", category: "tools", hintId: "add_hint_tools" });
});
it("does not recover from malformed NameError evidence", () => {
  const runtime = failedRun("a=5"); runtime.result.error!.line = 999;
  expect(select("a=5", runtime).kind).toBe("hint");
});
for (const source of ["a,b=5,10", "a=5\nb=10\nc=20", "a=5\nb=10\ntotal=sum([a,b])\nprint(total)"]) it(`uncertainty uses authored help for ${source}`, () => {
  expect(select(source)).toMatchObject({ kind: "hint", category: "logic", hintId: "add_hint_logic", futureChange: "none" });
});
it("unresolved source-order dependencies use help, not a duplicate later assignment", () => {
  expect(select("a=5\ntotal=a+b\nb=10")).toMatchObject({ kind: "hint", category: "variables", hintId: "add_hint_variables" });
});
it("stale recognition wins before even a matching runtime blocker", () => {
  expect(selectNextAction("print(missing)", problem, recognise("a=5"), failedRun("print(missing)")).kind).toBe("hint");
});
it("rejects unsupported recognition policy versions", () => {
  const recognition = recognise("a=5");
  Object.assign(recognition, { policyVersion: "unverified-v2" });
  expect(selectNextAction("a=5", problem, recognition).kind).toBe("hint");
});
it("never trusts inconsistent completed/prerequisite evidence", () => {
  const recognition = recognise("a=5");
  recognition.steps[2].status = "completed";
  expect(selectNextAction("a=5", problem, recognition).kind).toBe("hint");
});
it("does not invent help when authored hints are absent", () => {
  const source = "a,b=5,10";
  expect(selectNextAction(source, { ...problem, hints: [] }, recognise(source))).toMatchObject({ kind: "hint", status: "unavailable", hintId: null, category: null });
});
it("uses authored eligibility and order, not canonical Python names or source text", () => {
  const source = "";
  const reordered = { ...problem, steps: [problem.steps[1], problem.steps[0], ...problem.steps.slice(2)] };
  expect(selectNextAction(source, reordered, recognise(source))).toMatchObject({ kind: "semantic", stepId: "add_step_second" });
});
it("direct print selects completion of storage with verified input prerequisites", () => {
  expect(select("a=5\nb=10\nprint(a+b)")).toMatchObject({ kind: "semantic", stepId: "add_step_sum", futureChange: "completion", prerequisiteIds: ["add_step_first", "add_step_second"] });
});
it("same evidence gives the same proposal without mutating inputs", () => {
  const source = "a=5", recognition = recognise(source), runtime = failedRun(source);
  const before = JSON.stringify({ source, problem, recognition, runtime });
  expect(selectNextAction(source, problem, recognition, runtime)).toEqual(selectNextAction(source, problem, recognition, runtime));
  expect(JSON.stringify({ source, problem, recognition, runtime })).toBe(before);
});
it("rejects stale source, content and newer runtime evidence", () => {
  const source = "print(missing)", runtime = failedRun(source), proposal = select(source, runtime);
  expect(isProposalCurrent(proposal, source, problem, runtime)).toBe(true);
  expect(isProposalCurrent(proposal, source + " # edit", problem, runtime)).toBe(false);
  expect(isProposalCurrent(proposal, source, { ...problem, version: 2 }, runtime)).toBe(false);
  expect(isProposalCurrent(proposal, source, problem, { ...runtime, result: { ...runtime.result, runId: "new-run" } })).toBe(false);
  expect(isProposalCurrent(select("a=5"), "a=5", problem, failedRun("a=5"))).toBe(false);
});
