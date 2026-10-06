import { describe, expect, it } from "vitest";
import { validateM1Bundle } from "../../content/m1-bundle";
import { curriculum } from "../../content/curriculum";
import { validateCurriculum } from "../../content/schema/curriculum";
import { validateMicro } from "../../content/schema/micro";
import { foundationVariableMicros as micros } from "../../content/interactions/foundations-variables";
import { evaluateMicro, microFixtureSource } from "../../lib/content/evaluate-micro";
import { anatomyDraft } from "../../lib/content/anatomy-draft";

describe("frozen M1.1 content foundation", () => {
  it("publishes only the nine canonical skills, two historical specialisations and exact partial pool", () => {
    const b=validateM1Bundle(); expect(b.registry.skills).toHaveLength(9); expect(b.registry.compatibility).toHaveLength(2); expect(b.problems.map((p) => p.id)).toEqual(["add_two_numbers","shopping_subtotal","travel_distance"]); expect(b.micros).toHaveLength(12);
    expect(b.registry.skills.some((s) => s.topicId === "loops")).toBe(false);
    expect(b.registry.compatibility.every((s) => s.evidenceHandling === "retain-original-no-automatic-credit")).toBe(true);
    expect(b.registry.transfers[0]).toMatchObject({sourceProblemId:"shopping_subtotal",targetProblemId:"travel_distance",patternId:"combine_store_display"});
  });
  it("annotation creates only linked authored reasoning after correct phrase roles", () => {const p=validateM1Bundle().problems[1],before=JSON.stringify(p);expect(anatomyDraft(p,{}).ready).toBe(false);const roles=Object.fromEntries(p.mappings.map((m) => [m.id,m.role]));const draft=anatomyDraft(p,roles);expect(draft.ready).toBe(true);expect(draft.nodes.map((n) => n.id)).toEqual(p.logicNodes.map((n) => n.id));expect(JSON.stringify(p)).toBe(before);});
  for(const [label,mutate] of Object.entries({
    "duplicate skill": (r: typeof curriculum) => { r.skills.push(r.skills[0]); },
    "unknown prerequisite": (r: typeof curriculum) => { r.skills[0].prerequisiteIds.push("missing"); },
    "skill cycle": (r: typeof curriculum) => { r.skills[0].prerequisiteIds.push(r.skills[0].id); },
    "unknown pattern": (r: typeof curriculum) => { r.skills[0].patternIds.push("missing"); },
    "wrong alias": (r: typeof curriculum) => { r.compatibility[0].specialisesSkillId="print_result"; },
    "unknown transfer": (r: typeof curriculum) => { r.transfers[0].targetProblemId="missing"; },
    "same problem transfer": (r: typeof curriculum) => { r.transfers[0].targetProblemId="shopping_subtotal"; },
  })) it(`rejects ${label}`, () => { const r=structuredClone(curriculum);mutate(r); expect(() => validateCurriculum(r,validateM1Bundle().problems,micros)).toThrow(); });
  for(const m of micros) {
    it(`${m.id}: exact metadata, deterministic correct/incorrect reasoning`, () => {
      const item=validateMicro(m), frozen=JSON.stringify(item);
      const response = item.answer.kind==="fields" ? item.answer.expected : item.answer.cardIds;
      expect(evaluateMicro(item,response).correct).toBe(true); expect(evaluateMicro(item,response)).toEqual(evaluateMicro(item,response));
      expect(evaluateMicro(item,{}).correct).toBe(false); expect(evaluateMicro(item,{}).message).not.toBe("Incorrect");
      expect(JSON.stringify(item)).toBe(frozen); expect(item.placement).toEqual(["before","after"]); expect(item.dimension).toBeTruthy();
      expect(item.prerequisiteIds.every((id) => curriculum.skills.some((s) => s.id===id))).toBe(true);
    });
  }
  it("accepts either input order but rejects calculation before input", () => { const m=micros.find((m) => m.id==="micro_var_input_process_output")!; expect(evaluateMicro(m,["second","first","store","output"]).correct).toBe(true); expect(evaluateMicro(m,["store","first","second","output"]).correct).toBe(false); });
  it("allows only the bounded manipulation edit and preserves unrelated fixture source", () => { const m=micros.find((m) => m.id==="micro_var_arithmetic_state")!; expect(microFixtureSource(m,{edit:"8"})).toBe("x = 2\ny = 3\ntotal = x + y\nx = 8"); expect(microFixtureSource(m,{edit:"8\nprint(999)"})).toBeNull(); });
  it("numeric prediction assesses the value, rejecting unrelated extra answers", () => { const m=validateMicro(micros.find((m) => m.id==="micro_py_print_value")!);for(const value of ["7","7.0"," 7 "]) expect(evaluateMicro(m,{value}).correct).toBe(true);for(const value of ["score","7 9","7\n9","", "Infinity"]) expect(evaluateMicro(m,{value}).correct).toBe(false); });
  for(const [label,mutation] of Object.entries({ form:{form:"Quiz"}, dimension:{dimension:undefined}, answer:{answer:{kind:"fields",expected:{missing:"7"}}}, prerequisites:{prerequisiteIds:["missing"]}, context:{contextId:"missing"}, topic:{topicId:"missing"} })) it(`rejects invalid micro ${label}`, () => { const bad={...micros[0],...mutation}; expect(() => validateCurriculum(curriculum,validateM1Bundle().problems,[bad])).toThrow(); });
  it("rejects duplicate micros, missing objectives and broken mappings", () => { const b=validateM1Bundle(); expect(() => validateCurriculum(curriculum,b.problems,[...micros,micros[0]])).toThrow(); for(const problem of b.problems.slice(1)) { const p=structuredClone(problem);p.conceptObjectives=[];expect(() => validateCurriculum(curriculum,[b.problems[0],p,...b.problems.slice(1).filter((x) => x.id!==p.id)],micros)).toThrow(); p.conceptObjectives=problem.conceptObjectives;p.mappings[0].stepIds=["missing"];expect(() => validateCurriculum(curriculum,[p],micros)).toThrow(); } });
});
