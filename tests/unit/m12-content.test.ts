import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { validateM12Bundle } from "../../content/m12-bundle";
import { validateM1Bundle } from "../../content/m1-bundle";
import { m12Curriculum } from "../../content/m12-curriculum";
import { collectionWorkspaces } from "../../content/families/workspaces";
import { loopMicros } from "../../content/interactions/loops";
import { validateCurriculum } from "../../content/schema/curriculum";
import { validateCollectionProfiles } from "../../content/schema/collection-profile";
import { broaderTopicMicros } from "../../content/interactions/broader-topics";
import { validateMicro } from "../../content/schema/micro";
import { boundaryRule } from "../../content/loops/boundary-rule";
import { validateBoundaryRule } from "../../content/schema/boundary-rule";
import { evaluateMicro, microFixtureSource } from "../../lib/content/evaluate-micro";

const inventory = readFileSync("docs/v0.1-content-inventory.md", "utf8");
const ids = (s: string) => [...s.matchAll(/`([^`]+)`/g)].map((m) => m[1]);
describe("M1.2 frozen content and validation", () => {
  it("adds the six M1.2 workspaces, eight micros and the eight decision 0008 topic problems to the unchanged M1.1 view", () => {
    const b = validateM12Bundle(), old = validateM1Bundle();
    expect(b.registry.skills).toHaveLength(25); expect(b.registry.compatibility).toEqual(old.registry.compatibility);
    expect(b.registry.patterns).toHaveLength(14); expect(b.registry.contexts).toHaveLength(16);
    expect(b.problems).toHaveLength(17); expect(b.micros).toHaveLength(40); expect(b.micros.slice(20)).toEqual(broaderTopicMicros); expect(b.registry.transfers).toHaveLength(3);
    expect(b.problems.slice(0,3)).toEqual(old.problems); expect(b.micros.slice(0,12)).toEqual(old.micros);
    expect(b.registry.skills.filter((s) => s.topicId === "loops").map((s) => s.id).sort()).toEqual([
      "recognise_repetition", "identify_loop_start_stop_update", "trace_iterations", "construct_loop",
      "collection_iteration", "accumulator_update", "detect_boundary_error", "transfer_repetition_pattern", "construct_while_loop", "construct_nested_loop",
    ].sort());
  });
  for (const w of collectionWorkspaces) it(`${w.problem.id}: exact frozen metadata, non-empty contract and linked surfaces`, () => {
    const row = inventory.split("\n").find((line) => /^\| (?:L[1-4]|A[12]) \|/.test(line) && line.includes(`\`${w.problem.id}\``))!;
    const fields = row.split("|").slice(1,-1).map((s) => s.trim());
    expect([w.problem.id,w.problem.topicId,w.problem.patternId,w.problem.contextId,w.problem.primarySkillId]).toEqual(fields.slice(1,6).map((s) => ids(s)[0]));
    expect(w.problem.secondarySkillIds).toEqual(ids(fields[6]));
    expect(w.planning.values.length).toBeGreaterThan(0); expect(w.problem.execution.description).toContain("non-empty fixed");
    expect(w.problem.hints.map((h) => h.category)).toEqual(["tools","variables","logic","pseudocode","structure"]);
    expect(w.problem.hints.every((h) => !h.codeRevealing)).toBe(true);
    expect(w.presentation.flow.map((n) => n.logicNodeId)).toEqual(w.problem.logicNodes.map((n) => n.id));
    expect(w.problem.mappings.every((m) => w.problem.prompt.includes(m.exactPhrase))).toBe(true);
    expect(validateCollectionProfiles(w.problem,w.planning,w.assessment).assessment.requiredStepIds).toEqual(w.problem.steps.map((s) => s.id));
  });
  for (const item of loopMicros) it(`${item.id}: frozen metadata/prompt/feedback, deterministic answers and no mutation`, () => {
    const rows = inventory.split("\n").filter((line) => line.startsWith(`| \`${item.id}\` |`)).map((row) => row.split("|").slice(1,-1).map((s) => s.trim()));
    const [metadata, prompt, entry] = rows;
    expect([item.topicId,item.primarySkillId]).toEqual(metadata.slice(1,3).map((s) => ids(s)[0]));
    expect(item.secondarySkillIds).toEqual(ids(metadata[3])); expect(item.form).toBe(metadata[4]); expect(item.dimension).toBe(metadata[5]);
    expect(item.prompt).toBe(prompt[1]); expect(item.expectedAction).toBe(prompt[2]); expect(item.feedback.correct).toBe(prompt[4]);
    expect(item.prerequisiteIds).toEqual(ids(entry[1])); expect(item.patternId).toBe(ids(entry[2])[0]); expect(item.contextId).toBe(ids(entry[3])[0]);
    expect(item.timedPulseEligible).toBe(entry[4].startsWith("Yes")); expect(item.placement).toEqual(["before","after"]); expect(item.pulseRequiresPriorUntimedPractice).toBe(true);
    const before = JSON.stringify(item), answer = item.answer.kind === "fields" ? item.answer.expected : item.answer.cardIds;
    expect(evaluateMicro(validateMicro(item),answer)).toEqual(evaluateMicro(item,answer)); expect(evaluateMicro(item,answer).correct).toBe(true);
    expect(evaluateMicro(item,{}).correct).toBe(false); expect(evaluateMicro(item,{}).message).toBe(item.feedback.incorrect); expect(JSON.stringify(item)).toBe(before);
  });
  it("sequence accepts either setup order but not an update before repetition", () => {
    const item = loopMicros.find((m) => m.form === "Sequence")!;
    expect(evaluateMicro(item,["initial","collection","loop","update","output"]).correct).toBe(true);
    expect(evaluateMicro(item,["collection","initial","update","loop","output"]).correct).toBe(false);
  });
  it("manipulation changes only the bounded stop and never permits injected source", () => {
    const item = loopMicros.at(-1)!;
    for (const stop of ["2","3","4"]) expect(microFixtureSource(item,{stop})).toBe(`pages = [40, 60, 50]\nfor index in range(${stop}):\n    print(pages[index])`);
    for (const stop of ["0","5","3\nprint(999)"]) expect(microFixtureSource(item,{stop})).toBeNull();
  });
  for (const [label, change] of Object.entries({
    "skill": {primarySkillId:"missing"}, "pattern": {patternId:"missing"}, "context": {contextId:"missing"},
    "excluded conditions": {topicId:"conditions"}, "excluded functions": {topicId:"functions"},
    "objective": {conceptObjectives:[]}, "fixtures": {functionalTests:[]}, "boundary reference": {misconceptionRuleIds:["missing"]},
  })) it(`rejects workspace ${label}`, () => {
    const b = validateM12Bundle(), problems = structuredClone(b.problems); Object.assign(problems[3],change);
    expect(() => validateCurriculum(m12Curriculum,problems,b.micros)).toThrow();
  });
  it("rejects duplicate workspaces/micros, bad graph edges/cycles and broken mapping references", () => {
    const b = validateM12Bundle();
    expect(() => validateCurriculum(m12Curriculum,[...b.problems,b.problems[3]],b.micros)).toThrow();
    expect(() => validateCurriculum(m12Curriculum,b.problems,[...b.micros,loopMicros[0]])).toThrow();
    for (const change of ["edge","cycle","mapping"]) {
      const p = structuredClone(b.problems);
      if (change === "mapping") p[3].mappings[0].stepIds = ["missing"];
      else p[3].steps[0].prerequisiteIds = [change === "edge" ? "missing" : p[3].steps[0].id];
      expect(() => validateCurriculum(m12Curriculum,p,b.micros)).toThrow();
    }
  });
  it("declares genuinely different transfer contexts and rejects same-context relationships", () => {
    const b = validateM12Bundle();
    for (const t of b.registry.transfers.slice(1)) {
      const a = b.problems.find((p) => p.id === t.sourceProblemId)!, c = b.problems.find((p) => p.id === t.targetProblemId)!;
      expect(a.patternId).toBe(c.patternId); expect(a.contextId).not.toBe(c.contextId); expect(a.prompt).not.toBe(c.prompt);
      const p = structuredClone(b.problems); p.find((p) => p.id === c.id)!.contextId = a.contextId;
      expect(() => validateCurriculum(m12Curriculum,p,b.micros)).toThrow();
    }
  });
  for (const change of [{dimension:undefined},{form:"Quiz"},{answer:{kind:"fields",expected:{missing:"3"}}},{prerequisiteIds:["missing"]},{fixture:{source:"print(1)",requiredForCheck:true,editableValue:{fieldId:"stop",token:"MISSING",allowed:["3"]}}}]) it(`rejects malformed Loop micro ${JSON.stringify(change)}`, () => {
    const b = validateM12Bundle(); expect(() => validateCurriculum(m12Curriculum,b.problems,[{...loopMicros.at(-1),...change}])).toThrow();
  });
  it("rejects profile drift and missing boundary references instead of quietly accepting a different objective", () => {
    for (const w of collectionWorkspaces) {
      expect(() => validateCollectionProfiles({...w.problem,steps:w.problem.steps.slice(1)},w.planning,w.assessment)).toThrow();
      expect(() => validateCollectionProfiles(w.problem,{...w.planning,values:[]},w.assessment)).toThrow();
      expect(() => validateCollectionProfiles(w.problem,w.planning,{...w.assessment,requiredStepIds:[]})).toThrow();
    }
    const b = validateM12Bundle(); expect(validateBoundaryRule(boundaryRule,b.problems,b.references.skillIds).id).toBe("off_by_one_boundary");
    for (const change of [{evidencePredicate:"IndexError"},{relatedSkillId:"missing"},{remediationProblemIds:["missing"]},{problemId:"temperature_iteration"}]) {
      expect(() => validateBoundaryRule({...boundaryRule,...change},b.problems,b.references.skillIds)).toThrow();
    }
    expect(() => validateBoundaryRule(boundaryRule,b.problems.filter((p) => p.id !== boundaryRule.problemId),b.references.skillIds)).toThrow();
  });
});
