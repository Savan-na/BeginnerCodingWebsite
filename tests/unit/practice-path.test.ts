import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Language, Parser } from "web-tree-sitter";
import { resolve } from "node:path";
import { readFileSync, readdirSync } from "node:fs";
import { practicePath } from "../../content/practice/practice-path";
import { validatePracticePath } from "../../content/schema/practice";
import { pythonSyntaxRules } from "../../content/python/syntax-rules";
import { validateSyntaxRules } from "../../content/schema/syntax-rules";
import { checkConcept, normaliseCode } from "../../lib/practice/concept-check";
import { snapshotSyntax } from "../../lib/parser/syntax-snapshot";
import { practiceReferences } from "../fixtures/practice-references";

let parser: Parser;
beforeAll(async () => {
  await Parser.init(); parser = new Parser();
  parser.setLanguage(await Language.load(resolve("node_modules/tree-sitter-python/tree-sitter-python.wasm")));
});
afterAll(() => parser?.delete());
const snapshot = (source: string) => { const tree = parser.parse(source)!; try { return snapshotSyntax(source, tree.rootNode); } finally { tree.delete(); } };

const ruleIds = validateSyntaxRules(pythonSyntaxRules).rules.map((r) => r.id);
const path = validatePracticePath(practicePath, ruleIds);
const basics = path.basics.flatMap((g) => g.problems);

describe("practice path content (decision 0007)", () => {
  it("has one single-concept problem for every Python rule", () => {
    expect(basics).toHaveLength(34);
    expect(new Set(basics.map((p) => p.ruleId))).toEqual(new Set(ruleIds));
  });
  it("starts with sequence and orders loops before choices", () => {
    expect(path.basics[0].topic).toBe("Sequence");
    expect(path.basics.findIndex((g) => g.topic === "Loops")).toBeLessThan(path.basics.findIndex((g) => g.topic === "Choices"));
  });
  it("lists only combined problems with at least two concepts that have a route", () => {
    const routes = readdirSync(resolve("app/problem"));
    for (const entry of path.combined.flatMap((g) => g.problems)) {
      expect(entry.concepts.length).toBeGreaterThanOrEqual(2);
      expect(routes, entry.href).toContain(entry.href.replace("/problem/", ""));
    }
  });
  it("rejects unknown rules and duplicate ids", () => {
    expect(() => validatePracticePath(practicePath, ruleIds.filter((id) => id !== "compare"))).toThrow(/Unknown Python rule/);
    const copy = structuredClone(practicePath);
    copy.basics[1].problems[0].id = copy.basics[0].problems[0].id;
    expect(() => validatePracticePath(copy, ruleIds)).toThrow(/unique/);
  });
  it("ships no reference answer in learner content", () => {
    const shipped = readFileSync(resolve("content/practice/practice-path.ts"), "utf8");
    for (const [id, { references }] of Object.entries(practiceReferences)) {
      const starter = basics.find((p) => p.id === id)!.starter;
      for (const reference of references) if (normaliseCode(reference) !== normaliseCode(starter)) expect(shipped, id).not.toContain(JSON.stringify(reference).slice(1, -1));
    }
  });
});

describe("single-concept concept check", () => {
  it("has fixtures for every problem", () => expect(Object.keys(practiceReferences).sort()).toEqual(basics.map((p) => p.id).sort()));

  for (const problem of basics) {
    const fixtures = practiceReferences[problem.id];
    it(`${problem.id}: valid answers pass, including alternatives`, () => {
      for (const source of fixtures.references) expect(checkConcept(snapshot(source), problem.requirements), source).toEqual({ status: "pass", missing: [] });
    });
    it(`${problem.id}: correct output without the rule fails the concept check`, () => {
      for (const source of fixtures.bypasses) {
        const result = checkConcept(snapshot(source), problem.requirements);
        expect(result.status, source).toBe("fail");
        expect(result.missing.length).toBeGreaterThan(0);
      }
    });
    // Line order is not structural: the order problem's starter holds both lines and fails only
    // in the real run (NameError, verified with Python 3), so its functional check does the work.
    if (problem.id !== "basic_run_order") it(`${problem.id}: the starter is not already complete`, () => {
      expect(checkConcept(snapshot(problem.starter), problem.requirements).status).not.toBe("pass");
    });
  }

  it("gives no verdict while the syntax is incomplete", () => {
    expect(checkConcept(snapshot("if guess = 4:\n    print(1)\n"), basics[0].requirements)).toEqual({ status: "unavailable", missing: [] });
  });
  it("treats spacing and quote style alike", () => {
    expect(normaliseCode("team = 'Lions'")).toBe(normaliseCode("team=\"Lions\""));
  });
});

describe("Basics pseudocode (decision 0008 §5)", () => {
  it("gives every problem pseudocode laid out like code, in words rather than Python", () => {
    for (const p of basics) {
      const lines = p.pseudocode.replace(/\n$/, "").split("\n");
      expect(lines.length, p.id).toBeGreaterThanOrEqual(1);
      for (const line of lines) {
        expect(line, p.id).toMatch(/^( {4})*\S|^$/);
        // No Python syntax: no assignment with =, no call brackets after print, no def or class keywords.
        expect(line, p.id).not.toMatch(/[^=!<>]=[^=]|print\(|^\s*(def|class|import) /);
      }
    }
  });
  it("never repeats a line of a reference answer, so the practised rule stays the learner's job", () => {
    for (const p of basics) {
      const answerLines = practiceReferences[p.id].references.flatMap((r) => r.split("\n")).map((l) => l.trim()).filter((l) => l && !l.startsWith("#"));
      for (const line of p.pseudocode.split("\n").map((l) => l.trim())) expect(answerLines, `${p.id}: ${line}`).not.toContain(line);
    }
  });
});
