import { z } from "zod";
import type { ProblemDefinition } from "./problem";

const fixtureSchema = z.strictObject({
  id: z.string().regex(/^[a-z][a-z0-9_]*$/), problemId: z.string(), contentVersion: z.number().int(),
  functionalTestId: z.string(), objectiveId: z.string(), source: z.string().min(1), expectedStdout: z.string(),
  functional: z.enum(["pass", "fail"]), concept: z.enum(["pass", "missing", "unverified"]), why: z.string().regex(/\S/),
});
export function validateAssessmentFixtures(input: unknown, problem: ProblemDefinition) {
  const fixtures = z.array(fixtureSchema).min(1).parse(input);
  if (new Set(fixtures.map((f) => f.id)).size !== fixtures.length) throw new Error("Duplicate fixture ID");
  for (const fixture of fixtures) {
    const test = problem.functionalTests.find((test) => test.id === fixture.functionalTestId);
    if (fixture.problemId !== problem.id || fixture.contentVersion !== problem.version || !test || !problem.conceptObjectives.some((o) => o.id === fixture.objectiveId && o.required)) throw new Error("Invalid fixture reference/version");
    if (fixture.functional === "pass" && fixture.expectedStdout !== test.expectedStdout) throw new Error("Fixture contradicts expected output");
  }
  return fixtures;
}
