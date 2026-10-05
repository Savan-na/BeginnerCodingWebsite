import type { ProblemDefinition } from "../../content/schema/problem";
import { parsePythonStructure } from "../parser/python-parser";
import { recogniseProblem, unavailableRecognition } from "./recognise";
export { isRecognitionCurrent } from "./recognise";

/** Browser adapter: no React, Monaco or editing capability. */
export async function analyseProblem(source: string, problem: ProblemDefinition) {
  try { return recogniseProblem(await parsePythonStructure(source), problem); }
  catch { return unavailableRecognition(source, problem, "Structural analysis is unavailable or exceeded its bounds. Keep the source and use authored help."); }
}
