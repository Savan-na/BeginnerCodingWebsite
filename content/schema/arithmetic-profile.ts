import { collectionWorkspace } from "../families/workspaces";
import { validateCollectionProfiles } from "./collection-profile";
import { z } from "zod";
import type { ProblemDefinition } from "./problem";
import { validateAdditionAssessment } from "./addition-assessment";
import { validateAdditionPlanning } from "./addition-planning";
import { assessmentFor, planningFor, type ArithmeticAssessmentProfile } from "../variables/workspace-profiles";

// Exact versioned authored profiles: unknown profiles never become guessed defaults.
function sameProfile(input: unknown, expected: unknown): boolean {
  if (input === expected) return true;
  if (!input || !expected || typeof input !== "object" || typeof expected !== "object" || Array.isArray(input) !== Array.isArray(expected)) return false;
  const a = input as Record<string,unknown>, b = expected as Record<string,unknown>, keys = Object.keys(b);
  return Object.keys(a).length === keys.length && keys.every((key) => Object.hasOwn(a,key) && sameProfile(a[key],b[key]));
}
export function validateArithmeticAssessment(input: unknown, problem: ProblemDefinition): ArithmeticAssessmentProfile {
  const family=collectionWorkspace(problem);
  if(family) return validateCollectionProfiles(problem,family.planning,input).assessment;
  if (problem.id === "add_two_numbers") return validateAdditionAssessment(input, problem);
  const expected = assessmentFor(problem), planning = planningFor(problem);
  if ("requiredStepIds" in expected) throw new Error("Unmatched collection profile");
  if (expected.problemId !== problem.id || !sameProfile(input,expected)) throw new Error("Unknown arithmetic assessment profile");
  const ids = [...expected.inputStepIds, expected.storageStepId, expected.outputStepId];
  const recognisers = ["numeric_input_assignment", "numeric_input_assignment", "stored_input_product", "print_stored_result"];
  const steps = ids.map((id) => problem.steps.find((s) => s.id === id));
  const expectedValue = planning.inputs[0].value * planning.inputs[1].value;
  if (problem.version !== expected.contentVersion || problem.patternId !== "combine_store_display" || problem.execution.mode !== "fixed_script" || problem.steps.length !== 4 || new Set(ids).size !== 4 || steps.some((s,i) => s?.recogniserId !== recognisers[i]) || steps.slice(0,2).some((s) => s!.prerequisiteIds.length) || steps[2]!.prerequisiteIds.length !== 2 || !expected.inputStepIds.every((id) => steps[2]!.prerequisiteIds.includes(id)) || steps[3]!.prerequisiteIds.length !== 1 || steps[3]!.prerequisiteIds[0] !== expected.storageStepId || !steps[2]!.objectiveIds.includes(expected.objectiveId) || problem.conceptObjectives.length !== 1 || problem.conceptObjectives[0].id !== expected.objectiveId || !problem.conceptObjectives[0].required || problem.conceptObjectives[0].recogniserId !== "stored_input_product" || problem.functionalTests.length !== 1 || problem.functionalTests[0].id !== expected.functionalTestId || problem.functionalTests[0].expectedStdout !== `${expectedValue}\n` || problem.functionalTests[0].timeoutMs !== 5000) throw new Error("Arithmetic assessment references or fixed contract mismatch");
  return expected;
}
export function validateArithmeticPlanning(input: unknown, problem: ProblemDefinition) {
  if (problem.id === "add_two_numbers") return validateAdditionPlanning(input, problem);
  const expected = planningFor(problem);
  if (expected.problemId !== problem.id || !sameProfile(input,expected)) throw new Error("Unknown arithmetic planning profile");
  for (const name of [...expected.inputs.map((i) => i.defaultName), expected.resultName]) z.string().regex(/^[a-z][a-z0-9_]*$/).parse(name);
  validateArithmeticAssessment(assessmentFor(problem), problem);
  return expected;
}
