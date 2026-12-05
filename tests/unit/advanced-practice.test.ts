import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Language, Parser } from "web-tree-sitter";
import { resolve } from "node:path";
import { readFileSync } from "node:fs";
import { advancedProblems } from "../../content/practice/advanced-problems";
import { advancedProblemSchema, validateAdvancedProblems, type AdvancedProblem } from "../../content/schema/advanced";
import { pythonSyntaxRules } from "../../content/python/syntax-rules";
import { validateSyntaxRules } from "../../content/schema/syntax-rules";
import { checkArrangement, initialArrangement, moveCard, placeCard, type Arrangement } from "../../lib/practice/arrange-check";
import { checkConcept, combineConcepts } from "../../lib/practice/concept-check";
import { buildIterationTable, locateGivenData, withEdgeValue } from "../../lib/practice/run-check";
import { judgeAdvanced, type EdgeRun } from "../../lib/practice/practice-policy";
import { completedWithAnswer, emptyPracticeRecord, isCompleted, withCompletion } from "../../lib/persistence/practice-store";
import { snapshotSyntax } from "../../lib/parser/syntax-snapshot";
import type { ExecutionResult, TraceEvent } from "../../lib/contracts/runtime";

let parser: Parser;
beforeAll(async () => {
  await Parser.init(); parser = new Parser();
  parser.setLanguage(await Language.load(resolve("node_modules/tree-sitter-python/tree-sitter-python.wasm")));
});
afterAll(() => parser?.delete());
const snapshot = (source: string) => { const tree = parser.parse(source)!; try { return snapshotSyntax(source, tree.rootNode); } finally { tree.delete(); } };

const ruleIds = validateSyntaxRules(pythonSyntaxRules).rules.map((r) => r.id);
const problems: AdvancedProblem[] = advancedProblems.map((p) => advancedProblemSchema.parse(p));
const byId = (id: string) => problems.find((p) => p.id === id)!;
/** Real Python 3.14 traces recorded with the worker's own trace rules. */
const traces = JSON.parse(readFileSync(resolve("tests/fixtures/advanced-traces.json"), "utf-8")) as Record<string, { source: string; stdout: string; trace: TraceEvent[] }>;
const execution = (stdout: string, extra: Partial<ExecutionResult> = {}): ExecutionResult => ({ runId: "r", source: "x", mode: "trace", status: "finished", stdout, stderr: "", error: null, trace: [], traceTruncated: false, ...extra });
/** The idea check of a set of files, the way the page runs it. */
const ideas = (p: AdvancedProblem, files: { name: string; source: string }[]) =>
  combineConcepts(files.map((f) => checkConcept(snapshot(f.source), p.requirements.filter((r) => (r.file ?? "main.py") === f.name))));

describe("Advanced content (decision 0008 §3)", () => {
  it("validates six problems that use functions, dictionaries, classes and several files", () => {
    expect(() => validateAdvancedProblems(problems, ruleIds)).not.toThrow();
    expect(problems).toHaveLength(6);
    const concepts = new Set(problems.flatMap((p) => p.concepts));
    for (const c of ["Functions", "Dictionaries", "Classes", "Modules"]) expect(concepts, c).toContain(c);
    expect(problems.filter((p) => p.files.length > 1).map((p) => p.files.length).sort()).toEqual([2, 3]);
  });
  it("differs from Combined: every problem needs a def or a class", () => {
    for (const p of problems) expect(p.reference.some((f) => /^(def|class) /m.test(f.source)), p.id).toBe(true);
  });
  it("shows only the rules each problem uses", () => {
    for (const p of problems) { expect(p.rules.length).toBeLessThanOrEqual(8); for (const r of p.rules) expect(ruleIds).toContain(r); }
  });
  it("rejects broken content", () => {
    const p = problems[0];
    expect(() => validateAdvancedProblems([{ ...p, rules: ["no_such_rule"] }], ruleIds)).toThrow(/Unknown Python rule/);
    expect(() => validateAdvancedProblems([{ ...p, reference: [...p.reference, { name: "extra.py", source: "x = 1\n" }] }], ruleIds)).toThrow(/same files/);
    expect(() => validateAdvancedProblems([{ ...p, files: [{ name: "main.py", starter: "# nothing\n" }] }], ruleIds)).toThrow(/given data/);
  });
});

