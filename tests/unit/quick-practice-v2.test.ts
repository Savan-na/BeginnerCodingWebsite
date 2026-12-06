import { describe, expect, it } from "vitest";
import { validateM12Bundle } from "../../content/m12-bundle";
import { validateWarmUp, warmUpItems, WARM_UP_SIZE } from "../../content/interactions/warm-up";
import { checksItself, fieldShapes, looseMatches } from "../../lib/presentation/quick-task-shape";
import { planSession, warmUpFor } from "../../lib/session/planner";
import { quickEligibility } from "../../lib/session/quick-options";

// Decision 0013: Warm-up content and the presentation shape of each short task.
const b = validateM12Bundle();

describe("Warm-up content", () => {
  it("every item has three distinct choices including its answer", () => {
    expect(warmUpItems.length).toBeGreaterThanOrEqual(WARM_UP_SIZE * 3);
    for (const w of warmUpItems) { expect(new Set(w.choices).size).toBe(3); expect(w.choices).toContain(w.answer); }
  });
  it("refuses duplicate ids and an answer that is not a choice", () => {
    const one = warmUpItems[0];
    expect(() => validateWarmUp([one, one])).toThrow();
    expect(() => validateWarmUp([{ ...one, answer: "not a choice" }])).toThrow();
    expect(() => validateWarmUp([{ ...one, id: "bad id" }])).toThrow();
  });
  it("every required skill exists in the registry", () => {
    const skills = new Set(b.registry.skills.map((s) => s.id));
    for (const w of warmUpItems) for (const s of w.requires) expect(skills).toContain(s);
  });
  it("a first practice uses beginner-safe items only, and enough exist for every topic", () => {
    const first = planSession("first-session-v1");
    if (first.kind !== "plan") throw Error(first.message);
    for (const id of first.plan.tasks[0].itemIds!) expect(warmUpItems.find((w) => w.id === id)!.requires).toEqual([]);
    for (const topic of ["python_foundations", "variables_arithmetic"] as const)
      expect(warmUpItems.filter((w) => w.topicId === topic && !w.requires.length).length).toBeGreaterThanOrEqual(WARM_UP_SIZE);
  });
  it("the seed varies the questions deterministically, within the practice's topics", () => {
    const e = { ...quickEligibility({ length: 13, scope: "mixed" }), orientedSkillIds: b.registry.skills.map((s) => s.id) };
    const sets = new Set<string>();
    for (let i = 0; i < 20; i++) {
      const ids = warmUpFor(`seed-${i}`, e);
      expect(ids).toHaveLength(WARM_UP_SIZE);
      expect(warmUpFor(`seed-${i}`, e)).toEqual(ids);
      for (const id of ids) expect(e.topicIds).toContain(warmUpItems.find((w) => w.id === id)!.topicId);
      sets.add(ids.join());
    }
    expect(sets.size).toBeGreaterThan(5);
  });
});

describe("short task shapes", () => {
  it("looseMatches ignores spaces and finds every occurrence", () => {
    expect(looseMatches("total = a+b\nprint( total )", "print(total)")).toEqual([[12, 26]]);
    expect(looseMatches("x = x + 1", "x")).toHaveLength(2);
    expect(looseMatches("abc", " ")).toEqual([]);
  });
  it("every authored short task gets a shape for every field, and the answers stay checkable", () => {
    for (const m of b.micros) {
      const shapes = fieldShapes(m);
      for (const f of m.fields) {
        const s = shapes[f.id];
        expect(s, `${m.id}.${f.id}`).toBeDefined();
        if (s.kind === "group") expect(s.groups).toEqual(expect.arrayContaining(f.choices));
        if (s.kind === "fragment") for (const c of f.choices) expect(s.spans[c]).toBeDefined();
        if (m.answer.kind === "fields" && s.kind !== "text" && f.choices.length) expect(f.choices).toContain(m.answer.expected[f.id]);
      }
      expect(checksItself(m, shapes)).toBe(m.answer.kind !== "order" && m.fields.every((f) => shapes[f.id].kind !== "text"));
    }
  });
  it("covers the varied interactions: groups, clicks in code, editing in code, typing and taps", () => {
    const kinds = new Set(b.micros.flatMap((m) => Object.values(fieldShapes(m)).map((s) => s.kind)));
    for (const k of ["group", "line", "edit", "text", "tap"]) expect(kinds).toContain(k);
  });
});
