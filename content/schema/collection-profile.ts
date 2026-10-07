import type { ProblemDefinition } from "./problem";
import { collectionWorkspace, type CollectionAssessmentProfile, type CollectionPlanningProfile } from "../families/workspaces";

function exact(a: unknown,b: unknown): boolean {
  if(a===b) return true;
  if(!a || !b || typeof a!=="object" || typeof b!=="object" || Array.isArray(a)!==Array.isArray(b)) return false;
  const x=a as Record<string,unknown>,y=b as Record<string,unknown>;
  return Object.keys(x).length===Object.keys(y).length && Object.keys(y).every((key) => Object.hasOwn(x,key) && exact(x[key],y[key]));
}
/** Frozen profiles and graph contracts, independent of runtime and editor code. */
export function validateCollectionProfiles(problem: ProblemDefinition, planning: unknown, assessment: unknown): {planning:CollectionPlanningProfile;assessment:CollectionAssessmentProfile} {
  const w=collectionWorkspace(problem);
  if(!w || !exact(planning,w.planning) || !exact(assessment,w.assessment)) throw new Error("Unknown collection profile or version");
  for(const key of ["topicId","patternId","contextId","primarySkillId","secondarySkillIds","steps","conceptObjectives","functionalTests","execution","misconceptionRuleIds"] as const) if(!exact(problem[key],w.problem[key])) throw new Error(`Collection profile/contract mismatch: ${key}`);
  if(!w.planning.values.length || w.planning.values.some((v) => !Number.isFinite(v))) throw new Error("Authored collection must be explicitly non-empty and numeric");
  if(w.planning.kind==="boundary" && problem.id!=="collection_boundary_repair") throw new Error("Unknown boundary misconception reference");
  return {planning:w.planning,assessment:w.assessment};
}
