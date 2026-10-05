import { describe, expect, it } from "vitest";
import { addTwoNumbers } from "../../content/variables/add-two-numbers";
import { contentRegistry } from "../../content/catalog";
import { validateProblem, type ProblemDefinition } from "../../content/schema/problem";
import { additionFixtures } from "../../content/fixtures/add-two-numbers";
import { validateAssessmentFixtures } from "../../content/schema/assessment-fixture";
import { promptSegments, reverseMappings } from "../../features/problem/mapping";
import { recordHintReveal } from "../../features/hints/evidence";

describe("authored addition problem", () => {
  it("validates versioned content and preserves the exact prompt through mapping", () => {
    const problem = validateProblem(addTwoNumbers, contentRegistry);
    expect(promptSegments(problem).map((part) => part.text).join("")).toBe(problem.prompt);
    expect(promptSegments(problem).filter((part) => part.mapping)).toHaveLength(4);
    expect(problem.steps[1].prerequisiteIds).toEqual([]);
  });
  const mutations: Record<string, (p: ProblemDefinition) => void> = {
    "missing phrase": (p) => { p.mappings[0].exactPhrase = "Define three numbers"; },
    "invalid occurrence": (p) => { p.mappings[0].occurrence = 1; },
    "overlapping anchors": (p) => { p.mappings[1].exactPhrase = "two numbers"; },
    "missing logic": (p) => { p.mappings[0].logicNodeIds = ["absent"]; },
    "missing pseudocode": (p) => { p.mappings[0].pseudocodeIds = ["absent"]; },
    "mismatched pseudocode": (p) => { p.mappings[0].pseudocodeIds = ["add_plan_output"]; },
    "missing Hint step": (p) => { p.hints[0].linkedStepIds = ["absent"]; },
    "blank why": (p) => { p.steps[0].why = "  "; },
    "invalid stable ID": (p) => { p.id = "Not a stable ID"; },
    "unknown context": (p) => { p.contextId = "absent"; },
    "duplicate mapping": (p) => { p.mappings[1].id = p.mappings[0].id; },
    "invalid strength": (p) => { p.hints[0].strength = 6; },
  };
  for (const [name, mutate] of Object.entries(mutations)) it(`rejects ${name}`, () => {
    const problem: ProblemDefinition = structuredClone(addTwoNumbers); mutate(problem);
    expect(() => validateProblem(problem, contentRegistry)).toThrow();
  });
  it("rejects duplicate registry IDs", () => {
    expect(() => validateProblem(addTwoNumbers, { ...contentRegistry, skillIds: [...contentRegistry.skillIds, contentRegistry.skillIds[0]] })).toThrow();
  });
  it("resolves both authored phrases for the shared calculate-and-store action", () => {
    expect(reverseMappings(addTwoNumbers, "logicNodeIds", "add_logic_sum").map((m) => m.id)).toEqual(["add_map_add", "add_map_store"]);
    expect(reverseMappings(addTwoNumbers, "pseudocodeIds", "add_plan_output").map((m) => m.id)).toEqual(["add_map_output"]);
    expect(reverseMappings(addTwoNumbers, "logicNodeIds", "unknown")).toEqual([]);
  });
  it("uses the approved categories, ordinal strengths and non-revealing authored help", () => {
    expect(addTwoNumbers.hints.map((h) => [h.category, h.strength, h.band, h.codeRevealing])).toEqual([
      ["tools", 1, "reference", false], ["variables", 2, "reasoning", false], ["logic", 3, "reasoning", false],
      ["pseudocode", 4, "strong-scaffold", false], ["structure", 5, "strong-scaffold", false],
    ]);
  });
  it("records every reveal with content version, category, strength and separate reveal/application evidence", () => {
    const events = addTwoNumbers.hints.map((hint, index) => recordHintReveal(addTwoNumbers, hint, "attempt", String(index), "2026-10-05T00:00:00Z"));
    expect(events).toHaveLength(5);
    events.forEach((event, index) => {
      expect(event).toMatchObject({ contentVersion: 1, problemId: "add_two_numbers", category: addTwoNumbers.hints[index].category, strength: index + 1, codeRevealing: false, applied: false });
      expect(event).not.toHaveProperty("source");
    });
  });
  it("encodes correct-output / missing-storage independently of the stored-result fixture", () => {
    const fixtures = validateAssessmentFixtures(additionFixtures, addTwoNumbers);
    expect(fixtures[1]).toMatchObject({ source: "a = 5\nb = 10\nprint(a + b)\n", expectedStdout: "15\n", functional: "pass", concept: "missing", objectiveId: "add_objective_stored_sum" });
    expect(fixtures[0]).toMatchObject({ functional: "pass", concept: "pass", expectedStdout: fixtures[1].expectedStdout });
  });
  it("rejects stale fixture versions and conflicting expected output", () => {
    expect(() => validateAssessmentFixtures([{ ...additionFixtures[0], contentVersion: 2 }], addTwoNumbers)).toThrow();
    expect(() => validateAssessmentFixtures([{ ...additionFixtures[1], expectedStdout: "20\n" }], addTwoNumbers)).toThrow();
  });
});
