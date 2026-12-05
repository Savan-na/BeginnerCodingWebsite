import { z } from "zod";

/**
 * Practice path content (decision 0007, specification Section 5.5).
 * A single-concept problem practises one Python rule. Completion is recorded, but skill state is not.
 */
const id = z.string().regex(/^[a-z][a-z0-9_]*$/);

/**
 * One structural query over the Tree-sitter syntax tree.
 * `text` and `textIncludes` compare normalised source: whitespace removed, single quotes read as double.
 */
export const nodeQuerySchema = z.strictObject({
  type: z.string().min(1),
  text: z.string().min(1).optional(),
  textIncludes: z.string().min(1).optional(),
  /** The node must have an ancestor of this type. */
  inside: z.string().min(1).optional(),
  /** The node must have no ancestor of this type. */
  notInside: z.string().min(1).optional(),
  /** Allowed number of matches; default at least one. */
  min: z.number().int().min(0).default(1),
  max: z.number().int().min(0).optional(),
});

/** A requirement passes when any of its alternative queries passes. */
export const conceptRequirementSchema = z.strictObject({
  id,
  anyOf: z.array(nodeQuerySchema).min(1),
  /** Learner-facing reason, shown when this requirement is not met. */
  missing: z.string().min(1),
});

export const singleConceptProblemSchema = z.strictObject({
  id,
  version: z.number().int().positive(),
  /** The Python rule this problem practises (content/python/syntax-rules.ts). */
  ruleId: id,
  title: z.string().min(1),
  prompt: z.string().min(1),
  starter: z.string(),
  /**
   * The whole program as pseudocode, one action per line, indented like code (decision 0008 §5).
   * It uses words and ← rather than Python syntax, so writing the practised rule stays the learner's job.
   */
  pseudocode: z.string().min(1).max(600).regex(/\n$/, "Pseudocode ends with a newline"),
  expectedStdout: z.string().min(1),
  requirements: z.array(conceptRequirementSchema).min(1),
});

/** A combined problem links to a workspace; it is listed, not re-authored, here. */
export const combinedEntrySchema = z.strictObject({
  id,
  title: z.string().min(1),
  href: z.string().regex(/^\/problem\/[a-z0-9-]+$/),
  concepts: z.array(z.string().min(1)).min(2),
});

export const practicePathSchema = z.strictObject({
  schemaVersion: z.literal(1),
  id,
  contentVersion: z.number().int().positive(),
  basics: z.array(z.strictObject({ topic: z.string().min(1), problems: z.array(singleConceptProblemSchema).min(1) })).min(1),
  combined: z.array(z.strictObject({ topic: z.string().min(1), problems: z.array(combinedEntrySchema).min(1) })).min(1),
});

export type NodeQuery = z.infer<typeof nodeQuerySchema>;
export type ConceptRequirement = z.infer<typeof conceptRequirementSchema>;
export type SingleConceptProblem = z.infer<typeof singleConceptProblemSchema>;
export type CombinedEntry = z.infer<typeof combinedEntrySchema>;
export type PracticePath = z.infer<typeof practicePathSchema>;
export type PracticePathInput = z.input<typeof practicePathSchema>;

/** Validates shape, unique ids, and that every rule id names an authored Python rule. */
export function validatePracticePath(input: PracticePathInput, ruleIds: readonly string[]): PracticePath {
  const path = practicePathSchema.parse(input);
  const basics = path.basics.flatMap((group) => group.problems);
  const ids = [...basics.map((p) => p.id), ...path.combined.flatMap((group) => group.problems.map((p) => p.id))];
  if (new Set(ids).size !== ids.length) throw new Error("Practice path ids must be unique");
  for (const problem of basics) {
    if (!ruleIds.includes(problem.ruleId)) throw new Error(`Unknown Python rule ${problem.ruleId} in ${problem.id}`);
    if (new Set(problem.requirements.map((r) => r.id)).size !== problem.requirements.length) throw new Error(`Duplicate requirement in ${problem.id}`);
    for (const query of problem.requirements.flatMap((r) => r.anyOf)) if (query.max !== undefined && query.max < query.min) throw new Error(`Impossible count in ${problem.id}`);
  }
  return path;
}
