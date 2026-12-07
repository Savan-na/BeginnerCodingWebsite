import { describe,it,expect } from "vitest";
import { SCENE_METHODS,twelveScenes,validateTwelveScenes,scenePack,nextScenePack,type SceneDefinition } from "../../content/interactions/twelve-scenes";
import { planQuickPractice,DEFAULT_QUICK } from "../../lib/session/quick-options";
import { firstEligibility } from "../../lib/session/planner";
import { verifiedSceneTrace } from "../../lib/content/scene-trace";
import { draftTask } from "../../lib/session/state";
import type { ExecutionResult } from "../../lib/contracts/runtime";
import { evaluateScene } from "../../lib/content/evaluate-scene";
import { planTwelve,validateSessionPlan } from "../../lib/session/planner";
import { startSession,beginRound,answerAndAdvance,skipAndAdvance,expireAndAdvance,sceneSeconds,submitTask,validateSession } from "../../lib/session/state";
import { sessionObservations } from "../../lib/evidence/learning-observations";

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
    expect(result.plan.tasks.every(task=>task.contentVersion===4)).toBe(true);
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
  // P10 exception (decisions 0017 and 0018): a timed round records a timeout and moves on; time never creates evidence.
  it("a timed round expires a question only after its own deadline, records a timeout and moves on",()=>{
    const result=planTwelve("round-timed");if(result.kind!=="plan")throw Error("No plan");
    const id="50000000-0000-4000-8000-000000000003",later=(ms:number)=>new Date(Date.parse(at)+ms).toISOString();
    expect([0,1,9,10,11].map(sceneSeconds)).toEqual([30,60,120,120,60]);
    let record=beginRound(startSession(result.plan,id,at),"timed",at);
    expect(expireAndAdvance(record,0,later(29_999))).toBe(record);
    expect(expireAndAdvance(record,1,later(31_000))).toBe(record);
    record=expireAndAdvance(record,0,later(30_000));
    expect(record.tasks[0]).toMatchObject({status:"finished",correct:false,outcome:"timeout"});
    expect(record.index).toBe(1);
    expect(validateSession(record)).toEqual(record);
    expect(sessionObservations(record)).toEqual([]);
  });
  it("an answer accepted before the deadline is not displaced, and an untimed round never expires",()=>{
    const result=planTwelve("round-timed-2");if(result.kind!=="plan")throw Error("No plan");
    const later=(ms:number)=>new Date(Date.parse(at)+ms).toISOString(),scene=twelveScenes(result.plan.seed)[0];
    let timed=beginRound(startSession(result.plan,"50000000-0000-4000-8000-000000000004",at),"timed",at);
    timed=answerAndAdvance(timed,{response:{answer:scene.answer!},correct:true},later(10_000));
    expect(timed.tasks[0]).toMatchObject({status:"finished",correct:true});
    expect(expireAndAdvance(timed,0,later(60_000))).toBe(timed);
    const untimed=beginRound(startSession(result.plan,"50000000-0000-4000-8000-000000000005",at),"untimed",at);
    expect(expireAndAdvance(untimed,0,later(3_600_000))).toBe(untimed);
  });
});

