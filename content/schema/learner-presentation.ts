import { z } from "zod";
import type { ProblemDefinition } from "./problem";

const text = z.string().trim().min(1).max(180);
const schema = z.strictObject({
  schemaVersion: z.literal(1), id: text, version: z.number().int().positive(),
  problemId: text, problemVersion: z.number().int().positive(), executionSummary: text,
  flow: z.array(z.strictObject({ id: text, logicNodeId: text, role: z.enum(["input", "process", "store", "output"]), label: text })).min(1),
  // One action per line, laid out like code: `indent` is the block depth under a loop or if (decision 0008 §5).
  pseudocode: z.array(z.strictObject({ pseudocodeId: text, text, indent: z.number().int().min(0).max(3).optional() })).min(1),
});
export type LearnerPresentation = z.infer<typeof schema>;
/** Presentation has its own version; existing curriculum, objective and attempt versions do not change. */
export function validateLearnerPresentation(input: unknown, problem: ProblemDefinition): LearnerPresentation {
  const result = schema.parse(input);
  if (result.problemId !== problem.id || result.problemVersion !== problem.version) throw new Error("Presentation problem/version mismatch");
  if (new Set(result.flow.map((node) => node.id)).size !== result.flow.length) throw new Error("Duplicate visual node ID");
  if (result.flow.some((node) => !problem.logicNodes.some((logic) => logic.id === node.logicNodeId))) throw new Error("Unknown logic node reference");
  if (problem.logicNodes.some((logic) => !result.flow.some((node) => node.logicNodeId === logic.id))) throw new Error("Missing authored logic node");
  if (new Set(result.pseudocode.map((line) => line.pseudocodeId)).size !== result.pseudocode.length || result.pseudocode.length !== problem.pseudocode.length || result.pseudocode.some((line) => !problem.pseudocode.some((authored) => authored.id === line.pseudocodeId))) throw new Error("Invalid pseudocode references");
  return result;
}
