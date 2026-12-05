import { z } from "zod";

const text = z.string().trim().min(1);

/**
 * Python rules reference (decision 0006 refinement R6). General Python syntax, the same for every
 * task. It is documentation-level help: examples use their own neutral context and never show a
 * workspace task's solution.
 */
export const syntaxRuleSchema = z.strictObject({
  id: z.string().regex(/^[a-z][a-z0-9_]*$/),
  topic: text,
  title: text,
  /** The rule in one plain sentence. */
  idea: text,
  /** The same rule in symbols, e.g. "name ← value". */
  symbol: text,
  /** Correct, runnable Python. */
  python: text,
  /** What `python` prints, exactly, when it prints anything. Verified against real Python. */
  output: z.string().optional(),
  /** "How Python reads it": what Python does with the correct form, in 2–4 short steps. */
  reads: z.array(text).min(2).max(4),
  /** One more example in a different situation, with a one-line note. Verified against real Python. */
  another: z.strictObject({ note: text, python: text, output: z.string().optional() }),
  /**
   * Forms beginners bring from other languages or guess, with why Python rejects or misreads them,
   * and `says`: the exact message Python 3.14 shows (the site's runtime), or what happens instead.
   */
  notPython: z.array(z.strictObject({ code: text, why: text, says: text })).default([]),
});
export const syntaxRulesSchema = z.strictObject({
  schemaVersion: z.literal(1),
  id: text,
  contentVersion: z.number().int().positive(),
  rules: z.array(syntaxRuleSchema).min(1),
});
export type SyntaxRule = z.infer<typeof syntaxRuleSchema>;
export type SyntaxRules = z.infer<typeof syntaxRulesSchema>;
export type SyntaxRulesInput = z.input<typeof syntaxRulesSchema>;

export function validateSyntaxRules(value: unknown): SyntaxRules {
  const rules = syntaxRulesSchema.parse(value);
  const ids = new Set<string>();
  for (const rule of rules.rules) {
    if (ids.has(rule.id)) throw new Error(`Duplicate syntax rule id ${rule.id}`);
    ids.add(rule.id);
  }
  return rules;
}
