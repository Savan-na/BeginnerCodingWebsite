import { z } from "zod";

/**
 * Review record (decision 0009). For the learning report, it keeps, per problem:
 * - the last few distinct mistakes, each with the code that ran, and
 * - the learner's latest working solution.
 *
 * It is stored only on this device, in the same local store as attempts. Local deletion clears it,
 * and the learner export includes it. It keeps no timing and no per-keystroke history. It is not
 * evidence: it never changes completion, skill state or scaffold level.
 */
export const REVIEW_KEY = "practice:review:v1";
export const REVIEW_LIMITS = { problems: 200, mistakesPerProblem: 3, source: 6000, files: 5, message: 300 } as const;

const id = z.string().regex(/^[a-z][a-z0-9_]*$/).max(100);
const fileName = z.string().regex(/^[a-z][a-z0-9_]{0,30}\.py$/);
const files = z.array(z.strictObject({ name: fileName, source: z.string().max(REVIEW_LIMITS.source) })).min(1).max(REVIEW_LIMITS.files);

export const mistakeSchema = z.strictObject({
  /** error: Python stopped. output: it ran, but printed something else. idea: right output, practised idea missing. test: a test case failed. */
  kind: z.enum(["error", "output", "idea", "test"]),
  /** Python's error type and message, exactly as reported (error only). */
  errorType: z.string().max(60).optional(),
  message: z.string().max(REVIEW_LIMITS.message).optional(),
  /** File and line Python reported (error only). */
  file: fileName.optional(),
  line: z.number().int().positive().optional(),
  /** The authored reason a requirement or objective was not met (idea only). */
  reason: z.string().max(REVIEW_LIMITS.message).optional(),
  /** What was expected and what was printed, first differing line only (output and test). */
  expected: z.string().max(REVIEW_LIMITS.message).optional(),
  printed: z.string().max(REVIEW_LIMITS.message).optional(),
  /** The test case's given value (test only). */
  value: z.string().max(REVIEW_LIMITS.message).optional(),
  /** The code that ran when this mistake happened. */
  files,
  /** How many runs ended with this same mistake. */
  count: z.number().int().positive().max(9999),
});
export type Mistake = z.infer<typeof mistakeSchema>;
export type ReviewFiles = z.infer<typeof files>;

export const reviewRecordSchema = z.strictObject({
  schemaVersion: z.literal(1),
  policyVersion: z.literal("practice-review-v1"),
  problems: z.array(z.strictObject({
    problemId: id,
    version: z.number().int().positive(),
    tier: z.enum(["basic", "combined", "advanced"]),
    mistakes: z.array(mistakeSchema).max(REVIEW_LIMITS.mistakesPerProblem),
    /** The learner's latest code that passed both the output and the idea checks. */
    solution: files.optional(),
  })).max(REVIEW_LIMITS.problems),
});
export type ReviewRecord = z.infer<typeof reviewRecordSchema>;
export type ReviewTier = ReviewRecord["problems"][number]["tier"];
export const emptyReviewRecord: ReviewRecord = { schemaVersion: 1, policyVersion: "practice-review-v1", problems: [] };

export function readReviewRecord(input: unknown): ReviewRecord {
  const parsed = reviewRecordSchema.safeParse(input);
  return parsed.success ? parsed.data : emptyReviewRecord;
}

const clip = (text: string, max: number = REVIEW_LIMITS.message) => [...text].length <= max ? text : `${[...text].slice(0, max - 1).join("")}…`;
const clipFiles = (input: readonly { name: string; source: string }[]): ReviewFiles =>
  input.slice(0, REVIEW_LIMITS.files).map((f) => ({ name: f.name, source: clip(f.source, REVIEW_LIMITS.source) }));
/** Two mistakes are "the same" when they would teach the same thing. */
const sameMistake = (a: Mistake, b: Omit<Mistake, "count" | "files">) =>
  a.kind === b.kind && a.errorType === b.errorType && a.message === b.message && a.reason === b.reason && a.value === b.value && a.expected === b.expected;

type Key = { problemId: string; version: number; tier: ReviewTier };
function upsert(record: ReviewRecord, key: Key, change: (entry: ReviewRecord["problems"][number]) => ReviewRecord["problems"][number]): ReviewRecord {
  const at = record.problems.findIndex((p) => p.problemId === key.problemId && p.version === key.version);
  const current = at === -1 ? { ...key, mistakes: [] } : record.problems[at];
  const next = change(current);
  const others = record.problems.filter((_, i) => i !== at);
  // The problem worked on last moves to the end; the oldest problem is dropped beyond the limit.
  return reviewRecordSchema.parse({ ...record, problems: [...others, next].slice(-REVIEW_LIMITS.problems) });
}

/** A run outcome, before it is stored. Text is clipped to the record's limits. */
export type MistakeInput = Omit<Mistake, "count" | "files"> & { files: readonly { name: string; source: string }[] };

/**
 * Adds one mistake. The same mistake again only increases its count and keeps the newest code;
 * only the last few distinct mistakes of a problem are kept.
 */
export function withMistake(record: ReviewRecord, key: Key, input: MistakeInput): ReviewRecord {
  const { files: ran, ...rest } = input;
  const fields = Object.fromEntries(Object.entries(rest).filter(([, v]) => v !== undefined).map(([k, v]) => [k, typeof v === "string" ? clip(v) : v])) as Omit<Mistake, "count" | "files">;
  return upsert(record, key, (entry) => {
    const same = entry.mistakes.find((m) => sameMistake(m, fields));
    const updated: Mistake = { ...fields, files: clipFiles(ran), count: Math.min(9999, (same?.count ?? 0) + 1) };
    const kept = entry.mistakes.filter((m) => m !== same);
    return { ...entry, mistakes: [...kept, updated].slice(-REVIEW_LIMITS.mistakesPerProblem) };
  });
}

/** Keeps the learner's latest working solution. */
export function withSolution(record: ReviewRecord, key: Key, solution: readonly { name: string; source: string }[]): ReviewRecord {
  return upsert(record, key, (entry) => ({ ...entry, solution: clipFiles(solution) }));
}

/** The first line where two outputs differ, for a short "expected / printed" pair. */
export function firstDifference(expected: string, printed: string): { expected: string; printed: string } {
  const a = expected.replace(/\n$/, "").split("\n"), b = printed ? printed.replace(/\n$/, "").split("\n") : [];
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if (a[i] !== b[i]) return { expected: a[i] ?? "(no more lines)", printed: b[i] ?? (printed ? "(no more lines)" : "(nothing printed)") };
  }
  return { expected: a.at(-1) ?? "", printed: b.at(-1) ?? "" };
}
