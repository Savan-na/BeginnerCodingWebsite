import { validateM12Bundle } from "../../content/m12-bundle";
import { sessionSchema,SESSION_POLICY_V4,type SessionRecord,type TaskState,type SessionEvent,type SessionPlan } from "../contracts/session";
import { validateSessionPlan } from "./planner";
import { warmUpItems } from "../../content/interactions/warm-up";
import { twelveScenes,type SceneRevision } from "../../content/interactions/twelve-scenes";
import { evaluateScene } from "../content/evaluate-scene";
export function validateSession(input:unknown):SessionRecord {
  const r=sessionSchema.parse(input);validateSessionPlan(r.plan);
  const newRound=r.plan.policyVersion===SESSION_POLICY_V4;
  if(newRound&&!r.roundMode&&r.tasks.some(t=>t.status!=="pending")||!newRound&&r.roundMode)throw Error("Invalid round mode");
  if(r.tasks.length!==r.plan.tasks.length||r.index>=r.tasks.length||r.events.some(e=>e.taskIndex!==null&&e.taskIndex>=r.tasks.length)||r.completedAt!==null&&r.tasks.some(t=>t.status!=="finished"))throw Error("Inconsistent session state");
  if(r.tasks.slice(0,r.index).some(t=>t.status!=="finished"))throw Error("Unfinished predecessor");
  const b=validateM12Bundle();
  if(r.challenge&&(!r.plan.challenge||!r.completedAt))throw Error("A challenge opens only after its practice is complete");
  r.tasks.forEach((t,i)=>{
    const kind=r.plan.tasks[i].kind;
    if(kind==="scene"){
      const revision=r.plan.tasks[i].contentVersion;
      const scene=twelveScenes(r.plan.seed,revision as SceneRevision)[i],ids=new Set(["answer",...(scene.steps?.map(step=>step.id)??[]),...(scene.pieces?.map(piece=>piece.id)??[])]);
      // Value change also keeps the learner's changed bound as a draft field (the authored new bound only).
      const validFields=(value:Record<string,string>)=>Object.entries(value).every(([key,val])=>(ids.has(key)||key==="bound"&&scene.method==="value-change"&&val===String(scene.rangeChange?.to))&&val.length<=300);
      const validOrder=(value:string[])=>!!scene.pieces&&value.length<=scene.pieces.length&&new Set(value).size===value.length&&value.every(id=>scene.pieces!.some(piece=>piece.id===id));
      if(t.attemptId||t.lab||t.fields&&!validFields(t.fields)||t.order&&!validOrder(t.order)||t.response&&(Array.isArray(t.response)?!validOrder(t.response):!validFields(t.response)))throw Error("Invalid twelve-scene response");
      if(newRound){
        if(t.status!=="pending"&&!t.openedAt||t.status==="pending"&&t.openedAt||t.status==="finished"&&(["timeout","skipped"].includes(t.outcome??"")?t.correct!==false:t.outcome!=="solved"||t.correct!==true||!t.response||!evaluateScene(scene,t.response)))throw Error("Invalid round outcome");
        if(t.outcome==="skipped"&&r.events.filter(e=>e.type==="interaction_answered"&&e.taskIndex===i&&e.correct===false).length<5)throw Error("A skipped scene needs five recorded attempts");
        if(t.status==="submitted"&&(!t.response||t.correct===undefined||evaluateScene(scene,t.response)!==t.correct))throw Error("Invalid scene submission");
      }else if((t.status==="submitted"||t.status==="finished")&&(!t.response||t.correct===undefined||evaluateScene(scene,t.response)!==t.correct||t.status==="finished"&&!t.correct))throw Error("A submitted scene needs a truthful authored response");
      return;
    }
    if(kind==="warmup") {
      // Warm-up answers: one chosen answer per question, each one of that question's choices.
      const items=r.plan.tasks[i].itemIds!.map(id=>warmUpItems.find(w=>w.id===id)!);
      const valid=(value:unknown)=>!!value&&!Array.isArray(value)&&Object.entries(value as Record<string,string>).every(([id,v])=>items.some(w=>w.id===id&&w.choices.includes(v)));
      if(t.order||t.attemptId||t.lab||t.fields&&!valid(t.fields)||t.response&&(!valid(t.response)||Object.keys(t.response).length!==items.length))throw Error("Unknown Warm-up answers");
      if((t.status==="submitted"||t.status==="finished")&&(!t.response||t.correct===undefined))throw Error("Missing submission");
      return;
    }
    if(kind!=="micro"&&(t.fields||t.order||t.response||t.correct!==undefined)||kind!=="workspace"&&t.attemptId||kind!=="code-arrange"&&t.lab)throw Error("Response kind mismatch");
    if(kind==="workspace"&&t.status==="finished"&&!t.attemptId||kind==="code-arrange"&&t.status==="finished"&&!t.lab)throw Error("Missing finish evidence");
    if(kind!=="micro")return;
    const m=b.micros.find(m=>m.id===r.plan.tasks[i].contentId)!,ids=m.fields.map(f=>f.id);
    const fields=(value:Record<string,string>)=>Object.keys(value).every(id=>ids.includes(id));
    const order=(value:string[])=>value.length===ids.length&&new Set(value).size===ids.length&&value.every(id=>ids.includes(id));
    if(t.fields&&!fields(t.fields)||t.order&&!order(t.order)||t.response&&(Array.isArray(t.response)?m.answer.kind!=="order"||!order(t.response):m.answer.kind!=="fields"||!fields(t.response)))throw Error("Unknown response fields or cards");
    if((t.status==="submitted"||t.status==="finished")&&(!t.response||t.correct===undefined))throw Error("Missing submission");
  });return r;
}
function event(r:SessionRecord,type:SessionEvent["type"],now:string,taskIndex:number|null,payload:Pick<SessionEvent,"response"|"correct"|"attemptId">={}):SessionRecord {
  if(r.events.length>=256)return {...r,eventsCapped:true};
  return {...r,events:[...r.events,{id:`${r.id}:${r.events.length}`,type,occurredAt:now,taskIndex,...payload}]};
}
export function startSession(plan:SessionPlan,id:string,now:string):SessionRecord {
  validateSessionPlan(plan);const record=event({schemaVersion:1,id,revision:1,plan,index:0,tasks:plan.tasks.map(()=>({status:"pending"})),startedAt:now,completedAt:null,events:[],eventsCapped:false},"session_started",now,null);
  return plan.policyVersion===SESSION_POLICY_V4?record:enterTask(record,now);
}
export function beginRound(r:SessionRecord,mode:"timed"|"untimed",now:string):SessionRecord {if(r.plan.policyVersion!==SESSION_POLICY_V4||r.roundMode||r.completedAt)return r;return enterTask({...r,roundMode:mode},now);}
export function sceneSeconds(index:number):number {return index===0?30:index===9||index===10?120:60;}
export function enterTask(r:SessionRecord,now:string):SessionRecord {if(r.completedAt||r.tasks[r.index].status!=="pending"||r.plan.policyVersion===SESSION_POLICY_V4&&!r.roundMode)return r;const tasks=r.tasks.map((t,i)=>i===r.index?{...t,status:"started" as const,...(r.plan.policyVersion===SESSION_POLICY_V4?{openedAt:now}:{})}:t);return event({...r,tasks},"interaction_started",now,r.index);}
export function draftTask(r:SessionRecord,draft:Pick<TaskState,"fields"|"order">):SessionRecord {if(r.completedAt||r.tasks[r.index].status==="finished")return r;const tasks=r.tasks.map((t,i)=>i===r.index?{...t,...draft,status:"started" as const,response:undefined,correct:undefined}:t);return {...r,tasks};}
export function submitTask(r:SessionRecord,data:Pick<TaskState,"response"|"correct">,now:string):SessionRecord {if(r.completedAt||!["micro","warmup","scene"].includes(r.plan.tasks[r.index].kind)||r.tasks[r.index].status==="finished")return r;const tasks=r.tasks.map((t,i)=>i===r.index?{...t,...data,status:"submitted" as const}:t);return event({...r,tasks},"interaction_answered",now,r.index,data);}
export function linkWorkspace(r:SessionRecord,attemptId:string,now:string):SessionRecord {if(r.tasks[r.index].status==="finished"||r.plan.tasks[r.index].kind!=="workspace"||r.tasks[r.index].attemptId===attemptId)return r;const tasks=r.tasks.map((t,i)=>i===r.index?{...t,attemptId}:t);return event({...r,tasks},"workspace_attempt_linked",now,r.index,{attemptId});}
export function finishTask(r:SessionRecord,now:string,lab?:TaskState["lab"]):SessionRecord {
  const t=r.tasks[r.index],kind=r.plan.tasks[r.index].kind;
  if(r.completedAt||t.status==="finished"||(kind==="micro"||kind==="warmup"||kind==="scene")&&t.status!=="submitted"||kind==="scene"&&!t.correct||kind==="workspace"&&!t.attemptId||kind==="code-arrange"&&!lab)return r;
  const tasks=r.tasks.map((t,i)=>i===r.index?{...t,lab,status:"finished" as const,...(r.plan.policyVersion===SESSION_POLICY_V4?{outcome:"solved" as const}:{})}:t);
  let next=event({...r,tasks},"interaction_finished",now,r.index);
  if(tasks.every(t=>t.status==="finished"))next=event({...next,completedAt:now},"session_completed",now,null);
  return next;
}
export function navigateTask(r:SessionRecord,index:number,now:string):SessionRecord {if(!Number.isInteger(index)||index<0||index>=r.tasks.length||index>r.index&&r.tasks.slice(0,index).some(t=>t.status!=="finished"))return r;return enterTask({...r,index},now);}
/** New rounds advance as one atomic state change; incorrect attempts remain reviewable events. */
export function answerAndAdvance(r:SessionRecord,data:Pick<TaskState,"response"|"correct">,now:string):SessionRecord {
  if(r.plan.policyVersion!==SESSION_POLICY_V4||!r.roundMode)return r;
  const answered=submitTask(r,data,now);
  if(!data.correct)return answered;
  const finished=finishTask(answered,now);
  return finished.index<finished.tasks.length-1?navigateTask(finished,finished.index+1,now):finished;
}
/** The saved start time is authoritative, so refresh or a background tab cannot reset a deadline. */
export function expireAndAdvance(r:SessionRecord,expectedIndex:number,now:string):SessionRecord {
  if(r.plan.policyVersion!==SESSION_POLICY_V4||r.roundMode!=="timed"||r.index!==expectedIndex||r.completedAt||!r.tasks[expectedIndex]?.openedAt||r.tasks[expectedIndex].status==="finished")return r;
  if(Date.parse(now)-Date.parse(r.tasks[expectedIndex].openedAt)<sceneSeconds(expectedIndex)*1000)return r;
  const tasks=r.tasks.map((task,i)=>i===expectedIndex?{...task,status:"finished" as const,correct:false,outcome:"timeout" as const}:task);
  let ended=event({...r,tasks},"interaction_finished",now,expectedIndex,{correct:false});
  if(tasks.every(task=>task.status==="finished"))ended=event({...ended,completedAt:now},"session_completed",now,null);
  return ended.index<ended.tasks.length-1?navigateTask(ended,ended.index+1,now):ended;
}
/** An authored hint appears first; skipping is available only after five recorded wrong submissions. */
export function skipAndAdvance(r:SessionRecord,expectedIndex:number,now:string):SessionRecord {
  if(r.plan.policyVersion!==SESSION_POLICY_V4||!r.roundMode||r.index!==expectedIndex||r.completedAt||r.tasks[expectedIndex]?.status==="finished")return r;
  const wrong=r.events.filter(e=>e.type==="interaction_answered"&&e.taskIndex===expectedIndex&&e.correct===false).length;
  if(wrong<5)return r;
  const tasks=r.tasks.map((task,i)=>i===expectedIndex?{...task,status:"finished" as const,correct:false,outcome:"skipped" as const}:task);
  let ended=event({...r,tasks},"interaction_finished",now,expectedIndex,{correct:false});
  if(tasks.every(task=>task.status==="finished"))ended=event({...ended,completedAt:now},"session_completed",now,null);
  return ended.index<ended.tasks.length-1?navigateTask(ended,ended.index+1,now):ended;
}
/** Decision 0013: the challenge workspace opens from a finished practice; linking it records the attempt. */
export function linkChallenge(r:SessionRecord,attemptId:string,now:string):SessionRecord {
  if(!r.plan.challenge||!r.completedAt||r.challenge?.status==="finished"||r.challenge?.attemptId===attemptId)return r;
  return event({...r,challenge:{status:"started",attemptId}},"workspace_attempt_linked",now,null,{attemptId});
}
export function finishChallenge(r:SessionRecord,now:string):SessionRecord {
  if(r.challenge?.status!=="started")return r;
  return event({...r,challenge:{...r.challenge,status:"finished"}},"interaction_finished",now,null);
}
