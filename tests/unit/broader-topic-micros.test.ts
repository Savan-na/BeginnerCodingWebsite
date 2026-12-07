import { describe, expect, it } from "vitest";
import { broaderTopicMicros } from "../../content/interactions/broader-topics";
import { validateM12Bundle } from "../../content/m12-bundle";
import { validateMicro } from "../../content/schema/micro";
import { evaluateMicro, microFixtureSource } from "../../lib/content/evaluate-micro";
import { microAnswer, microCopy } from "../../lib/presentation/micro-copy";
import { planSession, firstEligibility } from "../../lib/session/planner";
import { BROADER_FOUNDATION_IDS, quickEligibility } from "../../lib/session/quick-options";

// Decision 0011 stage 4: about 20 short tasks so Quick Practice reaches the eight decision 0008 topics.
const b = validateM12Bundle();
const ORIENTING = new Set(["Quick Select", "Sequence", "Keyword Mapping"]);
const BROADER_WORKSPACES = ["weekly_savings_goal", "tshirt_options", "name_badge", "room_areas", "library_loans", "double_entries", "bank_account", "garden_fence"];
const skillsBefore = [...new Set(b.micros.filter((m) => !broaderTopicMicros.includes(m)).map((m) => m.primarySkillId))];

describe("broader-topic short tasks", () => {
  it("are 20 valid, versioned items with display copy and a reachable correct answer", () => {
    expect(broaderTopicMicros).toHaveLength(20);
    for (const item of broaderTopicMicros) {
      const before = JSON.stringify(item);
      expect(validateMicro(item)).toEqual(item);
      expect(microCopy(item)).not.toBeNull();
      expect(microAnswer(item)).not.toBe("");
      const answer = item.answer.kind === "order" ? item.answer.cardIds : item.answer.expected;
      expect(evaluateMicro(item, answer).correct).toBe(true);
      expect(evaluateMicro(item, {}).correct).toBe(false);
      expect(item.timedPulseEligible).toBe(false);
      expect(JSON.stringify(item)).toBe(before);
    }
  });

  it("only expect text answers that are one of the offered choices", () => {
    for (const item of broaderTopicMicros) if (item.answer.kind === "fields") {
      const numeric = new Set(item.answer.numericFieldIds ?? []);
      for (const f of item.fields) {
        const expected = item.answer.expected[f.id];
        if (f.choices.length) expect(f.choices).toContain(expected);
        else expect(numeric.has(f.id) || /^-?\d+(\.\d+)?$/.test(expected)).toBe(true);
      }
    }
  });

  it("give every new topic an orienting task, so its Combined problem can be a practice's workspace", () => {
    for (const w of BROADER_WORKSPACES) {
      const problem = b.problems.find((p) => p.id === w)!;
      expect(problem).toBeDefined();
      expect(broaderTopicMicros.some((m) => m.patternId === problem.patternId && ORIENTING.has(m.form))).toBe(true);
    }
  });

  it("the slicing task changes only its bounded stop", () => {
    const item = broaderTopicMicros.find((m) => m.id === "micro_text_slice_stop")!;
    for (const stop of ["2", "3", "4"]) expect(microFixtureSource(item, { stop })).toContain(`[0:${stop}]`);
    for (const stop of ["0", "9", "3\nprint(1)"]) expect(microFixtureSource(item, { stop })).toBeNull();
  });

  it("Mixed practices reach every new task and Combined problem (as a challenge); the first practice is unchanged", () => {
    const seen = new Set<string>();
    for (let i = 0; i < 300; i++) {
      const r = planSession(`stage4-${i}`, 13, { ...quickEligibility({ length: 13, scope: "mixed" }), orientedSkillIds: skillsBefore });
      expect(r.kind).toBe("plan");
      if (r.kind === "plan") for (const t of [...r.plan.tasks, ...(r.plan.challenge ? [r.plan.challenge] : [])]) seen.add(t.contentId);
    }
    for (const m of broaderTopicMicros) expect(seen).toContain(m.id);
    for (const w of BROADER_WORKSPACES) expect(seen).toContain(w);
    const first = planSession("first-session-v1", 13, firstEligibility);
    expect(first.kind).toBe("plan");
    if (first.kind === "plan") for (const t of first.plan.tasks) expect(broaderTopicMicros.some((m) => m.id === t.contentId)).toBe(false);
  }, 30_000); // 300 planned sessions: allow for slower CI runners than the 5 s default.

  it("Variables and Loops scopes leave out the topics that are not theirs", () => {
    const loopsOnly = new Set(broaderTopicMicros.filter((m) => m.topicId === "loops").map((m) => m.id));
    expect(BROADER_FOUNDATION_IDS).toHaveLength(15 + 6);
    for (const scope of ["variables", "loops"] as const) for (let i = 0; i < 100; i++) {
      const r = planSession(`scope-${scope}-${i}`, 10, { ...quickEligibility({ length: 10, scope }), orientedSkillIds: skillsBefore });
      expect(r.kind).toBe("plan");
      if (r.kind !== "plan") continue;
      for (const t of r.plan.tasks) {
        expect(BROADER_FOUNDATION_IDS).not.toContain(t.contentId);
        if (scope === "variables") expect(loopsOnly.has(t.contentId)).toBe(false);
      }
    }
  });
});
