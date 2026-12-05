import { describe, expect, it } from "vitest";
import { DEFAULT_QUICK, parseQuickOptions, planQuickPractice, quickStartHref, quickUnavailable, type QuickOptions } from "../../lib/session/quick-options";
import { firstEligibility, planSession } from "../../lib/session/planner";

// Decision 0011 §1: Start always means a new practice; Adjust offers only what the authored pool can fill.
let n = 0;
const seed = () => `seed-${++n}`;

describe("Quick Practice options", () => {
  it("parses URLs and falls back to 13 mixed", () => {
    expect(parseQuickOptions(new URLSearchParams(""))).toEqual(DEFAULT_QUICK);
    expect(parseQuickOptions(new URLSearchParams("length=10&scope=variables"))).toEqual({ length: 10, scope: "variables" });
    expect(parseQuickOptions(new URLSearchParams("length=99&scope=strings"))).toEqual(DEFAULT_QUICK);
    expect(quickStartHref()).toBe("/session?new=1");
    expect(quickStartHref({ length: 15, scope: "mixed" })).toBe("/session?new=1&length=15&scope=mixed");
  });

  it("keeps the safe first-session order for a first practice", () => {
    const first = planQuickPractice(DEFAULT_QUICK, firstEligibility, true, seed);
    const safe = planSession("first-session-v1", 13, firstEligibility);
    expect(first.kind).toBe("plan"); expect(safe.kind).toBe("plan");
    if (first.kind === "plan" && safe.kind === "plan") expect(first.plan.tasks.map((t) => t.contentId)).toEqual(safe.plan.tasks.map((t) => t.contentId));
  });

  it("gives later practices a new seed and the requested length within the session contract", () => {
    const seeds = new Set<string>();
    for (const length of [10, 13, 15] as const) {
      const result = planQuickPractice({ length, scope: "mixed" }, firstEligibility, false, seed);
      expect(result.kind).toBe("plan");
      if (result.kind !== "plan") continue;
      seeds.add(result.plan.seed);
      expect(result.plan.tasks).toHaveLength(length);
      expect(new Set(result.plan.tasks.map((t) => t.contentId)).size).toBe(length);
      const forms = new Map<string, number>(); for (const t of result.plan.tasks) forms.set(t.form, (forms.get(t.form) ?? 0) + 1);
      expect(Math.max(...forms.values())).toBeLessThanOrEqual(3);
    }
    expect(seeds.size).toBe(3);
    expect([...seeds].includes("first-session-v1")).toBe(false);
  });

  it("variables scope uses only foundation and variables topics", () => {
    const result = planQuickPractice({ length: 10, scope: "variables" }, firstEligibility, false, seed);
    expect(result.kind).toBe("plan");
    if (result.kind === "plan") expect(result.plan.eligibility.topicIds).not.toContain("loops");
  });

  it("explains options the pool cannot fill instead of offering them", () => {
    const options: QuickOptions[] = [{ length: 15, scope: "variables" }, { length: 13, scope: "loops" }];
    for (const o of options) expect(quickUnavailable(o, firstEligibility)).toMatch(/not enough|Loops opens/);
    expect(quickUnavailable(DEFAULT_QUICK, firstEligibility)).toBeNull();
    expect(quickUnavailable({ length: 10, scope: "variables" }, firstEligibility)).toBeNull();
  });
});
