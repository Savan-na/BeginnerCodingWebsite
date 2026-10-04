import { describe, expect, it } from "vitest";
import { validateBundle, validateProblem } from "../../content/schema/problem";
import { infrastructureFixture, fixtureRegistry } from "../../content/fixtures/infrastructure";

describe("content contract", () => {
  it("accepts a versioned, linked fixture", () => { expect(validateProblem(infrastructureFixture, fixtureRegistry).id).toBe("schema_fixture"); });
  const mutations = {
    "broken phrase": (p: typeof infrastructureFixture) => { p.prompt = "Different words"; },
    "step cycle": (p: typeof infrastructureFixture) => { p.steps[0].prerequisiteIds = ["print"]; },
    "logic cycle": (p: typeof infrastructureFixture) => { p.logicNodes[0].dependsOn = ["display"]; },
    "unknown skill": (p: typeof infrastructureFixture) => { p.primarySkillId = "missing"; },
    "unknown objective": (p: typeof infrastructureFixture) => { p.steps[0].objectiveIds = ["missing"]; },
    "unknown prerequisite": (p: typeof infrastructureFixture) => { p.steps[0].prerequisiteIds = ["missing"]; },
    "unknown recogniser": (p: typeof infrastructureFixture) => { p.steps[0].recogniserId = "missing"; },
    "unknown safe edit": (p: typeof infrastructureFixture) => { p.steps[0].safeEditId = "missing"; },
    "missing why": (p: typeof infrastructureFixture) => { p.steps[0].why = ""; },
    "missing Hint category": (p: typeof infrastructureFixture) => { p.hints.pop(); },
    "missing tests": (p: typeof infrastructureFixture) => { p.functionalTests = []; },
    "no required objective": (p: typeof infrastructureFixture) => { p.conceptObjectives[0].required = false; },
    "duplicate step": (p: typeof infrastructureFixture) => { p.steps.push(p.steps[0]); },
  };
  for (const [label, mutate] of Object.entries(mutations)) it(`rejects ${label}`, () => {
    const fixture = structuredClone(infrastructureFixture); mutate(fixture);
    expect(() => validateProblem(fixture, fixtureRegistry)).toThrow();
  });
  it("rejects duplicate problem IDs", () => { expect(() => validateBundle([infrastructureFixture, infrastructureFixture], fixtureRegistry)).toThrow("Duplicate problem"); });
  it("rejects execution contracts outside the currently supported fixed-script schema", () => {
    expect(() => validateProblem({ ...infrastructureFixture, execution: { mode: "stdin_fixtures" } }, fixtureRegistry)).toThrow();
  });
});
