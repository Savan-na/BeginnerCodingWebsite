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
import { parseQuickOptions,type QuickOptions } from "../../lib/session/quick-options";
import { LearningSummary } from "./session-summary";
import { TaskGuidance,microGuidance,arrangeGuidance,writeGuidance,plainTitle } from "../interactions/task-guidance";
import { SiteNav } from "../practice/practice-nav";
import { NewPractice } from "./quick-start";
import { ContinuePractice } from "./continue-practice";
import { QuickTrail } from "./quick-trail";
import { microCopy } from "../../lib/presentation/micro-copy";
import { quickStartHref } from "../../lib/session/quick-options";
import type { ActivityKind } from "../interactions/task-guidance";

const bundle=validateM12Bundle(),labs=validateCodeArrangeActivities();
/** The options a saved practice was made with, for "New practice" defaults. */
function optionsOf(r:SessionRecord):QuickOptions {
  const topics=r.plan.eligibility.topicIds,length=r.tasks.length as QuickOptions["length"];
  return {length:[10,13,15].includes(length)?length:13,scope:topics.includes("loops")?(topics.includes("variables_arithmetic")?"mixed":"loops"):"variables"};
}

/**
 * Quick Practice (decision 0011): one task card at a time in the shared dark layout. Start always
 * creates a new practice (?new=1); an unfinished one is kept and offered as Continue.
 */