describe("Quick Practice revision 4: four authored contexts per method (decision 0021)",()=>{
  const seeds=[0,1,2,3].map(pack=>pack===0?"first-session-v1":`basic:r${pack}:unit`);
  const canonical=(scene:SceneDefinition)=>scene.orderedIds?[...scene.orderedIds]:scene.steps?Object.fromEntries(scene.steps.map(step=>[step.id,step.answer])):scene.pieces&&scene.groups?Object.fromEntries(scene.pieces.map(piece=>[piece.id,piece.role??scene.groups![piece.depth??0]])):{answer:scene.answer!};
  it("offers 48 distinct valid questions: four packs of the twelve methods",()=>{
    const packs=seeds.map(seed=>twelveScenes(seed,4));
    expect(seeds.map(scenePack)).toEqual([0,1,2,3]);
    const fingerprints=new Set<string>();
    for(const scenes of packs){
      validateTwelveScenes(scenes);
      for(const scene of scenes){
        expect(evaluateScene(scene,canonical(scene))).toBe(true);
        expect(scene.hint).toBeTruthy();expect(scene.reviewExplanation).toHaveLength(2);
        fingerprints.add(`${scene.method}|${scene.question}|${scene.source??""}|${scene.pieces?.map(p=>p.label).join("/")??""}`);
      }
    }
    expect(fingerprints.size).toBe(48);
    for(const difficulty of ["intermediate","hard"])for(const pack of [1,2,3])validateTwelveScenes(twelveScenes(`${difficulty}:r${pack}:unit`,4));
  });
  it("keeps pack 0 and every stored revision 3 round exactly as before",()=>{
    expect(twelveScenes("first-session-v1",4)).toEqual(twelveScenes("first-session-v1",3));
    // Revision 3 ignores the pack named in a seed: only the authored numbers vary, never the context.
    const shape=(seed:string)=>twelveScenes(seed,3).map(scene=>`${scene.title}|${scene.source??""}|${scene.question}`.replace(/[0-9]+/g,"#"));
    for(const seed of ["basic:r2:unit","hard:r3:0f4c","next:r1:abc"])expect(shape(seed)).toEqual(shape("first-session-v1"));
    expect(twelveScenes("basic:r2:unit",3)[0].question).toContain("in score?");
    const stored=planTwelve("first-session-v1");if(stored.kind!=="plan")throw Error("No plan");
    const v3={...stored.plan,seed:"basic:r2:old",tasks:stored.plan.tasks.map(task=>({...task,contentVersion:3 as const}))};
    expect(validateSessionPlan(v3)).toEqual(v3);
  });
  it("rotates to the next pack each time Quick Practice is reopened on the device",()=>{
    let previous:string|null=null;const packs:number[]=[];
    for(let i=0;i<6;i++){
      const result=planQuickPractice(DEFAULT_QUICK,firstEligibility,previous===null,()=>`id${i}`,previous);
      if(result.kind!=="plan")throw Error(result.message);
      packs.push(scenePack(result.plan.seed));previous=result.plan.seed;
      expect(result.plan.tasks.every(task=>task.contentVersion===4)).toBe(true);
    }
    expect(packs).toEqual([0,1,2,3,0,1]);
    expect(nextScenePack("basic:legacy-uuid")).toBe((scenePack("basic:legacy-uuid")+1)%4);
    expect(scenePack(`hard:r3:${"x".repeat(36)}`)).toBe(3);
  });
  it("checks every tracing scene against its own recorded real-Python route",()=>{
    for(const seed of seeds)for(const scene of twelveScenes(seed,4).filter(s=>s.method==="flow-tree"||s.method==="value-tree")){
      const lines=scene.trace!.lines.split(",").map(Number),values=scene.trace!.values?.split(",");
      const trace:ExecutionResult["trace"]=[];
      lines.forEach((line,i)=>{trace.push({event:"line",line,locals:values&&i>0?{[scene.trace!.name!]:{display:values[i-1]} as never}:{}});});
      trace.push({event:"return",line:lines.at(-1)!,locals:values?{[scene.trace!.name!]:{display:values.at(-1)!} as never}:{}});
      const result:ExecutionResult={runId:"r",source:scene.source!,mode:"trace",status:"finished",stdout:scene.trace!.stdout,stderr:"",error:null,trace,traceTruncated:false};
      expect(verifiedSceneTrace(scene,result)).toBe(true);
      expect(verifiedSceneTrace(scene,{...result,stdout:"999\n"})).toBe(false);
      expect(verifiedSceneTrace(scene,{...result,trace:trace.slice(1)})).toBe(false);
    }
  });
  it("saves the changed loop bound as a draft that reloads (question 6)",()=>{
    for(const seed of seeds){
      const result=planTwelve(seed);if(result.kind!=="plan")throw Error("No plan");
      const scenes=twelveScenes(seed,4);
      let record=beginRound(startSession(result.plan,"50000000-0000-4000-8000-000000000006",at),"untimed",at);
      for(let i=0;i<5;i++)record=answerAndAdvance(record,{response:canonical(scenes[i]),correct:true},at);
      expect(record.index).toBe(5);
      const bound=String(scenes[5].rangeChange!.to);
      expect(()=>validateSession(draftTask(record,{fields:{bound}}))).not.toThrow();
      expect(()=>validateSession(draftTask(record,{fields:{bound:"99"}}))).toThrow();
    }
  });
});
