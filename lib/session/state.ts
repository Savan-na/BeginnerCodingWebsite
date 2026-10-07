import { validateM12Bundle } from "../../content/m12-bundle";
import { sessionSchema,type SessionRecord,type TaskState,type SessionEvent,type SessionPlan } from "../contracts/session";
import { validateSessionPlan } from "./planner";
export function validateSession(input:unknown):SessionRecord {
  const r=sessionSchema.parse(input);validateSessionPlan(r.plan);
  if(r.tasks.length!==r.plan.tasks.length||r.index>=r.tasks.length||r.events.some(e=>e.taskIndex!==null&&e.taskIndex>=r.tasks.length)||r.completedAt!==null&&r.tasks.some(t=>t.status!=="finished"))throw Error("Inconsistent session state");
  if(r.tasks.slice(0,r.index).some(t=>t.status!=="finished"))throw Error("Unfinished predecessor");
  const b=validateM12Bundle();
  r.tasks.forEach((t,i)=>{
    const kind=r.plan.tasks[i].kind;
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
  validateSessionPlan(plan);return enterTask(event({schemaVersion:1,id,revision:1,plan,index:0,tasks:plan.tasks.map(()=>({status:"pending"})),startedAt:now,completedAt:null,events:[],eventsCapped:false},"session_started",now,null),now);
}
export function enterTask(r:SessionRecord,now:string):SessionRecord {if(r.completedAt||r.tasks[r.index].status!=="pending")return r;const tasks=r.tasks.map((t,i)=>i===r.index?{...t,status:"started" as const}:t);return event({...r,tasks},"interaction_started",now,r.index);}
export function draftTask(r:SessionRecord,draft:Pick<TaskState,"fields"|"order">):SessionRecord {if(r.completedAt||r.tasks[r.index].status==="finished")return r;const tasks=r.tasks.map((t,i)=>i===r.index?{...t,...draft,status:"started" as const,response:undefined,correct:undefined}:t);return {...r,tasks};}
export function submitTask(r:SessionRecord,data:Pick<TaskState,"response"|"correct">,now:string):SessionRecord {if(r.completedAt||r.plan.tasks[r.index].kind!=="micro"||r.tasks[r.index].status==="finished")return r;const tasks=r.tasks.map((t,i)=>i===r.index?{...t,...data,status:"submitted" as const}:t);return event({...r,tasks},"interaction_answered",now,r.index,data);}
export function linkWorkspace(r:SessionRecord,attemptId:string,now:string):SessionRecord {if(r.tasks[r.index].status==="finished"||r.plan.tasks[r.index].kind!=="workspace"||r.tasks[r.index].attemptId===attemptId)return r;const tasks=r.tasks.map((t,i)=>i===r.index?{...t,attemptId}:t);return event({...r,tasks},"workspace_attempt_linked",now,r.index,{attemptId});}
export function finishTask(r:SessionRecord,now:string,lab?:TaskState["lab"]):SessionRecord {
  const t=r.tasks[r.index],kind=r.plan.tasks[r.index].kind;
  if(r.completedAt||t.status==="finished"||kind==="micro"&&t.status!=="submitted"||kind==="workspace"&&!t.attemptId||kind==="code-arrange"&&!lab)return r;
  const tasks=r.tasks.map((t,i)=>i===r.index?{...t,lab,status:"finished" as const}:t);
  let next=event({...r,tasks},"interaction_finished",now,r.index);
  if(tasks.every(t=>t.status==="finished"))next=event({...next,completedAt:now},"session_completed",now,null);
  return next;
}
export function navigateTask(r:SessionRecord,index:number,now:string):SessionRecord {if(!Number.isInteger(index)||index<0||index>=r.tasks.length||index>r.index&&r.tasks.slice(0,index).some(t=>t.status!=="finished"))return r;return enterTask({...r,index},now);}
