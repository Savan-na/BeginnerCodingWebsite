import type { ProblemDefinition } from "../../content/schema/problem";
import type { LatestRuntimeEvidence } from "../contracts/next-action";
import { analyseProblem } from "./browser";
import { selectNextAction } from "./select-next-action";
export { isProposalCurrent } from "./select-next-action";

export async function proposeNextAction(source: string, problem: ProblemDefinition, latest?: LatestRuntimeEvidence) {
  return selectNextAction(source, problem, await analyseProblem(source, problem), latest);
}
