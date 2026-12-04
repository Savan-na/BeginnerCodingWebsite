import { beforeAll, afterAll, describe, expect, it } from "vitest";
import { Parser, Language } from "web-tree-sitter";
import { resolve } from "node:path";
import { addTwoNumbers } from "../../content/variables/add-two-numbers";
import { snapshotSyntax } from "../../lib/parser/syntax-snapshot";
import { recogniseProblem } from "../../lib/step-engine/recognise";
import { planProgress, unknownPlanProgress } from "../../lib/presentation/plan-progress";

let parser: Parser;
beforeAll(async () => {
  await Parser.init(); parser = new Parser();
  parser.setLanguage(await Language.load(resolve("node_modules/tree-sitter-python/tree-sitter-python.wasm")));
});
afterAll(() => parser?.delete());
function progress(source: string, current = source) {
  const tree = parser.parse(source)!;
  try { return planProgress(addTwoNumbers, recogniseProblem(snapshotSyntax(source, tree.rootNode), addTwoNumbers), current); }
  finally { tree.delete(); }
}

describe("plan progress presentation (decision 0006 D4)", () => {
  it("shows nothing and suggests the first step for empty source", () => {
    const result = progress("");
    expect(result.completedLogicNodeIds).toEqual([]);
    expect(result.suggestedStepId).toBe("add_step_first");
    expect(result.allRecognised).toBe(false);
  });
  it("marks both input nodes only when both inputs are recognised", () => {
    expect(progress("a = 5\n").completedLogicNodeIds).toEqual([]);
    const both = progress("a = 5\nb = 10\n");
    expect(both.completedLogicNodeIds).toEqual(["add_logic_first", "add_logic_second"]);
    expect(both.suggestedStepId).toBe("add_step_sum");
  });
  it("recognises the canonical and an alternative layout fully", () => {
    for (const source of ["a = 5\nb = 10\ntotal = a + b\nprint(total)\n", "second = 10  # any order\nfirst = 5\nanswer = first + second\nprint(answer)\n"]) {
      const result = progress(source);
      expect(result.allRecognised).toBe(true);
      expect(result.suggestedStepId).toBeNull();
      expect(result.completedLogicNodeIds).toEqual(["add_logic_first", "add_logic_second", "add_logic_sum", "add_logic_output"]);
    }
  });
  it("does not mark output for a direct print of the literal answer", () => {
    const result = progress("print(15)\n");
    expect(result.completedLogicNodeIds).not.toContain("add_logic_output");
    expect(result.allRecognised).toBe(false);
  });
  it("shows nothing for stale recognition or syntax errors", () => {
    expect(progress("a = 5\nb = 10\n", "a = 5\nb = 10\nc = ")).toEqual(unknownPlanProgress);
    expect(progress("a = 5\nb = (10\n")).toEqual(unknownPlanProgress);
  });
  it("is unknown without recognition", () => {
    expect(planProgress(addTwoNumbers, null, "")).toEqual(unknownPlanProgress);
  });
});
