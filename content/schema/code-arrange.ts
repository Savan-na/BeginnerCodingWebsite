import { z } from "zod";
import type { ProblemDefinition } from "./problem";
import type { MicroDefinition } from "./micro";

const id = z.string().regex(/^[a-z][a-z0-9_]*$/);
export const codeArrangeSchema = z.strictObject({
  schemaVersion: z.literal(1), version: z.literal(1), contentId: id, contentVersion: z.literal(1),
  title: z.string().min(1), goal: z.string().min(1), maxDepth: z.union([z.literal(0), z.literal(1)]),
  skillIds: z.array(id).min(1), dimension: z.literal("decomposition"), syntaxSupplied: z.literal(true),
  executionEligible: z.literal(true), practiceTimerEligible: z.literal(true),
  cards: z.array(z.strictObject({ id, text: z.string().min(1).max(200).refine(s => s.trim() === s && !/[\r\n]/.test(s)), depth: z.union([z.literal(0), z.literal(1)]) })).min(2).max(5),
  before: z.array(z.tuple([id, id])).min(1),
  initial: z.array(z.strictObject({ id, depth: z.union([z.literal(0), z.literal(1)]) })).min(2).max(5),
  variables: z.array(id).min(1).max(8), expectedStdout: z.string().max(200),
});
export type CodeArrangeDefinition = z.infer<typeof codeArrangeSchema>;
export function validateCodeArrange(input: unknown, problems: ProblemDefinition[], micros: MicroDefinition[], skillIds: string[]) {
  const d = codeArrangeSchema.parse(input), ids = d.cards.map(c => c.id);
  const original = [...problems, ...micros].find(c => c.id === d.contentId && c.version === d.contentVersion);
  if (!original || d.skillIds.some(s => !skillIds.includes(s)) || new Set(ids).size !== ids.length || d.initial.length !== ids.length || new Set(d.initial.map(c => c.id)).size !== ids.length || d.initial.some(c => !ids.includes(c.id) || c.depth > d.maxDepth) || d.cards.some(c => c.depth > d.maxDepth)) throw new Error("Invalid Code Arrange identity or cards");
  const visited = new Set<string>();
  function visit(card: string, path: string[]) { if (path.includes(card)) throw new Error("Code Arrange order cycle"); if (visited.has(card)) return; d.before.filter(([a]) => a === card).forEach(([,b]) => visit(b,[...path,card])); visited.add(card); }
  if (d.before.some(([a,b]) => a === b || !ids.includes(a) || !ids.includes(b))) throw new Error("Invalid Code Arrange dependency");
  ids.forEach(c => visit(c,[]));
  if ("functionalTests" in original && original.functionalTests[0].expectedStdout !== d.expectedStdout) throw new Error("Code Arrange contradicts fixed output");
  return d;
}
