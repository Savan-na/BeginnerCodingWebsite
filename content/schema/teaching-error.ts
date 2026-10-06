import { z } from "zod";
import { hintCategories } from "./problem";

export const supportedTeachingErrorTypes = [
  "NameError", "SyntaxError", "TypeError", "ZeroDivisionError", "IndexError",
] as const;

const stableId = z.string().regex(/^[a-z][a-z0-9_.-]*$/, "Expected a stable lowercase ID");
const shortExplanation = z.string().min(1).max(400)
  .refine((text) => text.trim() === text && /\S/.test(text) && !/[\r\n]/.test(text),
    "An explanation must be a short, non-empty authored paragraph");

export const teachingErrorDefinitionSchema = z.strictObject({
  id: stableId,
  exceptionType: z.enum(supportedTeachingErrorTypes),
  explanation: shortExplanation,
  hintCategory: z.enum(hintCategories).optional(),
  debugAvailable: z.boolean(),
  codeRevealing: z.literal(false),
});

/** Content version identifies authored wording; runtime interpretation has its own policy version. */
export const teachingErrorRegistrySchema = z.strictObject({
  schemaVersion: z.literal(1),
  id: stableId,
  contentVersion: z.number().int().positive(),
  explanations: z.array(teachingErrorDefinitionSchema).length(supportedTeachingErrorTypes.length),
}).superRefine((registry, context) => {
  const ids = new Set<string>();
  const types = new Set<string>();
  registry.explanations.forEach((entry, index) => {
    if (ids.has(entry.id)) context.addIssue({ code: "custom", path: ["explanations", index, "id"], message: "Duplicate teaching explanation ID" });
    if (types.has(entry.exceptionType)) context.addIssue({ code: "custom", path: ["explanations", index, "exceptionType"], message: "Duplicate teaching exception type" });
    ids.add(entry.id);
    types.add(entry.exceptionType);
    const expectedHint = entry.exceptionType === "NameError" ? "variables" : "tools";
    if (entry.hintCategory !== undefined && entry.hintCategory !== expectedHint) {
      context.addIssue({ code: "custom", path: ["explanations", index, "hintCategory"], message: "Hint category does not match the approved technical help reference" });
    }
    if (entry.exceptionType === "SyntaxError" && entry.debugAvailable) {
      context.addIssue({ code: "custom", path: ["explanations", index, "debugAvailable"], message: "SyntaxError must not promise executable Debug replay" });
    }
  });
  for (const required of supportedTeachingErrorTypes) {
    if (!types.has(required)) context.addIssue({ code: "custom", path: ["explanations"], message: `Missing authored explanation for ${required}` });
  }
});

export type TeachingErrorType = typeof supportedTeachingErrorTypes[number];
export type TeachingErrorDefinition = z.infer<typeof teachingErrorDefinitionSchema>;
export type TeachingErrorRegistry = z.infer<typeof teachingErrorRegistrySchema>;

export function validateTeachingErrorRegistry(input: unknown): TeachingErrorRegistry {
  return teachingErrorRegistrySchema.parse(input);
}