describe("the reference answer passes the idea check, and printing the answer does not", () => {
  for (const p of problems) it(p.id, () => {
    expect(ideas(p, p.reference).status).toBe("pass");
    expect(locateGivenData(snapshot(p.reference[0].source), p.givenData).status).toBe("found");
    const printed = [{ name: "main.py", source: `${p.files[0].starter}print(${JSON.stringify(p.expectedStdout.trimEnd())})\n` }, ...p.reference.slice(1)];
    expect(ideas(p, printed).status).toBe("fail");
    expect(ideas(p, p.files.map((f) => ({ name: f.name, source: f.starter }))).status).toBe("fail");
  });
});

describe("ordering the human solution", () => {
  const p = byId("advanced_word_count");
  const solved = (): Arrangement => ({ order: p.thinking.map((c) => c.id), unused: [], depths: {} });
  it("starts shuffled and deterministic, never already in order", () => {
    for (const q of problems) {
      const a = initialArrangement(`${q.id}:thinking`, q.thinking, []);
      expect(a).toEqual(initialArrangement(`${q.id}:thinking`, q.thinking, []));
      expect(checkArrangement(q.thinking, [], a, false).status).toBe("fix");
    }
  });
  it("accepts the authored order (the restored order), and grouped sentences in either order", () => {
    expect(checkArrangement(p.thinking, [], solved(), false).status).toBe("pass");
    const swapped = solved(); [swapped.order[0], swapped.order[1]] = [swapped.order[1], swapped.order[0]];
    expect(checkArrangement(p.thinking, [], swapped, false).status).toBe("pass");
  });
  it("explains one misplaced sentence at a time, with its reason, and never moves a card", () => {
    const state = solved(); [state.order[3], state.order[4]] = [state.order[4], state.order[3]];
    const before = JSON.stringify(state);
    const finding = checkArrangement(p.thinking, [], state, false);
    expect(finding.status).toBe("fix");
    expect(finding.message).toMatch(/not in the right place yet/);
    expect(JSON.stringify(state)).toBe(before);
  });
  it("still supports tempting wrong cards and depth for other arrangements", () => {
    const cards = [{ id: "a", text: "Set x to 0.", depth: 0 }, { id: "b", text: "Repeat.", depth: 0 }, { id: "c", text: "Add 1.", depth: 1 }];
    const wrong = [{ id: "w", text: "Print inside.", reason: "Printing inside repeats it." }];
    let s: Arrangement = { order: ["a", "b", "c", "w"], unused: [], depths: { a: 0, b: 0, c: 1, w: 0 } };
    expect(checkArrangement(cards, wrong, s, true).message).toContain("Printing inside repeats it.");
    s = moveCard(s, "w", "aside"); expect(checkArrangement(cards, wrong, s, true).status).toBe("pass");
    s = moveCard(s, "c", "outdent"); expect(checkArrangement(cards, wrong, s, true).message).toMatch(/wrong depth/);
    s = placeCard(s, "c", "a"); expect(s.order[0]).toBe("c");
  });
});

describe("test cases replace only the given data (Section 12.5)", () => {
  const p = byId("advanced_cart_files"), main = p.reference[0].source;
  it("replaces only the value, keeping every other line", () => {
    const at = locateGivenData(snapshot(main), p.givenData);
    if (at.status !== "found") throw new Error("not found");
    const swapped = withEdgeValue(main, at, "[]");
    expect(swapped.split("\n")[0]).toBe("items = []   # given data");
    expect(swapped.split("\n").slice(1)).toEqual(main.split("\n").slice(1));
  });
  it("refuses edited, missing or repeated data", () => {
    expect(locateGivenData(snapshot(main.replace("(\"pen\", 2, 3)", "(\"pen\", 9, 3)")), p.givenData).status).toBe("changed");
    expect(locateGivenData(snapshot(main.replace("items = [", "goods = [")), p.givenData).status).toBe("missing");
    expect(locateGivenData(snapshot(`${main}items = []\n`), p.givenData).status).toBe("repeated");
  });
});

