import type { ProblemDefinition } from "../schema/problem";
import { additionPlanning } from "./add-two-numbers-planning";
import { additionAssessment } from "./add-two-numbers-assessment";
import { additionPresentation } from "./add-two-numbers-presentation";
import { multiplicationWorkspaces } from "./multiplication-workspaces";

type ProblemVersion = Pick<ProblemDefinition,"id" | "version">;
const product = (problem: ProblemVersion) => multiplicationWorkspaces.find((w) => w.problem.id === problem.id && w.problem.version === problem.version);
export const planningFor = (problem: ProblemDefinition) => product(problem)?.planning ?? additionPlanning;
export const assessmentFor = (problem: ProblemVersion) => product(problem)?.assessment ?? additionAssessment;
export const presentationFor = (problem: ProblemDefinition) => product(problem)?.presentation ?? additionPresentation;
export const operatorFor = (problem: ProblemDefinition): "+" | "*" => product(problem) ? "*" : "+";
export const recognitionPolicyFor = (problem: ProblemDefinition): "addition-structural-v1" | "multiplication-structural-v1" => product(problem) ? "multiplication-structural-v1" : "addition-structural-v1";
export type ArithmeticAssessmentProfile = ReturnType<typeof assessmentFor>;
