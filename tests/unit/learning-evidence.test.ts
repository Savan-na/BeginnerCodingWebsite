import {beforeAll,afterAll,describe,it,expect} from "vitest";
import {Parser,Language} from "web-tree-sitter";
import {resolve} from "node:path";
import {validateM12Bundle} from "../../content/m12-bundle";
import {validateCodeArrangeActivities} from "../../content/interactions/code-arrange";
import {snapshotSyntax} from "../../lib/parser/syntax-snapshot";
import {recogniseProblem} from "../../lib/step-engine/recognise";
import {assessmentFor} from "../../content/variables/workspace-profiles";
import {assessProblem} from "../../lib/assessment/assess";
import {classifyAttempt} from "../../lib/evidence/classify-attempt";
import {bridgeWorkspaceFindings} from "../../lib/evidence/workspace-findings";
import {sessionObservations,workspaceObservations,validateObservation,assistanceBand} from "../../lib/evidence/learning-observations";
import {deriveEvidence,appendObservations,boundEvidence,scaffoldFor,scaffoldForWorkspace,transferQualifies} from "../../lib/evidence/learning-state";
import {recommendExperience,evidenceEligibility} from "../../lib/evidence/recommend-experience";
import {sessionSummary} from "../../lib/evidence/session-summary";
import {validateLedger} from "../../lib/persistence/learning-evidence-store";
import {planSession,validateSessionPlan} from "../../lib/session/planner";
import {startSession,submitTask,finishTask,navigateTask,linkChallenge} from "../../lib/session/state";
import {warmUpItems} from "../../content/interactions/warm-up";
import {pastWarmUp} from "./warm-up-fixture";
import type {SessionPlan} from "../../lib/contracts/session";
import {recordHintReveal} from "../../features/hints/evidence";
import {RUNTIME_LIMITS} from "../../features/runtime/limits";
import type {ExecutionResult} from "../../lib/contracts/runtime";
import type {AssessmentSnapshot} from "../../lib/contracts/assessment";
import type {NextStepEvent} from "../../lib/contracts/next-step-flow";
import type {LocalAttemptRecord} from "../../lib/contracts/local-attempt";
import type {LearningEvidence} from "../../lib/contracts/learning-evidence";
import {EVIDENCE_POLICY} from "../../lib/contracts/learning-evidence";