describe("pass table from a real trace (Section 12.7)", () => {
  it("shows values after each pass and which way each if went", () => {
    const t = traces.longest_run, table = buildIterationTable(snapshot(t.source), t.trace);
    if (table.status !== "ready") throw new Error("no table");
    expect(table.rows.map((r) => r.values.current_length)).toEqual(["2", "3", "1", "2", "3", "4", "1"]);
    expect(table.rows.map((r) => r.branches[0])).toEqual(["Yes", "Yes", "No", "Yes", "Yes", "Yes", "No"]);
  });
  it("ignores the lines of a function called from the loop", () => {
    const t = traces.calls_in_loop, table = buildIterationTable(snapshot(t.source), t.trace);
    if (table.status !== "ready") throw new Error("no table");
    expect(table.rows.map((r) => r.loopValue)).toEqual(["1", "2", "3"]);
    expect(table.rows.map((r) => r.values.running)).toEqual(["2", "6", "12"]);
    expect(table.variables).toEqual(["running"]);
  });
  it("never invents a pass the run did not finish", () => {
    const t = traces.count_loop_last;
    const header = t.trace.findIndex((e, i) => i > 3 && e.line === 4), inside = t.trace.findIndex((e, i) => i > header && e.line === 5);
    const cut = buildIterationTable(snapshot(t.source), t.trace.slice(0, inside + 1));
    if (cut.status !== "ready") throw new Error("no table");
    expect(cut.unfinished).toBe(true);
    expect(buildIterationTable(snapshot("x = 1\nprint(x)\n"), []).status).toBe("no-loop");
  });
});

describe("Advanced judgement and completion", () => {
  const p = byId("advanced_word_count");
  const pass = { status: "pass" as const, missing: [] };
  const runs = (ok: boolean[]): EdgeRun[] => p.edgeCases.map((e, i) => ({ value: e.value, why: e.why, expectedStdout: e.expectedStdout, stdout: ok[i] ? e.expectedStdout : "z 9\n", error: null, pass: ok[i] }));
  it("completes only when the main data, every test case and the idea check pass", () => {
    expect(judgeAdvanced(p, execution("the 3\n"), pass, { status: "done", results: runs([true, true, true]) }).complete).toBe(true);
    expect(judgeAdvanced(p, execution("the 3\n"), pass, { status: "done", results: runs([true, true, false]) }).complete).toBe(false);
    expect(judgeAdvanced(p, execution("the 3\n"), { status: "fail", missing: ["m"] }, { status: "done", results: runs([true, true, true]) }).complete).toBe(false);
  });
  it("explains a bug that only the main data or only a test case catches", () => {
    expect(judgeAdvanced(p, execution("and 2\n"), pass, { status: "done", results: runs([true, true, true]) }).summary).toMatch(/only show up with the main data/);
    expect(judgeAdvanced(p, execution("the 3\n"), pass, { status: "done", results: runs([true, true, false]) }).summary).toMatch(/only show up in a test case/);
  });
  it("records completion after viewing the reference answer separately, and a later own completion replaces it", () => {
    let r = withCompletion(emptyPracticeRecord, p.id, p.version, true);
    expect(isCompleted(r, p.id, p.version)).toBe(true);
    expect(completedWithAnswer(r, p.id, p.version)).toBe(true);
    expect(withCompletion(r, p.id, p.version, true)).toBe(r);
    r = withCompletion(r, p.id, p.version, false);
    expect(completedWithAnswer(r, p.id, p.version)).toBe(false);
    expect(withCompletion(r, p.id, p.version, true)).toBe(r);
    expect(r.completed).toHaveLength(1);
  });
});
