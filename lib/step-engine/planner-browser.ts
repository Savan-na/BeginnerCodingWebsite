import type { PlanningInput } from "../contracts/edit-plan";
import { parsePythonStructure } from "../parser/python-parser";
import { planSafeEdit } from "./plan-safe-edit";
export { isPlanCurrent } from "./plan-safe-edit";

export function planProblemEdit(input: PlanningInput) { return planSafeEdit(input, parsePythonStructure); }
