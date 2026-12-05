import { beforeAll, afterAll, describe, expect, it } from "vitest";
import { Parser, Language } from "web-tree-sitter";
import { resolve } from "node:path";
import { addTwoNumbers } from "../../content/variables/add-two-numbers";
import { presentationFor } from "../../content/variables/workspace-profiles";
import { snapshotSyntax } from "../../lib/parser/syntax-snapshot";
import { recogniseProblem } from "../../lib/step-engine/recognise";
import { codeZones } from "../../lib/presentation/code-zones";

// Visual code zones (§8.7, AC-10, decision 0012): labels beside recognised lines, never in the source.
let parser: Parser;
beforeAll(async () => {
  await Parser.init(); parser = new Parser();
  parser.setLanguage(await Language.load(resolve("node_modules/tree-sitter-python/tree-sitter-python.wasm")));
});
afterAll(() => parser?.delete());
const flow = presentationFor(addTwoNumbers).flow;
function zones(source: string, scaffold = "guided", current = source) {
  const tree = parser.parse(source)!;
  try { return codeZones(addTwoNumbers, recogniseProblem(snapshotSyntax(source, tree.rootNode), addTwoNumbers), current, flow, scaffold); }
  finally { tree.delete(); }
}

describe("visual code zones", () => {
  it("label each recognised line with its role in the plan", () => {
    const result = zones("a = 5\nb = 10\ntotal = a + b\nprint(total)\n");
    // "Define two numbers" maps to both inputs, so each input line gets only its role, not a guessed name.
    expect(result.map((z) => [z.line, z.text])).toEqual([[1, "Input"], [2, "Input"], [3, "Process + Store"], [4, "Output · Print the result"]]);
  });

  it("follow an alternative layout, comments and blank lines to where the code really is", () => {
    const result = zones("# my plan\n\nsecond = 10\nfirst = 5\n\nanswer = first + second\nprint(answer)\n");
    expect(result.map((z) => z.line)).toEqual([3, 4, 6, 7]);
  });

  it("show nothing for empty, unfinished, stale or syntax-broken code", () => {
    expect(zones("")).toEqual([]);
    expect(zones("a = 5\nb = 10\n", "guided", "a = 5\nb = 10\nc")).toEqual([]);
    expect(zones("a = 5\nb = (10\n")).toEqual([]);
  });

  it("fade at the Independent and Transfer levels", () => {
    const source = "a = 5\nb = 10\ntotal = a + b\nprint(total)\n";
    expect(zones(source, "supported").length).toBe(4);
    expect(zones(source, "independent")).toEqual([]);
    expect(zones(source, "transfer")).toEqual([]);
  });

  it("never change the source", () => {
    const source = "a = 5\nb = 10\ntotal = a + b\nprint(total)\n", copy = source.slice();
    zones(source);
    expect(source).toBe(copy);
  });
});
