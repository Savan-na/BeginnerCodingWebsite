import { beforeAll, afterAll, expect, it } from "vitest";
import { Parser, Language } from "web-tree-sitter";
import { resolve } from "node:path";
import { addTwoNumbers as problem } from "../../content/variables/add-two-numbers";
import { snapshotSyntax } from "../../lib/parser/syntax-snapshot";
import { recogniseProblem } from "../../lib/step-engine/recognise";
import { selectNextAction } from "../../lib/step-engine/select-next-action";
import { planSafeEdit, candidateSource, isPlanCurrent } from "../../lib/step-engine/plan-safe-edit";
import type { PlanningInput, EditPlan, StructuralParser } from "../../lib/contracts/edit-plan";
import type { LatestRuntimeEvidence } from "../../lib/contracts/next-action";
import { additionPlanning } from "../../content/variables/add-two-numbers-planning";
import { validateAdditionPlanning } from "../../content/schema/addition-planning";

let parser: Parser;
beforeAll(async () => { await Parser.init(); parser = new Parser(); parser.setLanguage(await Language.load(resolve("node_modules/tree-sitter-python/tree-sitter-python.wasm"))); });
afterAll(() => parser?.delete());
const parse: StructuralParser = async (source) => {
  const tree = parser.parse(source)!;
  try { return snapshotSyntax(source, tree.rootNode); } finally { tree.delete(); }
};
async function input(source: string, latestRuntime?: LatestRuntimeEvidence): Promise<PlanningInput> {
  const recognition = recogniseProblem(await parse(source), problem);
  return { source, problem, recognition, proposal: selectNextAction(source, problem, recognition, latestRuntime), latestRuntime };
}
function success(plan: EditPlan) {
  expect(["candidate-edit", "repair-proposal"]).toContain(plan.kind);
  if (plan.kind !== "candidate-edit" && plan.kind !== "repair-proposal") throw new Error(plan.reason);
  return plan;
}
const cases = [
  ["", "add_step_first", "first_number = 5\n"],
  ["first_number = 5", "add_step_second", "\nsecond_number = 10\n"],
  ["x=10\n", "add_step_second", "second_number = 5\n"],
  ["x=5\ny=10\n", "add_step_sum", "result = x + y\n"],
  ["a=5\nb=10\n", "add_step_sum", "result = a + b\n"],
  ["first_value=5\nsecond_value=10\n", "add_step_sum", "result = first_value + second_value\n"],
  ["α=5\nβ=10\n", "add_step_sum", "result = α + β\n"],
  ["b=10\na=5\n", "add_step_sum", "result = b + a\n"],
  ["x=5\ny=10\nanswer=x+y\n", "add_step_output", "print(answer)\n"],
  ["a=5\nb=10\ntotal=a+b\n", "add_step_output", "print(total)\n"],
  ["a=5\nb=10\nprint(a+b)\n", "add_step_sum", "result = a + b\n"],
] as const;
for (const [source, stepId, text] of cases) it(`plans one action ${stepId} for ${JSON.stringify(source)}`, async () => {
  const original = await input(source), plan = success(await planSafeEdit(original, parse));
  expect(plan).toMatchObject({ kind: "candidate-edit", stepId, edit: { text }, requiresAcceptance: false });
  expect(plan).not.toHaveProperty("edits");
  expect(plan.validation.advancedStepIds).toEqual([stepId]);
  const after = candidateSource(source, plan.edit);
  expect(Buffer.from(after.slice(0, plan.edit.start))).toEqual(Buffer.from(source.slice(0, plan.edit.start)));
  expect(Buffer.from(after.slice(plan.edit.start + plan.edit.text.length))).toEqual(Buffer.from(source.slice(plan.edit.end)));
  expect(recogniseProblem(await parse(after), problem).recognisedStepIds).toContain(stepId);
});
it("preserves direct print and inserts storage after inputs, before that output", async () => {
  const source = "# 🌏 keep\na = 5 # one\n\nb=10  # two\n\nprint(a + b) # my output\n";
  const plan = success(await planSafeEdit(await input(source), parse));
  expect(candidateSource(source, plan.edit)).toBe("# 🌏 keep\na = 5 # one\n\nb=10  # two\nresult = a + b\n\nprint(a + b) # my output\n");
  expect(plan.edit.start).toBe(source.indexOf("\n\nprint") + 1);
});
it("uses CRLF without changing any existing line endings or spacing", async () => {
  const source = "# keep\r\nx = 5  \r\n\r\ny=10 # keep too\r\n";
  const plan = success(await planSafeEdit(await input(source), parse));
  expect(plan.edit.text).toBe("result = x + y\r\n");
  expect(candidateSource(source, plan.edit).startsWith(source)).toBe(true);
});
it("chooses deterministic unused result names without changing existing bindings", async () => {
  const source = 'result="notes"\nresult_2="more"\na=5\nb=10\n';
  const plan = success(await planSafeEdit(await input(source), parse));
  expect(plan.edit.text).toBe("result_3 = a + b\n");
  expect(candidateSource(source, plan.edit).startsWith(source)).toBe(true);
});
it("honours Python-normalised name collisions", async () => {
  const source = 'ｒｅｓｕｌｔ="notes"\na=5\nb=10\n';
  expect(success(await planSafeEdit(await input(source), parse)).edit.text).toBe("result_2 = a + b\n");
});
it("avoids collisions for the initial input name", async () => {
  const source = 'first_number="label"\n';
  expect(success(await planSafeEdit(await input(source), parse)).edit.text).toBe("first_number_2 = 5\n");
});
it("handles parenthesized multiline dependencies structurally", async () => {
  const source = "x=(\n  5\n)\ny=10\n";
  expect(success(await planSafeEdit(await input(source), parse)).edit.text).toBe("result = x + y\n");
});
it("does not edit structurally complete source", async () => {
  expect((await planSafeEdit(await input("a=5\nb=10\nr=a+b\nprint(r)"), parse)).kind).toBe("no-edit");
});
it("offers a uniquely constrained partial-sum repair with mandatory acceptance", async () => {
  const source = "x=5\ny=10\nanswer = x +  # keep this comment\n";
  const plan = success(await planSafeEdit(await input(source), parse));
  expect(plan).toMatchObject({ kind: "repair-proposal", stepId: "add_step_sum", requiresAcceptance: true });
  expect(plan.edit.text).toBe(" y");
  expect(candidateSource(source, plan.edit)).toBe("x=5\ny=10\nanswer = x + y  # keep this comment\n");
});
for (const source of ["a=5\nb=", "result = a +", "print(", "a=5\nb=10\na=a+", "a=5\nb=10\nr=c+", "a=5\nb=10\nr=a+\nother="]) it(`ambiguous repair falls back for ${source}`, async () => {
  expect((await planSafeEdit(await input(source), parse)).kind).toBe("hint-fallback");
});
for (const source of ["a=5; b=10; print(a+b)", "a,b=5,10", "a=2", "a=5\nb=10\nc=20", "a=5\nb=10\nr=a+b\ns=a+b", "a=5\r\nb=10\n"]) it(`uncertain provenance/placement falls back for ${source}`, async () => {
  expect((await planSafeEdit(await input(source), parse)).kind).toBe("hint-fallback");
});
it("ambiguous matching NameError does not become typo correction", async () => {
  const source = "x=5\ny=10\nr=x+missing";
  const latest: LatestRuntimeEvidence = { problemId: problem.id, contentVersion: 1, result: { source, runId: "latest", mode: "run", status: "failed", stdout: "", stderr: "", trace: [], traceTruncated: false, error: { type: "NameError", message: "name 'missing' is not defined", traceback: "", line: 3 } } };
  expect((await planSafeEdit(await input(source, latest), parse))).toMatchObject({ kind: "hint-fallback", category: "variables" });
});
it("stale source/proposal/selection or altered evidence cannot authorize a plan", async () => {
  const original = await input("a=5");
  expect((await planSafeEdit({ ...original, source: "a=5\nb=10" }, parse)).kind).toBe("hint-fallback");
  expect((await planSafeEdit({ ...original, selection: { source: "old", start: 0, end: 0 } }, parse)).kind).toBe("hint-fallback");
  const changed = structuredClone(original); changed.recognition.steps[0].evidence[0].range.start = 1;
  expect((await planSafeEdit(changed, parse)).kind).toBe("hint-fallback");
});
it("old plans are rejected after source/content/runtime/selection/policy changes", async () => {
  const original = await input("a=5"); original.selection = { source: original.source, start: 0, end: 0 };
  const plan = await planSafeEdit(original, parse);
  expect(isPlanCurrent(plan, original)).toBe(true);
  expect(isPlanCurrent(plan, { ...original, source: "a=5\nb=10" })).toBe(false);
  expect(isPlanCurrent(plan, { ...original, problem: { ...problem, version: 2 } })).toBe(false);
  expect(isPlanCurrent(plan, { ...original, selection: { source: original.source, start: 1, end: 1 } })).toBe(false);
  const altered = structuredClone(plan); Object.assign(altered, { plannerPolicyVersion: "future" });
  expect(isPlanCurrent(altered, original)).toBe(false);
});
it("candidate failure cannot escape post-edit validation", async () => {
  const original = await input("a=5"); let calls = 0;
  const badParser: StructuralParser = async (source) => {
    calls++;
    return calls === 1 ? parse(source) : parse("a=5");
  };
  expect((await planSafeEdit(original, badParser)).kind).toBe("hint-fallback");
});
it("rejects parseable candidates that lose prior evidence or fail to advance", async () => {
  const original = await input("a=5"); let calls = 0;
  const dishonestParser: StructuralParser = async (source) => {
    calls++; const snapshot = await parse(calls === 1 ? source : 'a="bad"');
    return { ...snapshot, source };
  };
  expect((await planSafeEdit(original, dishonestParser)).kind).toBe("hint-fallback");
});
it("planning is deterministic and never mutates inputs", async () => {
  const original = await input("x=5\ny=10\n"), before = JSON.stringify(original);
  expect(await planSafeEdit(original, parse)).toEqual(await planSafeEdit(original, parse));
  expect(JSON.stringify(original)).toBe(before);
});
it("validates the authored planning profile without changing it", () => {
  expect(validateAdditionPlanning(additionPlanning, problem)).toEqual(additionPlanning);
});
for (const patch of [{ contentVersion: 2 }, { storageStepId: "missing" }, { resultName: "print" }, { resultName: "first_number" }, { inputs: [{ ...additionPlanning.inputs[0], value: 6 }, additionPlanning.inputs[1]] }]) {
  it(`rejects inconsistent planning authoring ${JSON.stringify(patch)}`, () => {
    expect(() => validateAdditionPlanning({ ...additionPlanning, ...patch }, problem)).toThrow();
  });
}
it("a new matching runtime run or inconsistent run envelope invalidates a plan", async () => {
  const original = await input("a=5");
  const plan = await planSafeEdit(original, parse);
  const latestRuntime: LatestRuntimeEvidence = { problemId: problem.id, contentVersion: 1, result: { source: original.source, runId: "new-run", mode: "run", status: "finished", stdout: "", stderr: "", error: null, trace: [], traceTruncated: false } };
  expect(isPlanCurrent(plan, { ...original, latestRuntime })).toBe(false);
  const malformed = structuredClone(plan); malformed.latestRunId = "other";
  expect(isPlanCurrent(malformed, original)).toBe(false);
});
