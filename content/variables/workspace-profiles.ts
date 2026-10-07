import type { ProblemDefinition } from "../schema/problem";
import { additionPlanning } from "./add-two-numbers-planning";
import { additionAssessment } from "./add-two-numbers-assessment";
import { additionPresentation } from "./add-two-numbers-presentation";
import { multiplicationWorkspaces } from "./multiplication-workspaces";

import { collectionWorkspace, type CollectionAssessmentProfile } from "../families/workspaces";

type ProblemVersion = Pick<ProblemDefinition,"id" | "version">;
const product = (problem: ProblemVersion) => multiplicationWorkspaces.find((w) => w.problem.id === problem.id && w.problem.version === problem.version);
export const planningFor = (problem: ProblemDefinition) => product(problem)?.planning ?? additionPlanning;
export const assessmentFor = (problem: ProblemVersion) => collectionWorkspace(problem)?.assessment ?? product(problem)?.assessment ?? additionAssessment;
export const presentationFor = (problem: ProblemDefinition) => collectionWorkspace(problem)?.presentation ?? product(problem)?.presentation ?? additionPresentation;
export const operatorFor = (problem: ProblemDefinition): "+" | "*" => product(problem) ? "*" : "+";
export const recognitionPolicyFor = (problem: ProblemDefinition): "addition-structural-v1" | "multiplication-structural-v1" | "loop-structural-v1" | "builtin-average-structural-v1" => collectionWorkspace(problem)?.assessment.recognitionPolicyVersion ?? (product(problem) ? "multiplication-structural-v1" : "addition-structural-v1");
export type ArithmeticOnlyAssessmentProfile = typeof additionAssessment | typeof multiplicationWorkspaces[number]["assessment"];
export type ArithmeticAssessmentProfile = ArithmeticOnlyAssessmentProfile | CollectionAssessmentProfile;
