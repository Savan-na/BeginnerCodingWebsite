import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Language, Parser } from "web-tree-sitter";
import { resolve } from "node:path";
import { pythonSyntaxRules } from "../../content/python/syntax-rules";
import { validateSyntaxRules } from "../../content/schema/syntax-rules";
import { addTwoNumbers } from "../../content/variables/add-two-numbers";
import { validateM1Bundle } from "../../content/m1-bundle";
import { validateM12Bundle } from "../../content/m12-bundle";

let parser: Parser;
beforeAll(async () => {
  await Parser.init(); parser = new Parser();
  parser.setLanguage(await Language.load(resolve("node_modules/tree-sitter-python/tree-sitter-python.wasm")));
});
afterAll(() => parser?.delete());
const hasError = (source: string) => { const tree = parser.parse(source)!; try { return tree.rootNode.hasError; } finally { tree.delete(); } };

describe("Python rules reference (decision 0006 R6)", () => {
  const rules = validateSyntaxRules(pythonSyntaxRules).rules;
  const problems = [addTwoNumbers, ...validateM1Bundle().problems, ...validateM12Bundle().problems];

  it("validates with unique ids", () => expect(new Set(rules.map((r) => r.id)).size).toBe(rules.length));

  it("shows only syntactically valid Python as the correct form", () => {
    for (const rule of rules) expect(hasError(rule.python), rule.id).toBe(false);
    for (const rule of rules) expect(hasError(rule.another.python), `${rule.id} another`).toBe(false);
  });

  it("explains how Python reads each rule and names the real message for every look-alike", () => {
    for (const rule of rules) {
      expect(rule.reads.length, rule.id).toBeGreaterThanOrEqual(2);
      for (const item of rule.notPython) expect(item.says, `${rule.id}: ${item.code}`).toMatch(/^(SyntaxError|IndentationError|NameError|IndexError): |^No error/);
      // A look-alike that Python cannot parse must be reported as a syntax or indentation error.
      for (const item of rule.notPython) if (hasError(item.code)) expect(item.says, item.code).toMatch(/^(SyntaxError|IndentationError)/);
    }
  });

  it("uses its own neutral context and never reproduces a workspace task", () => {
    expect(problems.length).toBeGreaterThan(5);
    const examples = rules.flatMap((r) => [r.python, r.another.python]).join("\n").toLowerCase();
    // Task data words (collections such as marks or readings) never appear in an example.
    for (const word of ["mark", "reading", "temperature", "price", "sale", "distance", "total"]) expect(examples, word).not.toContain(word);
    for (const problem of problems) {
      // Multi-word task phrases never appear (single words such as "sum" are general Python tools).
      for (const phrase of problem.mappings.map((m) => m.exactPhrase.toLowerCase()).filter((p) => p.includes(" "))) expect(examples, problem.id).not.toContain(phrase);
      // A loop example's output is never a task's complete expected output.
      for (const rule of rules) if (rule.output && problem.functionalTests[0].expectedStdout.includes("\n") && rule.output.trim().includes("\n")) expect(rule.output, `${rule.id} vs ${problem.id}`).not.toBe(problem.functionalTests[0].expectedStdout);
    }
  });
});
