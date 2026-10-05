import { beforeAll, afterAll, describe, expect, it } from "vitest";
import { Parser, Language } from "web-tree-sitter";
import { resolve } from "node:path";
import { addTwoNumbers } from "../../content/variables/add-two-numbers";
import { snapshotSyntax } from "../../lib/parser/syntax-snapshot";
import { recogniseProblem, isRecognitionCurrent } from "../../lib/step-engine/recognise";
import type { SemanticRecognition } from "../../lib/contracts/semantic";

let parser: Parser;
beforeAll(async () => {
  await Parser.init(); parser = new Parser();
  parser.setLanguage(await Language.load(resolve("node_modules/tree-sitter-python/tree-sitter-python.wasm")));
});
afterAll(() => parser?.delete());
function recognise(source: string) {
  const tree = parser.parse(source)!;
  try { return recogniseProblem(snapshotSyntax(source, tree.rootNode), addTwoNumbers); }
  finally { tree.delete(); }
}
const state = (r: SemanticRecognition, step: string) => r.steps.find((item) => item.stepId === `add_step_${step}`)!;
const canonical = "a = 5\nb = 10\ntotal = a + b\nprint(total)\n";

describe("real Tree-sitter deterministic semantic recognition", () => {
  const valid: Record<string, string> = {
    canonical,
    renamed: "x=5\ny=10\nresult=x+y\nprint(result)",
    descriptive: "first_number = 5\nsecond_number = 10\nanswer = first_number + second_number\nprint(answer)",
    formatting: "# my plan\n\na  =  5  # first\nb=10\n\ntotal = a+b   \nprint( total ) # result\n",
    reordered: "b=10\na=5\ntotal=b+a\nprint(total)",
    semicolons: "a=5; b=10; total=a+b; print(total)",
    parentheses: "a=(5)\nb=(10)\ntotal = (a + (b))\nprint((total))",
    unrelated: 'extra=99\na=5\nnote="hello"\nb=10\nprint(note)\npass\ntotal=a+b\nprint(total)',
    unicode: '# 🌏 prefix\nα=5\nβ=10\nσύνολο=α+β\nprint(σύνολο)',
    noncanonicalValues: "a=2\nb=3\ntotal=a+b\nprint(total)",
    signed: "a=-5\nb=+10\ntotal=a+b\nprint(total)",
    float: "a=5.0\nb=10.0\ntotal=a+b\nprint(total)",
  };
  for (const [name, source] of Object.entries(valid)) it(`recognises ${name} by structure, not canonical text`, () => {
    const result = recognise(source);
    expect(result.issues, JSON.stringify(result)).toEqual([]);
    expect(result.recognisedStepIds).toEqual(addTwoNumbers.steps.map((step) => step.id));
    expect(Object.values(result.actions).map((action) => action.status)).toEqual(["completed", "completed", "completed"]);
    expect(result.steps.every((step) => step.prerequisitesSatisfied)).toBe(true);
    expect(result.source).toBe(source);
  });
  it("recognises calculation/output but not storage for direct print", () => {
    const result = recognise("a=5\nb=10\nprint(a+b)");
    expect(result.actions.calculation.status).toBe("completed");
    expect(result.actions.output.status).toBe("completed");
    expect(result.actions.storage.status).toBe("incomplete");
    expect(state(result, "sum").status).toBe("incomplete");
    expect(state(result, "output").status).toBe("incomplete");
    expect(state(result, "output").prerequisitesSatisfied).toBe(false);
  });
  it("empty source has confidently absent actions", () => {
    expect(recognise("").steps.map((step) => step.status)).toEqual(["absent", "absent", "absent", "absent"]);
  });
  it("one complete assignment does not invent the second", () => {
    expect(recognise("a=5").steps.map((step) => step.status)).toEqual(["completed", "absent", "absent", "absent"]);
  });
  for (const source of ["a=5\nb=", "result = a +", "print(", "a=5\nb=10\nresult=a+"]) it(`preserves incomplete source ${JSON.stringify(source)}`, () => {
    const result = recognise(source);
    expect(result.syntaxBlocked).toBe(true);
    expect(state(result, "sum").status).not.toBe("completed");
    expect(state(result, "output").status).not.toBe("completed");
    expect(result.steps.some((step) => step.status === "incomplete")).toBe(true);
    expect(result.source).toBe(source);
  });
  const dependencies = [
    "a=5\ntotal=a+b\nb=10\nprint(total)",
    "total=a+b\na=5\nb=10\nprint(total)",
    'a=5\nb=10\nb="bad"\ntotal=a+b\nprint(total)',
  ];
  for (const source of dependencies) it(`does not use future/invalid bindings: ${JSON.stringify(source)}`, () => {
    const result = recognise(source);
    expect(result.issues.some((issue) => issue.kind === "dependency")).toBe(true);
    expect(state(result, "sum").status).not.toBe("completed");
    expect(state(result, "output").status).not.toBe("completed");
  });
  it("does not treat output after result overwrite as output of the calculated value", () => {
    const result = recognise("a=5\nb=10\ntotal=a+b\ntotal=0\nprint(total)");
    expect(state(result, "sum").status).toBe("completed");
    expect(state(result, "output").status).toBe("absent");
  });
  it("input overwrite is not storage in a distinct result variable", () => {
    const result = recognise("a=5\nb=10\na=a+b\nprint(a)");
    expect(result.actions.calculation.status).toBe("completed");
    expect(result.actions.storage.status).toBe("incomplete");
  });
  it("adding one input to itself cannot prove the two-input objective", () => {
    expect(state(recognise("a=5\nb=10\ntotal=a+a\nprint(total)"), "sum").status).not.toBe("completed");
  });
  const unknown = [
    "a,b=5,10\ntotal=a+b\nprint(total)",
    "a=5\nb=10\ntotal=sum([a,b])\nprint(total)",
    "a=5\nb=10\ntotal=a+b+0\nprint(total)",
    "a=5\nb=10\nprint=lambda x: None\ntotal=a+b\nprint(total)",
    "a=5\nb=10\nc=20",
    "a=5\nb=10\nc=20\ntotal=a+b\nother=b+c\nprint(total)",
    "a=5\nb=10\nfor i in [1]:\n    total=a+b\nprint(total)",
    "def solve():\n    a=5\n    b=10\n    total=a+b\n    print(total)\nsolve()",
    "a=5\nx=a\nb=10\ntotal=x+b\nprint(total)",
    "a=5\nb=10\ntotal=a+b\ncopy=total\nprint(copy)",
    "import builtins\na=5\nb=10\ntotal=a+b\nbuiltins.print(total)",
  ];
  for (const source of unknown) it(`prefers explicit uncertainty for ${JSON.stringify(source)}`, () => {
    const result = recognise(source);
    expect(result.steps.every((step) => step.status === "uncertain")).toBe(true);
    expect(result.recognisedStepIds).toEqual([]);
    expect(result.source).toBe(source);
  });
  it("reports source ranges, AST kinds and dependencies against exact Unicode/CRLF source", () => {
    const source = '# 🌏\r\nα = 5\r\nβ = 10\r\nanswer = α + β\r\nprint(answer)\r\n';
    const result = recognise(source);
    const storage = state(result, "sum").evidence[0];
    expect(storage.nodeType).toBe("assignment");
    expect(source.slice(storage.range.start, storage.range.end)).toBe("answer = α + β");
    expect(storage.range.line).toBe(4); expect(storage.range.column).toBe(1);
    expect(storage.dependencyIds).toHaveLength(3);
    for (const step of result.steps) for (const evidence of step.evidence) {
      expect(source.slice(evidence.range.start, evidence.range.end).length).toBeGreaterThan(0);
      expect(evidence.range.end).toBeLessThanOrEqual(source.length);
    }
  });
  it("keeps analysis correlated with source, problem and content version", () => {
    const result = recognise(canonical);
    expect(isRecognitionCurrent(result, canonical, addTwoNumbers)).toBe(true);
    expect(isRecognitionCurrent(result, canonical + "# edit", addTwoNumbers)).toBe(false);
    expect(isRecognitionCurrent(result, canonical, { ...addTwoNumbers, version: 2 })).toBe(false);
  });
  it("does not confuse Unicode-normalised aliases with two distinct inputs", () => {
    const result = recognise("a=5\nａ=10\nresult=a+ａ\nprint(result)");
    expect(result.actions.calculation.status).not.toBe("completed");
    expect(result.actions.storage.status).not.toBe("completed");
  });
  it("does not accept changed graph dependencies as the same recogniser contract", () => {
    const tree = parser.parse(canonical)!;
    try {
      const problem = structuredClone(addTwoNumbers); problem.steps[2].prerequisiteIds = [];
      expect(recogniseProblem(snapshotSyntax(canonical, tree.rootNode), problem).steps.every((step) => step.status === "uncertain")).toBe(true);
    } finally { tree.delete(); }
  });
  it("bounds syntax snapshot depth rather than traversing unbounded nesting", () => {
    const tree = parser.parse("x=" + "(".repeat(150) + "1" + ")".repeat(150))!;
    try { expect(() => snapshotSyntax(tree.rootNode.text, tree.rootNode)).toThrow("limit"); }
    finally { tree.delete(); }
  });
  it("does not mutate detached parser evidence or authored content", () => {
    const tree = parser.parse(canonical)!;
    const snapshot = snapshotSyntax(canonical, tree.rootNode); tree.delete();
    const before = JSON.stringify({ snapshot, problem: addTwoNumbers });
    const first = recogniseProblem(snapshot, addTwoNumbers);
    expect(recogniseProblem(snapshot, addTwoNumbers)).toEqual(first);
    expect(JSON.stringify({ snapshot, problem: addTwoNumbers })).toBe(before);
  });
  it("unknown authored recognisers cannot silently fall back to a canonical solution", () => {
    const tree = parser.parse(canonical)!;
    try {
      const problem = structuredClone(addTwoNumbers); problem.steps[0].recogniserId = "unverified_recogniser";
      expect(recogniseProblem(snapshotSyntax(canonical, tree.rootNode), problem).recognisedStepIds).toEqual([]);
    } finally { tree.delete(); }
  });
});
