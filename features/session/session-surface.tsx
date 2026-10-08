"use client";
import { useEffect,useRef,useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { validateM12Bundle } from "../../content/m12-bundle";
import { validateCodeArrangeActivities } from "../../content/interactions/code-arrange";
import { MicroInteraction } from "../interactions/micro-inspector";
import { LabActivity } from "../interactions/code-arrange-lab";
import { SessionContinuity } from "./continuity";
import { draftTask,submitTask,finishTask,navigateTask } from "../../lib/session/state";
import type { SessionRecord } from "../../lib/contracts/session";
import { LearningSummary } from "./session-summary";
import { TaskGuidance,microGuidance,arrangeGuidance,writeGuidance } from "../interactions/task-guidance";

const bundle=validateM12Bundle(),labs=validateCodeArrangeActivities();
export function SessionSurface(){
  const [view,setView]=useState<{record:SessionRecord|null;status:string}>({record:null,status:"Opening your session…"}),[loaded,setLoaded]=useState(false),[review,setReview]=useState(false);
  const controller=useRef<SessionContinuity|null>(null),router=useRouter();
  useEffect(()=>{
    let live=true;const c=new SessionContinuity((record,status)=>{if(live){setView({record,status});setLoaded(true);if(record)window.history.replaceState(null,"",`/session?id=${encodeURIComponent(record.id)}`);}});controller.current=c;
    const q=new URLSearchParams(window.location.search);void c.load(q.has("start")||q.has("new"),q.get("id")??undefined,q.has("new"),q.get("from")??undefined);
    const flush=()=>{void c.flush();};window.addEventListener("pagehide",flush);const hidden=()=>{if(document.visibilityState==="hidden")flush();};document.addEventListener("visibilitychange",hidden);
    return()=>{live=false;window.removeEventListener("pagehide",flush);document.removeEventListener("visibilitychange",hidden);controller.current=null;void c.dispose();};
  },[]);
  const r=view.record,now=()=>new Date().toISOString();
  const change=(f:(r:SessionRecord)=>SessionRecord,immediate=true)=>controller.current?.change(f,immediate);
  if(!loaded)return <p role="status">{view.status}</p>;
  if(!r)return <><p role="status">{view.status}</p><p>No compatible session is open. Your saved data has not been changed.</p><button onClick={()=>{void controller.current?.load(true);}}>Start a learning session</button></>;
  const task=r.plan.tasks[r.index],state=r.tasks[r.index],finished=state.status==="finished";
  const guidance=task.kind==="micro"?microGuidance(bundle.micros.find(m=>m.id===task.contentId)!):task.kind==="code-arrange"?arrangeGuidance(labs.find(d=>d.contentId===task.contentId)!.maxDepth>0):writeGuidance;
  const title=(index:number)=>{const t=r.plan.tasks[index];return t.kind==="workspace"?bundle.problems.find(p=>p.id===t.contentId)!.title:t.kind==="code-arrange"?labs.find(d=>d.contentId===t.contentId)!.title:bundle.micros.find(m=>m.id===t.contentId)!.form;};
  const navigate=(index:number)=>change(r=>navigateTask(r,index,now()));
  const next=()=>{if(r.completedAt&&r.index===r.tasks.length-1)setReview(false);change(current=>{const ended=current.plan.tasks[current.index].kind==="micro"?finishTask(current,now()):current;if(ended.tasks[ended.index].status!=="finished")return ended;return ended.index<ended.tasks.length-1?navigateTask(ended,ended.index+1,now()):ended;});};
  return <section data-testid="learning-session" data-session-id={r.id} data-task-index={r.index} data-seed={r.plan.seed} data-complete={!!r.completedAt}>
    <p role="status" data-testid="session-save">{view.status}</p>
    {r.completedAt&&!review?<><h2>Session finished</h2><p>You finished {r.tasks.length} tasks. Your responses and workspace are available to review.</p><LearningSummary session={r}/><p>Forms explored: {[...new Set(r.plan.tasks.map(t=>t.form))].join(", ")}.</p><ol>{r.plan.tasks.map((t,i)=><li key={t.contentId}><button onClick={()=>{setReview(true);navigate(i);}}>Review task {i+1}: {title(i)}</button></li>)}</ol></>:<>
      <TaskGuidance guidance={guidance} position={{index:r.index,total:r.tasks.length}}/>
      {task.kind==="workspace"&&<h2>{title(r.index)}</h2>}
      {task.kind==="micro"?<MicroInteraction key={`${r.id}:${r.index}`} item={bundle.micros.find(m=>m.id===task.contentId)!} sessionState={state} onDraft={draft=>change(r=>draftTask(r,draft),false)} onSubmit={data=>change(r=>submitTask(r,data,now()))}/>:task.kind==="code-arrange"?<LabActivity key={`${r.id}:${r.index}`} definition={labs.find(d=>d.contentId===task.contentId)!} storageScope={r.id} onFinished={lab=>{if(r.index===r.tasks.length-1)setReview(true);change(r=>finishTask(r,now(),lab));}}/>:<section className="panel"><p>Build and inspect real Python in your full workspace. You can return after completing it or choosing to leave your current attempt.</p><Link href={`/problem/${task.contentId.replaceAll("_","-")}?session=${encodeURIComponent(r.id)}`} onClick={async event=>{event.preventDefault();const snapshot=controller.current?.current();await controller.current?.flush();if(snapshot?.index===controller.current?.current()?.index)router.push(`/problem/${task.contentId.replaceAll("_","-")}?session=${encodeURIComponent(r.id)}`);}}>Open Problem Workspace</Link>{state.attemptId&&<p>Your workspace attempt is linked. Its source and help history stay in the workspace.</p>}</section>}
      {finished&&<p role="status">Task finished. You can review before continuing.</p>}
      <div className="controls"><button className="quiet" disabled={r.index===0} onClick={()=>navigate(r.index-1)}>Previous task</button><button className="primary" disabled={!finished&&!(task.kind==="micro"&&state.status==="submitted")} onClick={next}>{r.index===r.tasks.length-1?"Finish session":state.status==="submitted"?"I’ve reviewed this · Continue":"Continue"}</button>{r.completedAt&&<button onClick={()=>setReview(false)}>Return to session review</button>}</div>
      <p className="note">Progress shows your place, not a grade. Review feedback and retry before you choose to continue.</p>
    </>}
  </section>;
}