export function SessionSurface(){
  const [view,setView]=useState<{record:SessionRecord|null;status:string;deal?:boolean}>({record:null,status:"Opening your practice…"}),[loaded,setLoaded]=useState(false),[review,setReview]=useState(false);
  const controller=useRef<SessionContinuity|null>(null),router=useRouter();
  useEffect(()=>{
    let live=true;const q=new URLSearchParams(window.location.search),deal=q.has("new");const c=new SessionContinuity((record,status)=>{if(live){setView({record,status,deal});setLoaded(true);if(record)window.history.replaceState(null,"",`/session?id=${encodeURIComponent(record.id)}`);}});controller.current=c;
    void c.load(q.has("start")||q.has("new"),q.get("id")??undefined,q.has("new"),q.get("from")??undefined,parseQuickOptions(q));
    const flush=()=>{void c.flush();};window.addEventListener("pagehide",flush);const hidden=()=>{if(document.visibilityState==="hidden")flush();};document.addEventListener("visibilitychange",hidden);
    return()=>{live=false;window.removeEventListener("pagehide",flush);document.removeEventListener("visibilitychange",hidden);controller.current=null;void c.dispose();};
  },[]);
  const r=view.record,now=()=>new Date().toISOString();
  const change=(f:(r:SessionRecord)=>SessionRecord,immediate=true)=>controller.current?.change(f,immediate);
  const bar=<header className="workspace-bar quick-bar">
    <SiteNav/>
    <h1 className="quick-title">Quick Practice</h1>
    <p role="status" className="practice-save" data-testid="session-save">{view.status}</p>
    {r&&<NewPractice current={optionsOf(r)} unfinished={!r.completedAt}/>}
  </header>;
  if(!loaded)return <div className="quick-shell">{bar}<p className="quick-loading" role="status">{view.status}</p></div>;
  if(!r)return <div className="quick-shell">{bar}<div className="quick-stage"><article className="quick-card"><p>No compatible practice is open. Your saved data has not been changed.</p><button className="primary" onClick={()=>{void controller.current?.load(true,undefined,true);}}>Start a new practice</button></article></div></div>;
  const task=r.plan.tasks[r.index],state=r.tasks[r.index],finished=state.status==="finished";
  const guidance=task.kind==="micro"?microGuidance(bundle.micros.find(m=>m.id===task.contentId)!):task.kind==="code-arrange"?arrangeGuidance(labs.find(d=>d.contentId===task.contentId)!.maxDepth>0):writeGuidance;
  const kinds:ActivityKind[]=r.plan.tasks.map(t=>t.kind==="micro"?microGuidance(bundle.micros.find(m=>m.id===t.contentId)!).kind:t.kind==="code-arrange"?"arrange":"write");
  const practised=(index:number)=>{const t=r.plan.tasks[index];if(t.kind!=="micro")return title(index);const m=bundle.micros.find(m=>m.id===t.contentId)!;return microCopy(m)?.knowledge??m.form;};
  const result=task.kind==="micro"&&state.status==="submitted"?(state.correct?"right":"retry"):undefined;
  const title=(index:number)=>{const t=r.plan.tasks[index];return t.kind==="workspace"?bundle.problems.find(p=>p.id===t.contentId)!.title:t.kind==="code-arrange"?labs.find(d=>d.contentId===t.contentId)!.title:bundle.micros.find(m=>m.id===t.contentId)!.form;};
  const navigate=(index:number)=>change(r=>navigateTask(r,index,now()));
  const next=()=>{if(r.completedAt&&r.index===r.tasks.length-1)setReview(false);change(current=>{const ended=current.plan.tasks[current.index].kind==="micro"?finishTask(current,now()):current;if(ended.tasks[ended.index].status!=="finished")return ended;return ended.index<ended.tasks.length-1?navigateTask(ended,ended.index+1,now()):ended;});};
  const workspaceHref=`/problem/${task.contentId.replaceAll("_","-")}?session=${encodeURIComponent(r.id)}`;
  return <div className="quick-shell">
    {bar}
    <ContinuePractice except={r.id} className="continue-practice quick-continue"/>
    <QuickTrail record={r} kinds={kinds} deal={!!view.deal} onOpen={i=>{if(r.completedAt)setReview(true);navigate(i);}}/>
    <section className="quick-stage" data-testid="learning-session" data-session-id={r.id} data-task-index={r.index} data-seed={r.plan.seed} data-complete={!!r.completedAt}>
      {r.completedAt&&!review?<article className="quick-card quick-finish">
        <h2>Practice finished</h2>
        <p>You finished all {r.tasks.length} tasks. Every answer and your workspace stay here to review.</p>
        <div className="quick-finish-actions"><a className="button primary" href={quickStartHref(optionsOf(r))} data-testid="shuffle-again">Shuffle a new practice</a></div>
        <LearningSummary session={r}/>
        <h3>Your trail</h3>
        <ol className="quick-review">{r.plan.tasks.map((t,i)=><li key={t.contentId} data-kind={kinds[i]}><button aria-label={`Review task ${i+1}: ${plainTitle(kinds[i])}, ${practised(i)}`} onClick={()=>{setReview(true);navigate(i);}}><span className="review-step" aria-hidden="true">{i+1}</span><span><strong>{plainTitle(kinds[i])}</strong><span className="note">{practised(i)}</span></span></button></li>)}</ol>
      </article>:<>
        <article key={r.index} className="quick-card" data-kind={guidance.kind} data-result={result}>
          <h2 className="quick-task-title">{task.kind==="workspace"?title(r.index):plainTitle(guidance.kind)}</h2>
          <TaskGuidance guidance={guidance} position={{index:r.index,total:r.tasks.length}}/>
          {task.kind==="micro"?<MicroInteraction key={`${r.id}:${r.index}`} item={bundle.micros.find(m=>m.id===task.contentId)!} sessionState={state} onDraft={draft=>change(r=>draftTask(r,draft),false)} onSubmit={data=>change(r=>submitTask(r,data,now()))}/>
          :task.kind==="code-arrange"?<LabActivity key={`${r.id}:${r.index}`} definition={labs.find(d=>d.contentId===task.contentId)!} storageScope={r.id} onFinished={lab=>{if(r.index===r.tasks.length-1)setReview(true);change(r=>finishTask(r,now(),lab));}}/>
          :<section className="quick-handoff"><p>This one is a full coding task: build and run real Python in the workspace. Come back here when you have finished it, or when you choose to leave it.</p><Link className="button primary" href={workspaceHref} onClick={async event=>{event.preventDefault();const snapshot=controller.current?.current();await controller.current?.flush();if(snapshot?.index===controller.current?.current()?.index)router.push(workspaceHref);}}>Open Problem Workspace</Link>{state.attemptId&&<p className="note">Your workspace attempt is linked. Its code and help history stay in the workspace.</p>}</section>}
          {finished&&<p role="status" className="quick-finished">Task finished.</p>}
        </article>
        <nav className="quick-controls" aria-label="Tasks">
          <button className="quiet" disabled={r.index===0} onClick={()=>navigate(r.index-1)}>Previous task</button>
          {r.completedAt&&<button onClick={()=>setReview(false)}>Return to session review</button>}
          <button className="primary" disabled={!finished&&!(task.kind==="micro"&&state.status==="submitted")} onClick={next}>{r.index===r.tasks.length-1?"Finish session":"Next task"}</button>
        </nav>
      </>}
    </section>
  </div>;
}
