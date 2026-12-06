import { describe,it,expect } from "vitest";
import { SCENE_METHODS,twelveScenes,validateTwelveScenes } from "../../content/interactions/twelve-scenes";
import { evaluateScene } from "../../lib/content/evaluate-scene";
import { planTwelve,validateSessionPlan } from "../../lib/session/planner";
import { startSession,beginRound,answerAndAdvance,skipAndAdvance,submitTask,validateSession } from "../../lib/session/state";

const at="2026-12-06T00:00:00.000Z";
describe("twelve-scene Quick Practice",()=>{
  it("plans exactly twelve unique authored methods and preserves the legacy planner",()=>{
    for(const seed of ["first-session-v1","round-2","round-3"]){
      const result=planTwelve(seed);expect(result.kind).toBe("plan");if(result.kind!=="plan")continue;
      expect(result.plan.tasks.map(t=>t.form)).toEqual(SCENE_METHODS);
      expect(result.plan.tasks).toHaveLength(12);
      expect(validateSessionPlan(result.plan)).toEqual(result.plan);
      expect(result.plan.challenge?.kind).toBe("workspace");
    }
  });
  it("validates all answers and rejects a claimed correct but wrong response",()=>{
    const scenes=twelveScenes("first-session-v1");validateTwelveScenes(scenes);
    for(const scene of scenes){
      const answer=scene.orderedIds?[...scene.orderedIds]:scene.steps?Object.fromEntries(scene.steps.map(step=>[step.id,step.answer])):scene.pieces&&scene.groups?Object.fromEntries(scene.pieces.map(piece=>[piece.id,piece.role??scene.groups![piece.depth??0]])):{answer:scene.answer!};
      expect(evaluateScene(scene,answer)).toBe(true);
      expect(evaluateScene(scene,{answer:"wrong"})).toBe(false);
    }
    const result=planTwelve("first-session-v1");if(result.kind!=="plan")throw Error("No plan");
    let record=beginRound(startSession(result.plan,"50000000-0000-4000-8000-000000000001",at),"untimed",at);
    record=submitTask(record,{response:{answer:"print"},correct:true},at);
    expect(()=>validateSession(record)).toThrow();
  });
  it("accepts either independent assignment order while preserving dependencies and pinned old answers",()=>{
    const updated=twelveScenes("first-session-v1")[1];
    expect(evaluateScene(updated,["a","b","c","d"])).toBe(true);
    expect(evaluateScene(updated,["b","a","c","d"])).toBe(true);
    expect(evaluateScene(updated,["a","c","b","d"])).toBe(false);
    expect(evaluateScene(updated,["a","b","d","c"])).toBe(false);
    expect(evaluateScene(updated,["a","a","c","d"])).toBe(false);
    expect(evaluateScene(twelveScenes("first-session-v1",1)[1],["b","a","c","d"])).toBe(false);
    const result=planTwelve("first-session-v1");if(result.kind!=="plan")throw Error("No plan");
    expect(result.plan.tasks.every(task=>task.contentVersion===3)).toBe(true);
    const oldPlan={...result.plan,policyVersion:"session-orchestration-v3" as const,tasks:result.plan.tasks.map(task=>({...task,contentVersion:1 as const}))};
    expect(validateSessionPlan(oldPlan)).toEqual(oldPlan);
    const oldSession=startSession(oldPlan,"50000000-0000-4000-8000-000000000003",at);
    expect(validateSession(submitTask(oldSession,{response:{answer:"store"},correct:true},at)).plan.tasks[0].contentVersion).toBe(1);
  });
  it("uses unambiguous given, calculation and output phrases in Task 3",()=>{
    const scene=twelveScenes("first-session-v1")[2];
    expect(scene.pieces).toEqual([
      {id:"given",label:"starts with 8 points and earns 2 more",role:"Given"},
      {id:"work",label:"store the new total",role:"Work out"},
      {id:"show",label:"show it",role:"Show"},
    ]);
    expect(evaluateScene(scene,{given:"Given",work:"Work out",show:"Show"})).toBe(true);
  });
  it("finishes a complete twelve-scene round without claiming workspace completion",()=>{
    const result=planTwelve("first-session-v1");if(result.kind!=="plan")throw Error("No plan");
    let record=beginRound(startSession(result.plan,"50000000-0000-4000-8000-000000000002",at),"untimed",at);
    for(const scene of twelveScenes(result.plan.seed)){
      const answer=scene.orderedIds?[...scene.orderedIds]:scene.steps?Object.fromEntries(scene.steps.map(step=>[step.id,step.answer])):scene.pieces&&scene.groups?Object.fromEntries(scene.pieces.map(piece=>[piece.id,piece.role??scene.groups![piece.depth??0]])):{answer:scene.answer!};
      record=answerAndAdvance(record,{response:answer,correct:true},at);
    }
    expect(validateSession(record).completedAt).toBe(at);
    expect(record.challenge).toBeUndefined();
  });
  it("offers a skip only after five wrong answers and never treats it as success",()=>{
    const result=planTwelve("first-session-v1");if(result.kind!=="plan")throw Error("No plan");
    let record=beginRound(startSession(result.plan,"50000000-0000-4000-8000-000000000004",at),"untimed",at);
    expect(skipAndAdvance(record,0,at)).toBe(record);
    expect(()=>validateSession({...record,tasks:record.tasks.map((task,index)=>index===0?{...task,status:"finished" as const,correct:false,outcome:"skipped" as const}:task)})).toThrow("five recorded attempts");
    for(let i=0;i<5;i++)record=answerAndAdvance(record,{response:{answer:"print"},correct:false},at);
    record=skipAndAdvance(record,0,at);
    expect(record.index).toBe(1);
    expect(record.tasks[0]).toMatchObject({outcome:"skipped",correct:false,status:"finished"});
    expect(validateSession(record)).toEqual(record);
  });
});
