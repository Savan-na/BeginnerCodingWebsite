import { describe,expect,it } from "vitest";
import { DEFAULT_QUICK,parseQuickOptions,planQuickPractice,quickStartHref,quickUnavailable } from "../../lib/session/quick-options";
import { firstEligibility } from "../../lib/session/planner";
import { SCENE_METHODS,twelveScenes } from "../../content/interactions/twelve-scenes";

let n=0;const seed=()=>`round-${++n}`;
describe("new Quick Practice options (decision 0017)",()=>{
  it("defaults to twelve methods; old length URLs cannot change a new round",()=>{
    expect(DEFAULT_QUICK).toEqual({length:12,scope:"mixed"});
    expect(parseQuickOptions(new URLSearchParams(""))).toEqual(DEFAULT_QUICK);
    expect(parseQuickOptions(new URLSearchParams("length=13"))).toEqual(DEFAULT_QUICK);
    expect(quickStartHref()).toBe("/session?new=1");
    expect(quickStartHref({length:15,scope:"loops"})).toBe("/session?new=1");
  });
  it("starts with the beginner-safe authored sequence",()=>{
    const result=planQuickPractice(DEFAULT_QUICK,firstEligibility,true,seed);
    expect(result.kind).toBe("plan");if(result.kind!=="plan")return;
    expect(result.plan.seed).toBe("first-session-v1");
    expect(result.plan.tasks.map(t=>t.form)).toEqual(SCENE_METHODS);
    expect(result.plan.tasks.map(t=>t.contentId)).toEqual(twelveScenes("first-session-v1").map(s=>s.id));
  });
  it("new rounds have fresh seeds but always twelve unique methods",()=>{
    const seeds=new Set<string>();
    for(let i=0;i<3;i++){
      const result=planQuickPractice(DEFAULT_QUICK,firstEligibility,false,seed);
      expect(result.kind).toBe("plan");if(result.kind!=="plan")continue;
      seeds.add(result.plan.seed);expect(result.plan.tasks).toHaveLength(12);
      expect(new Set(result.plan.tasks.map(t=>t.form)).size).toBe(12);
    }
    expect(seeds.size).toBe(3);
  });
  it("offers exactly three replay levels with distinct authored number complexity",()=>{
    const levels=["basic","intermediate","hard"] as const;
    const firstNumbers=levels.map(difficulty=>{
      const options={...DEFAULT_QUICK,difficulty};
      expect(parseQuickOptions(new URLSearchParams(`difficulty=${difficulty}`)).difficulty).toBe(difficulty);
      expect(quickStartHref(options)).toBe(`/session?new=1&difficulty=${difficulty}`);
      const result=planQuickPractice(options,firstEligibility,false,()=>"fixed");
      if(result.kind!=="plan")throw Error(result.message);
      return Number(twelveScenes(result.plan.seed,3)[0].choices?.[0].label.split(" = ")[1]);
    });
    expect(firstNumbers[0]).toBeLessThan(firstNumbers[1]);
    expect(firstNumbers[1]).toBeLessThan(firstNumbers[2]);
  });
  it("does not offer the former length and topic controls",()=>{
    expect(quickUnavailable(DEFAULT_QUICK,firstEligibility)).toBeNull();
    expect(quickUnavailable({length:10,scope:"variables"},firstEligibility)).toContain("twelve distinct methods");
  });
});
