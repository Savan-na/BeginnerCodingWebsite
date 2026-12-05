import { planSession, firstEligibility } from "./planner";
import type { Eligibility } from "../contracts/session";
import { validateM12Bundle } from "../../content/m12-bundle";
import { broaderTopicMicros } from "../../content/interactions/broader-topics";

/**
 * Quick Practice options (decision 0011 §1): how many tasks and which topics. Pure: no browser,
 * storage or UI. Whether an option can be offered is decided by the real session planner, so the
 * Adjust menu never offers a practice the authored pool cannot fill.
 */
export type QuickScope = "mixed" | "variables" | "loops";
export type QuickLength = 10 | 13 | 15;
export interface QuickOptions { length: QuickLength; scope: QuickScope }

export const DEFAULT_QUICK: QuickOptions = { length: 13, scope: "mixed" };
export const QUICK_LENGTHS: readonly QuickLength[] = [10, 13, 15];
export const QUICK_SCOPES: readonly { id: QuickScope; label: string }[] = [
  { id: "mixed", label: "Mixed" }, { id: "variables", label: "Variables" }, { id: "loops", label: "Loops" },
];
const SCOPE_TOPICS: Record<QuickScope, string[]> = {
  mixed: ["python_foundations", "variables_arithmetic", "loops"],
  variables: ["python_foundations", "variables_arithmetic"],
  loops: ["python_foundations", "loops"],
};

/**
 * Decision 0011 stage 4: the broader Foundations topics (text, functions, dictionaries, try/except,
 * classes, modules) share the python_foundations topic, so Variables and Loops leave out their tasks
 * and their Combined problems by name. While and nested loops belong to Loops. Mixed has everything.
 */
const broaderPatterns = new Set(broaderTopicMicros.filter((m) => m.topicId === "python_foundations").map((m) => m.patternId));
export const BROADER_FOUNDATION_IDS: readonly string[] = [
  ...broaderTopicMicros.filter((m) => broaderPatterns.has(m.patternId)).map((m) => m.id),
  ...validateM12Bundle().problems.filter((p) => broaderPatterns.has(p.patternId)).map((p) => p.id),
].sort();
const SCOPE_EXCLUDED: Record<QuickScope, readonly string[]> = { mixed: [], variables: BROADER_FOUNDATION_IDS, loops: BROADER_FOUNDATION_IDS };

/** Options from a URL; anything unknown falls back to the default. */
export function parseQuickOptions(params: URLSearchParams): QuickOptions {
  const length = Number(params.get("length")), scope = params.get("scope");
  return {
    length: (QUICK_LENGTHS as readonly number[]).includes(length) ? length as QuickLength : DEFAULT_QUICK.length,
    scope: QUICK_SCOPES.some((s) => s.id === scope) ? scope as QuickScope : DEFAULT_QUICK.scope,
  };
}

/** The URL that starts a new practice with these options. */
export function quickStartHref(options: QuickOptions = DEFAULT_QUICK): string {
  return options.length === DEFAULT_QUICK.length && options.scope === DEFAULT_QUICK.scope ? "/session?new=1" : `/session?new=1&length=${options.length}&scope=${options.scope}`;
}

/** Session eligibility for these options, keeping what the learner's own evidence has oriented. */
export function quickEligibility(options: QuickOptions, fromEvidence: Eligibility = firstEligibility): Eligibility {
  return { topicIds: [...SCOPE_TOPICS[options.scope]], orientedSkillIds: [...fromEvidence.orientedSkillIds], transferSourceIds: [...fromEvidence.transferSourceIds], excludedIds: [...SCOPE_EXCLUDED[options.scope]] };
}

/**
 * Plan a new practice. The very first practice on a device keeps the safe authored order (§7.5);
 * every later one uses a new seed. A few seeds are tried before reporting a shortage, because the
 * planner's search order depends on the seed.
 */
export function planQuickPractice(options: QuickOptions, fromEvidence: Eligibility, first: boolean, newSeed: () => string) {
  const eligibility = quickEligibility(options, fromEvidence);
  let result = planSession(first ? "first-session-v1" : newSeed(), options.length, eligibility);
  for (let i = 0; result.kind !== "plan" && !first && i < 4; i++) result = planSession(newSeed(), options.length, eligibility);
  return result;
}

/** Why an option cannot be offered, or null when it can. */
export function quickUnavailable(options: QuickOptions, fromEvidence: Eligibility): string | null {
  const result = planSession("availability-probe", options.length, quickEligibility(options, fromEvidence));
  if (result.kind === "plan") return null;
  if (options.scope === "loops") return "Loops opens after you finish a practice, because loop tasks build on earlier ones.";
  return `There are not enough different ${options.scope === "variables" ? "variables" : ""} tasks yet for ${options.length}.`.replace("  ", " ");
}
