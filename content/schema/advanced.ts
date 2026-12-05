import { z } from "zod";
import { MODULE_FILE_NAME } from "../../lib/contracts/runtime";
import { conceptRequirementSchema } from "./practice";

/**
 * Advanced practice problems (decision 0008 §3, specification Section 7.7). Harder problems with
 * functions, dictionaries, classes and several files. The learner orders the authored "how a person
 * would solve it" sentences, reads the pseudocode, then writes code. Unlike every other problem,
 * Advanced content ships its reference answer, because the learner may choose to see it after a Run.
 */
const id = z.string().regex(/^[a-z][a-z0-9_]*$/);
const text = z.string().min(1);
const fileName = z.string().refine((name) => name === "main.py" || MODULE_FILE_NAME.test(name), "A file is main.py or a simple module name such as shapes.py");

/** One sentence of the human solution. Sentences sharing a `group` may swap places. */
const thinkingCard = z.strictObject({ id, text, why: text.optional(), group: id.optional() });

export const advancedProblemSchema = z.strictObject({
  id,
  version: z.number().int().positive(),
  title: text,
  concepts: z.array(text).min(2),
  /** The Python rules this problem shows (decision 0008 §2). */
  rules: z.array(id).min(1).max(8),
  prompt: text,
  examples: z.array(z.strictObject({ data: text, answer: text, note: text.optional() })).min(1).max(4),
  /** main.py first; other files are modules it imports. */
  files: z.array(z.strictObject({ name: fileName, starter: z.string() })).min(1).max(5),
  /** The given-data line in main.py: `name = value`. Each test replaces only its value. */
  givenData: z.strictObject({ name: z.string().regex(/^[a-z_][a-z0-9_]*$/), value: text }),
  expectedStdout: text,
  edgeCases: z.array(z.strictObject({ value: text, expectedStdout: text, why: text })).min(1).max(4),
  /** How a person would solve it, one sentence each, in the correct order. */
  thinking: z.array(thinkingCard).min(3).max(12),
  /** Pseudocode that follows the sentences above. */
  pseudocode: text,
  /** The reference answer, one entry per file. */
  reference: z.array(z.strictObject({ name: fileName, source: text })).min(1),
  /** Idea checks; `file` defaults to main.py. */
  requirements: z.array(conceptRequirementSchema.extend({ file: fileName.optional() })).min(1),
});

export type AdvancedProblem = z.infer<typeof advancedProblemSchema>;
export type AdvancedProblemInput = z.input<typeof advancedProblemSchema>;
export type ThinkingCard = z.infer<typeof thinkingCard>;

/** Cross-checks that the schema cannot express. */
export function validateAdvancedProblems(problems: readonly AdvancedProblem[], ruleIds: readonly string[]): void {
  const ids = problems.map((p) => p.id);
  if (new Set(ids).size !== ids.length) throw new Error("Advanced problem ids must be unique");
  for (const p of problems) {
    const names = p.files.map((f) => f.name);
    if (names[0] !== "main.py") throw new Error(`The first file of ${p.id} must be main.py`);
    if (new Set(names).size !== names.length) throw new Error(`Duplicate file in ${p.id}`);
    if (p.reference.map((f) => f.name).join() !== names.join()) throw new Error(`The reference of ${p.id} must have the same files`);
    if (!p.files[0].starter.includes(`${p.givenData.name} = ${p.givenData.value}`)) throw new Error(`main.py of ${p.id} must start with its given data`);
    if (!p.reference[0].source.includes(`${p.givenData.name} = ${p.givenData.value}`)) throw new Error(`The reference main.py of ${p.id} must keep its given data`);
    for (const r of p.requirements) if (r.file && !names.includes(r.file)) throw new Error(`Requirement ${r.id} of ${p.id} names an unknown file`);
    for (const rule of p.rules) if (!ruleIds.includes(rule)) throw new Error(`Unknown Python rule ${rule} in ${p.id}`);
    const cardIds = p.thinking.map((c) => c.id);
    if (new Set(cardIds).size !== cardIds.length) throw new Error(`Duplicate sentence id in ${p.id}`);
    for (const card of p.thinking) if (card.group) {
      const at = p.thinking.map((c, i) => (c.group === card.group ? i : -1)).filter((i) => i >= 0);
      if (at[at.length - 1] - at[0] !== at.length - 1) throw new Error(`Group ${card.group} must be contiguous in ${p.id}`);
    }
    if (!p.expectedStdout.endsWith("\n") || p.edgeCases.some((e) => !e.expectedStdout.endsWith("\n"))) throw new Error(`Expected output must end with a newline in ${p.id}`);
  }
}