const b=validateM12Bundle(),labs=validateCodeArrangeActivities(),now="2026-10-07T00:00:00.000Z",sid="10000000-0000-4000-8000-000000000001";
let parser:Parser;
beforeAll(async()=>{await Parser.init();parser=new Parser();parser.setLanguage(await Language.load(resolve("node_modules/tree-sitter-python/tree-sitter-python.wasm")));});
afterAll(()=>parser?.delete());
/** Completes every task of a v2 practice (decision 0013): the Warm-up, short tasks and Code Arrange. */
function finishAll(plan:SessionPlan,indentationPass=true,elapsedMs=0) {
  let s=startSession(plan,sid,now);
  for(let i=0;i<s.tasks.length;i++) {
    const t=s.plan.tasks[i];
    if(t.kind==="warmup")s=submitTask(s,{correct:true,response:Object.fromEntries(t.itemIds!.map(id=>[id,warmUpItems.find(w=>w.id===id)!.answer]))},now);
    if(t.kind==="micro"){const m=b.micros.find(m=>m.id===t.contentId)!;s=submitTask(s,{correct:true,response:m.answer.kind==="fields"?m.answer.expected:m.answer.cardIds},now);}
    s=finishTask(s,now,t.kind==="code-arrange"?{orderPass:true,indentationPass,syntaxRecall:"not-assessed-syntax-supplied",elapsedMs}:undefined);
    if(i<s.tasks.length-1)s=navigateTask(s,i+1,now);
  }
  return s;
}
/** A finished practice whose challenge is `problemId`, with the challenge attempt linked. */
function session(problemId="shopping_subtotal") {
  const plan=planSession("fixture",13,{topicIds:b.references.topicIds,orientedSkillIds:b.registry.skills.map(s=>s.id),transferSourceIds:b.registry.transfers.map(t=>t.sourceProblemId),excludedIds:b.problems.filter(p=>p.id!==problemId).map(p=>p.id)});
  if(plan.kind!=="plan")throw Error(plan.message);
  expect(plan.plan.challenge?.contentId).toBe(problemId);
  return linkChallenge(finishAll(plan.plan),"attempt",now);
}
function completed(preferredTaskKey:string,indentationPass=true,elapsedMs=0) {
  const plan=planSession("observations",13,{topicIds:b.references.topicIds,orientedSkillIds:b.registry.skills.map(s=>s.id),transferSourceIds:b.registry.transfers.map(t=>t.sourceProblemId),excludedIds:[],preferredTaskKeys:[preferredTaskKey]});
  if(plan.kind!=="plan")throw Error(plan.message);
  return finishAll(plan.plan,indentationPass,elapsedMs);
}
function fixture(source="a=5\nb=10\nresult=a+b\nprint(result)\n",stdout="15\n",problemId="add_two_numbers",kinds:NextStepEvent["kind"][]=[],error:ExecutionResult["error"]=null) {
  const p=b.problems.find(p=>p.id===problemId)!,profile=assessmentFor(p),snapshot:AssessmentSnapshot={workspaceId:"visit",sourceRevision:1,source,problemId:p.id,contentVersion:p.version,assessmentPolicyVersion:profile.policyVersion};
  const tree=parser.parse(source)!;let recognition;try{recognition=recogniseProblem(snapshotSyntax(source,tree.rootNode),p);}finally{tree.delete();}
  const runtime:ExecutionResult={runId:"run",source,mode:"run",status:error?"failed":"finished",stdout,stderr:"",error,trace:[],traceTruncated:false};
  const assessment=assessProblem(snapshot,p,profile,{snapshot,runId:"run",limits:RUNTIME_LIMITS,state:{status:runtime.status,runId:"run",result:runtime,message:"fixture"}},{snapshot,recognition});
  const events:NextStepEvent[]=kinds.map((kind,i)=>({schemaVersion:1,sequence:i+1,attemptId:"attempt",requestId:kind==="next_step_applied"&&i>1?"second":"first",occurredAt:now,problemId:p.id,contentVersion:1,kind,stepId:p.steps[0].id,codeRevealing:["code_revealed","next_step_applied","next_step_redone"].includes(kind)}));
  const record:LocalAttemptRecord={schemaVersion:1,classificationPolicyVersion:"attempt-assistance-v1",attemptId:"attempt",problemId:p.id,contentVersion:1,source,sourceRevision:1,revision:1,startedAt:now,updatedAt:now,hints:[],nextSteps:events};
  const classification=classifyAttempt({attemptId:"attempt",problemId:p.id,contentVersion:1,snapshot,latestRunId:"run"},{attemptId:"attempt",problemId:p.id,contentVersion:1,assessment},[],events);
  return {p,record,assessment,classification,recognition,runtime};
}
function row(taskId="shopping_subtotal",changes:Partial<LearningEvidence>={}):LearningEvidence {
  const p=b.problems.find(p=>p.id===taskId)!;
  return {schemaVersion:1,policyVersion:EVIDENCE_POLICY,id:`${taskId}:1`,sessionId:sid,taskId,attemptId:`${taskId}:attempt`,contentVersion:1,skillId:"store_calculated_result",dimension:"implementation",patternId:p.patternId,contextId:p.contextId,kind:"workspace",form:"Problem Workspace",facet:"objective",outcome:"pass",assistance:"none",role:"first-attempt",transferSourceId:null,functional:"pass",concept:"pass",completion:"independent",revealingRequestCount:0,misconceptionRuleId:null,runId:"run",sourceRevision:1,occurredAt:now,syntaxRecall:null,...changes};
}
describe("authoritative read-only workspace bridge",()=>{
  it("same source/Run with newer exposure produces a distinct immutable closing snapshot",()=>{const first=fixture(),later=fixture(undefined,undefined,undefined,["code_revealed"]),s=session(first.p.id),before=workspaceObservations(s,first.record,first.assessment,first.classification,now),after=workspaceObservations(s,later.record,later.assessment,later.classification,"2026-10-07T01:00:00.000Z");expect(before[0].id).not.toBe(after[0].id);const rows=appendObservations(before,after);expect(rows.some(r=>r.revealingRequestCount===1&&r.assistance==="code-revealing")).toBe(true);expect(first.classification.status).toBe("independent");expect(later.classification.status).toBe("guided-independent");});
  it.each([
    ["a=5\nb=10\nresult=a+b\nprint(result)","15\n","pass","pass"],
    ["a=5\nb=10\nprint(a+b)","15\n","pass","fail"],
    ["print(15)","15\n","pass","fail"],
    ["a=5\nb=11\nresult=a+b\nprint(result)","16\n","fail","pass"],
    ["print(12)","12\n","fail","fail"],
    ["a,b=5,10\nprint(a+b)","15\n","pass","uncertain"],
  ])("preserves existing independent findings: %s",(source,stdout,functional,concept)=>{
    const f=fixture(source,stdout),before=structuredClone(f);
    const bridge=bridgeWorkspaceFindings(f,f.p,f.recognition,f.runtime);
    expect(bridge.assessment).toEqual(f.assessment);expect(bridge.classification).toEqual(f.classification);expect(bridge.assessment?.functional.status).toBe(functional);expect(bridge.assessment?.concept.status).toBe(concept);
    const rows=workspaceObservations(session(f.p.id),f.record,bridge.assessment,bridge.classification,now,bridge.diagnosis);
    expect(rows.length).toBeGreaterThan(0);expect(rows.every(r=>r.functional===functional&&r.concept===concept)).toBe(true);expect(f).toEqual(before);
  });
  it.each([
    ["code_revealed","repair_cancelled"],
    ["next_step_applied","next_step_undone"],
    ["next_step_applied","next_step_undone","next_step_redone"],
    ["code_revealed","application_rejected"],
  ] as NextStepEvent["kind"][][])("keeps actual exposure across %j",(...kinds)=>{const f=fixture(undefined,undefined,undefined,kinds),bridge=bridgeWorkspaceFindings(f,f.p,f.recognition,f.runtime);expect(bridge.classification).toEqual(f.classification);expect(bridge.classification?.revealingRequestCount).toBe(1);const rows=workspaceObservations(session(f.p.id),f.record,bridge.assessment,bridge.classification,now);expect(rows.every(r=>r.assistance==="code-revealing"&&r.revealingRequestCount===1)).toBe(true);});
  it("does not invent missing historical assessment",()=>{const f=fixture();expect(bridgeWorkspaceFindings({assessment:null,classification:null},f.p,null,null)).toEqual({assessment:null,classification:null,diagnosis:null});expect(workspaceObservations(session(f.p.id),f.record,null,null,now)).toEqual([]);});
  it("does not infer misconception from an unrelated exception",()=>{const f=fixture("a=5\nb=10\nresult=a+b\nprint(result)\nunknown", "15\n",undefined,[],{type:"NameError",message:"name 'unknown' is not defined",traceback:"fixture",line:5});const bridge=bridgeWorkspaceFindings(f,f.p,f.recognition,f.runtime);expect(bridge.diagnosis).toBeNull();expect(bridge.assessment?.functional.status).toBe("fail");});
  it("passes only the existing validated boundary diagnosis",()=>{const f=fixture("pages=[120,85,96]\nfor index in range(len(pages)+1):\n    print(pages[index])\n","120\n85\n96\n","collection_boundary_repair",[],{type:"IndexError",message:"list index out of range",traceback:"fixture",line:3});const bridge=bridgeWorkspaceFindings(f,f.p,f.recognition,f.runtime);expect(bridge.diagnosis?.ruleId).toBe("off_by_one_boundary");expect(workspaceObservations(session(f.p.id),f.record,bridge.assessment,bridge.classification,now,bridge.diagnosis).some(r=>r.misconceptionRuleId==="off_by_one_boundary")).toBe(true);});
  it.each(["run","source","problem"])("rejects stale boundary correlation: %s",change=>{const f=fixture();const runtime={...f.runtime,...(change==="run"?{runId:"later"}:change==="source"?{source:"old"}:{})};const p=change==="problem"?b.problems.find(p=>p.id==="shopping_subtotal")!:f.p;expect(bridgeWorkspaceFindings(f,p,f.recognition,runtime).diagnosis).toBeNull();});
  it.each(["source","attemptId","contentVersion"])("does not capture mismatched identity %s",key=>{const f=fixture(),record={...f.record,[key]:key==="contentVersion"?2:"other"};expect(workspaceObservations(session(f.p.id),record,f.assessment,f.classification,now)).toEqual([]);});
  it.each([0,1,2,3,4])("normalises authored Hint %i without a new exposure policy",index=>{const f=fixture(),hint=recordHintReveal(f.p,f.p.hints[index],"attempt",`hint:${index}`,now),c=classifyAttempt({attemptId:"attempt",problemId:f.p.id,contentVersion:1,snapshot:f.classification.snapshot,latestRunId:"run"},{attemptId:"attempt",problemId:f.p.id,contentVersion:1,assessment:f.assessment},[hint],[]);expect(assistanceBand(c)).toBe(hint.band);expect(c.status).toBe("independent");});
});
describe("authored interaction extraction",()=>{
  it.each(b.micros.filter(m=>m.id!=="micro_py_statement_order").map(m=>[m.id] as const))("only emits compatible declared dimensions for %s",id=>{const s=completed(`micro:${id}`),m=b.micros.find(m=>m.id===id)!,rows=sessionObservations(s).filter(r=>r.taskId===id);expect(rows.length).toBeGreaterThan(0);expect(rows.every(r=>r.dimension===m.dimension&&[m.primarySkillId,...m.secondarySkillIds].includes(r.skillId))).toBe(true);});
  it("retains wrong then correct responses as progress without counting a new task",()=>{const p=planSession("first-session-v1");if(p.kind!=="plan")throw Error("plan");let s=pastWarmUp(startSession(p.plan,sid,now),now);s=submitTask(s,{response:{name:"print"},correct:false},now);s=submitTask(s,{response:{name:"score"},correct:true},now);s=finishTask(s,now);const rows=sessionObservations(s);expect(rows.map(r=>r.outcome)).toEqual(["fail","pass"]);expect(rows[1].role).toBe("retry");expect(deriveEvidence(rows,rows[0].skillId,rows[0].dimension).state).toBe("developing");});
  it("rejects a forged saved correct flag",()=>{const p=planSession("first-session-v1");if(p.kind!=="plan")throw Error("plan");let s=pastWarmUp(startSession(p.plan,sid,now),now);s=submitTask(s,{response:{name:"print"},correct:true},now);s=finishTask(s,now);expect(sessionObservations(s)).toEqual([]);});
  it.each(labs.map(d=>[d.contentId] as const))("keeps supplied syntax separate and excludes incompatible credit: %s",id=>{const d=labs.find(d=>d.contentId===id)!,s=completed(`code-arrange:${id}`,false),before=structuredClone(s),observations=sessionObservations(s).filter(r=>r.taskId===id);expect(observations.length).toBeGreaterThan(0);expect(observations.every(r=>r.dimension==="decomposition"&&r.syntaxRecall==="not-assessed-syntax-supplied")).toBe(true);expect(observations.some(r=>r.dimension==="implementation")).toBe(false);expect(observations.filter(r=>r.facet==="order").every(r=>r.outcome==="pass")).toBe(true);if(d.maxDepth){expect(observations.filter(r=>r.facet==="indentation").every(r=>r.outcome==="fail")).toBe(true);expect(observations.filter(r=>r.facet==="indentation").length).toBeGreaterThan(0);}expect(observations.some(r=>r.skillId==="accumulator_update")).toBe(false);expect(s).toEqual(before);
  });
  it("timer duration changes no extracted observation or recommendation",()=>{const slow=completed("code-arrange:student_marks_total",true,999000),fast=completed("code-arrange:student_marks_total",true,0);expect(sessionObservations(slow)).toEqual(sessionObservations(fast));expect(recommendExperience(sessionObservations(slow),"timer")).toEqual(recommendExperience(sessionObservations(fast),"timer"));});
  it("Lab decomposition cannot fabricate the accumulator skill dimension",()=>{expect(b.registry.skills.find(s=>s.id==="accumulator_update")!.dimensions).not.toContain("decomposition");expect(()=>validateObservation(row("student_marks_total",{kind:"code-arrange",skillId:"accumulator_update",dimension:"decomposition",facet:"order",assistance:"strong-scaffold",syntaxRecall:"not-assessed-syntax-supplied"}))).toThrow();});
});
describe("bounded auditable skill states",()=>{
  it("many disclosure snapshots of one Run stay bounded and do not become distinct tasks",()=>{const rows=Array.from({length:40},(_,i)=>row(undefined,{id:`help:${i}`,assistance:i?"code-revealing":"none",completion:i>1?"supported":i?"guided-independent":"independent",revealingRequestCount:i,occurredAt:new Date(Date.parse(now)+i*1000).toISOString()}));const bounded=boundEvidence(rows);expect(bounded).toHaveLength(2);expect(bounded[1].revealingRequestCount).toBe(39);expect(deriveEvidence(bounded,"store_calculated_result","implementation").taskIds).toHaveLength(1);});
  it("later reveal in the same transfer attempt cannot be ignored by an older no-reveal snapshot",()=>{const initial=appendObservations([row()],[row("travel_distance")]),later={...initial[1],id:"later-help",assistance:"code-revealing" as const,completion:"guided-independent" as const,revealingRequestCount:1,occurredAt:"2026-10-07T01:00:00.000Z"};const rows=appendObservations(initial,[later]);expect(transferQualifies(initial[1],rows)).toBe(false);expect(deriveEvidence(rows,"store_calculated_result","implementation").state).not.toBe("independent");});
  it("No Evidence has no observations",()=>expect(deriveEvidence([],"store_calculated_result","implementation").state).toBe("no-evidence"));
  it.each(["partial","fail"] as const)("a meaningful %s attempt is Exploring",outcome=>expect(deriveEvidence([row(undefined,{outcome,completion:"incomplete",concept:outcome==="partial"?"uncertain":"fail"})],"store_calculated_result","implementation").state).toBe("exploring"));
  it("successful Supported construction is Developing",()=>expect(deriveEvidence([row(undefined,{assistance:"code-revealing",completion:"supported",revealingRequestCount:2})],"store_calculated_result","implementation").state).toBe("developing"));
  it("one Independent attempt alone is not Independent skill evidence",()=>expect(deriveEvidence([row()],"store_calculated_result","implementation").state).toBe("exploring"));
  it("two successful distinct tasks are Reliable",()=>expect(deriveEvidence([row(),row("travel_distance")],"store_calculated_result","implementation").state).toBe("reliable"));
  it("repeated runs/numbers of the same task cannot earn Reliable",()=>{const rows=Array.from({length:20},(_,i)=>row(undefined,{id:`run:${i}`,runId:`run:${i}`}));expect(deriveEvidence(rows,"store_calculated_result","implementation").state).toBe("exploring");});
  it("authored new-context no-reveal transfer qualifies Independent",()=>{const rows=appendObservations([row()], [row("travel_distance")]);expect(rows[1].role).toBe("transfer");expect(transferQualifies(rows[1],rows)).toBe(true);expect(deriveEvidence(rows,"store_calculated_result","implementation").state).toBe("independent");});
  it("prior Supported observation remains unchanged after independent rematch",()=>{const old=row(undefined,{assistance:"code-revealing",completion:"supported",revealingRequestCount:3});const rows=appendObservations([old],[row("travel_distance")]);expect(rows[0]).toEqual(old);expect(rows[1]).toMatchObject({rematch:true,role:"transfer"});expect(deriveEvidence(rows,"store_calculated_result","implementation").state).toBe("independent");});
  it.each([{contextId:"shopping_units"},{assistance:"code-revealing" as const,completion:"supported" as const},{functional:"fail" as const},{concept:"fail" as const},{transferSourceId:"missing"}])("does not weaken transfer %j",changes=>{const old=row(),target={...row("travel_distance"),transferSourceId:old.id,...changes};expect(transferQualifies(target,[old,target])).toBe(false);});
  it("one later failure preserves Reliable and marks review",()=>{const rows=[row(),row("travel_distance"),row(undefined,{id:"fail",runId:"fail",occurredAt:"2026-10-07T01:00:00.000Z",outcome:"fail",concept:"fail",functional:"fail",completion:"incomplete"})],state=deriveEvidence(rows,"store_calculated_result","implementation");expect(state.state).toBe("reliable");expect(state.needsReview).toBe(true);expect(state.temporarySupport).toBe(false);});
  it("repeated recent contrary evidence recommends temporary support",()=>{const rows=[row(),row("travel_distance"),...Array.from({length:2},(_,i)=>row(undefined,{id:`fail:${i}`,runId:`fail:${i}`,occurredAt:`2026-10-07T0${i+1}:00:00.000Z`,outcome:"fail",concept:"fail",functional:"fail",completion:"incomplete"}))];expect(deriveEvidence(rows,"store_calculated_result","implementation")).toMatchObject({state:"reliable",temporarySupport:true});});
  it("bounded witnesses preserve earned Independent after history pruning",()=>{let rows=appendObservations([row()],[row("travel_distance")]);for(let i=0;i<40;i++)rows=appendObservations(rows,[row(undefined,{id:`later:${i}`,runId:`later:${i}`,occurredAt:new Date(Date.parse(now)+(i+1)*60000).toISOString(),outcome:"fail",concept:"fail",functional:"fail",completion:"incomplete"})]);expect(rows.length).toBeLessThanOrEqual(15);expect(deriveEvidence(rows,"store_calculated_result","implementation").state).toBe("independent");expect(deriveEvidence(rows,"store_calculated_result","implementation").recentIds.length).toBeLessThanOrEqual(12);});
  it("audit identifies actual witnesses, distinct tasks, assistance, contexts and rule",()=>{const rows=appendObservations([row()],[row("travel_distance")]),a=deriveEvidence(rows,"store_calculated_result","implementation");expect(a.taskIds).toEqual(["shopping_subtotal","travel_distance"]);expect(a.contextIds).toHaveLength(2);expect(a.transferIds).toEqual([rows[1].id]);expect(a.rule).toContain("transfer");});
  it("determinism, non-mutation and duplicate replay",()=>{const rows=[row()],copy=structuredClone(rows);expect(boundEvidence(rows)).toEqual(boundEvidence(rows));expect(appendObservations(rows,rows)).toEqual(rows);expect(rows).toEqual(copy);});
  it("conflicting stable evidence IDs cannot be overwritten",()=>expect(()=>boundEvidence([row(),row(undefined,{outcome:"fail"})])).toThrow());
});
describe("scaffold, recommendation, summary and versioning",()=>{
  it("offers an authored Transfer after an Independent attempt without calling the skill Independent",()=>{expect(scaffoldFor([row()],"combine_store_display").level).toBe("transfer");expect(deriveEvidence([row()],"store_calculated_result","implementation").state).not.toBe("independent");});
  it("pins transfer presentation only to an authored target after its source succeeds without code reveal",()=>{const independent=[row()];expect(scaffoldForWorkspace([],"shopping_subtotal","combine_store_display")).toBe("guided");expect(scaffoldForWorkspace(independent,"travel_distance","combine_store_display")).toBe("transfer");expect(scaffoldForWorkspace(independent,"shopping_subtotal","combine_store_display")).toBe("independent");expect(scaffoldForWorkspace([row(undefined,{assistance:"code-revealing",completion:"supported",revealingRequestCount:2})],"travel_distance","combine_store_display")).toBe("guided");});
  it("Lab C alone never claims implementation prerequisites",()=>{const rows=sessionObservations(completed("code-arrange:student_marks_total")).filter(r=>r.kind==="code-arrange"&&r.taskId==="student_marks_total");const e=evidenceEligibility(rows);expect(e.orientedSkillIds.includes("construct_loop")).toBe(false);expect(e.transferSourceIds).toEqual([]);});
  it("temporary structure request preserves observations exactly",()=>{const rows=[row()],before=structuredClone(rows);scaffoldFor(rows,"combine_store_display",true);expect(rows).toEqual(before);});
  it("an invalid seed cannot invent an available path",()=>expect(recommendExperience([row()],"")).toBeNull());
  it("does not recommend an assisted rematch when neither support nor a matched relation exists", () => {
    const recommendation = recommendExperience([row()], "no-assisted-rematch");
    expect(recommendation).not.toBeNull();
    expect(recommendation?.reason).not.toBe("assisted-success-new-context-rematch");
  });
  it("validated repeated misconception remains auditable and prevents promotion",()=>{
    const r=row("collection_boundary_repair",{skillId:"detect_boundary_error",dimension:"debugging/transfer",outcome:"fail",functional:"fail",concept:"fail",completion:"incomplete",misconceptionRuleId:"off_by_one_boundary",misconceptionPolicyVersion:"indexed-length-plus-one-v1",misconceptionEvidenceIds:["runtime:run:error"]});
    const later={...r,id:"second",runId:"second",misconceptionEvidenceIds:["runtime:second:error"],occurredAt:"2026-10-07T01:00:00.000Z"};const a=deriveEvidence([r,later],r.skillId,r.dimension);expect(a.state).toBe("exploring");expect(a.temporarySupport).toBe(true);expect(a.rule).toContain("unresolved");expect(a.misconceptionIds).toEqual(["off_by_one_boundary"]);
    expect(recommendExperience([r,later],"boundary-next")?.reason).toBe("validated-boundary-practice");
  });
  it.each(["execution","decomposition"] as const)("a Run cannot manufacture workspace %s evidence",dimension=>expect(()=>validateObservation(row(undefined,{dimension}))).toThrow());
  it("two facets are one observation and a failed block is not hidden by correct order",()=>{const rows=sessionObservations(completed("code-arrange:student_marks_total",false)).filter(r=>r.taskId==="student_marks_total"&&r.kind==="code-arrange");const a=deriveEvidence(rows,"construct_loop","decomposition");expect(a.state).toBe("exploring");expect(a.temporarySupport).toBe(false);expect(a.recentIds).toHaveLength(2);});
  it("scaffold domain is separate and help always remains available",()=>{const rows=appendObservations([row()],[row("travel_distance")]);expect(scaffoldFor(rows,"combine_store_display").helpAvailable).toBe(true);expect(scaffoldFor(rows,"combine_store_display",true)).toMatchObject({level:"guided",helpAvailable:true});expect(deriveEvidence(rows,"store_calculated_result","implementation").state).toBe("independent");});
  it("cold first session remains exact and safe",()=>{const next=recommendExperience([],"ignored")!;expect(next.plan).toEqual((planSession("first-session-v1") as {kind:"plan";plan:typeof next.plan}).plan);expect(evidenceEligibility([]).orientedSkillIds).toEqual([]);});
  it("assisted success recommends a feasible authored new-context rematch",()=>{const s=session(),micro=sessionObservations(s),rows=appendObservations(micro,[row(undefined,{assistance:"code-revealing",completion:"supported",revealingRequestCount:3,occurredAt:"2026-10-07T01:00:00.000Z"})]);const recommendation=recommendExperience(rows,"next-test")!;expect(recommendation.taskId).toBe("travel_distance");expect(validateSessionPlan(recommendation.plan)).toEqual(recommendation.plan);expect(recommendation.plan.tasks.filter(t=>t.kind==="workspace")).toHaveLength(0);expect(recommendation.plan.challenge?.contentId).toBe("travel_distance");expect(recommendExperience(rows,"next-test")).toEqual(recommendation);});
  it("Summary is evidence-backed, separates support, and contains one action",()=>{const s=session(),rows=[row(undefined,{sessionId:s.id,assistance:"code-revealing",completion:"supported",revealingRequestCount:2})],summary=sessionSummary(s,rows);expect(summary.assisted).toBe(true);expect(summary.capabilities[0].audit.state).toBe("developing");expect(summary.next?.kind).toBe("session");expect(JSON.stringify(summary)).not.toContain("percentage");});
  it("missing historical workspace findings are insufficient, not invented",()=>{const summary=sessionSummary(session(),[]);expect(summary.insufficient).toBe(true);expect(summary.capabilities).toEqual([]);});
  it("persisted evidence reconstructs the exact states and recommendations",()=>{const rows=appendObservations([row()],[row("travel_distance")]),ledger=validateLedger(JSON.parse(JSON.stringify({schemaVersion:1,policyVersion:EVIDENCE_POLICY,revision:1,rows})));expect(deriveEvidence(ledger.rows,"store_calculated_result","implementation")).toEqual(deriveEvidence(rows,"store_calculated_result","implementation"));expect(recommendExperience(ledger.rows,"reload")).toEqual(recommendExperience(rows,"reload"));});
  it.each([{schemaVersion:2},{policyVersion:"old"},{rows:[row(undefined,{policyVersion:"old" as typeof EVIDENCE_POLICY})]}])("rejects unsupported stored versions %j",changes=>expect(()=>validateLedger({schemaVersion:1,policyVersion:EVIDENCE_POLICY,revision:1,rows:[],...changes})).toThrow());
});
