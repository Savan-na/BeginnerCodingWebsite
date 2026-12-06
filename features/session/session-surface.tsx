"use client";
import { useEffect,useRef,useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { validateM12Bundle } from "../../content/m12-bundle";
import { validateCodeArrangeActivities } from "../../content/interactions/code-arrange";
import { QuickTask } from "../interactions/quick-task";
import { WarmUp } from "./warm-up";
import { MiniScene } from "./mini-scene";
import { LabActivity } from "../interactions/code-arrange-lab";
import { SessionContinuity } from "./continuity";
import { draftTask,submitTask,finishTask,navigateTask } from "../../lib/session/state";
import type { SessionRecord } from "../../lib/contracts/session";
import { parseQuickOptions,type QuickOptions } from "../../lib/session/quick-options";
import { LearningSummary } from "./session-summary";
import { microGuidance,arrangeGuidance,writeGuidance,plainTitle,ActivityIcon } from "../interactions/task-guidance";
import { SiteNav } from "../practice/practice-nav";
import { NewPractice } from "./quick-start";
import { ContinuePractice } from "./continue-practice";
import { QuickTrail } from "./quick-trail";
import { microCopy } from "../../lib/presentation/micro-copy";
import { quickStartHref } from "../../lib/session/quick-options";
import { miniSceneAt } from "../../lib/presentation/mini-scene";
import { Chevron } from "../ui/chevron";
import { twelveScenes } from "../../content/interactions/twelve-scenes";
import { TwelveScene } from "./twelve-scene";
import { RoundSurface } from "./round-surface";
import type { ActivityKind } from "../interactions/task-guidance";

const bundle=validateM12Bundle(),labs=validateCodeArrangeActivities();
/** The options a saved practice was made with, for "New practice" defaults. */
function optionsOf(r:SessionRecord):QuickOptions {
  if(r.plan.policyVersion==="session-orchestration-v3"||r.plan.policyVersion==="session-orchestration-v4")return {length:12,scope:"mixed"};
  const topics=r.plan.eligibility.topicIds,length=r.tasks.length as QuickOptions["length"];
  return {length:[10,13,15].includes(length)?length:12,scope:topics.includes("loops")?(topics.includes("variables_arithmetic")?"mixed":"loops"):"variables"};
}

/**
 * Quick Practice (decisions 0011 and 0013): one task card at a time in the shared dark layout. Start always
 * creates a new practice (?new=1); an unfinished one is kept and offered as Continue. A v2 practice opens
 * with a Warm-up and offers its challenge program on the finish page.
 */
export function SessionSurface(){
  const [view,setView]=useState<{record:SessionRecord|null;status:string;deal?:boolean}>({record:null,status:"Opening your practice…"}),[loaded,setLoaded]=useState(false),[review,setReview]=useState(false);
  const controller=useRef<SessionContinuity|null>(null),nextButton=useRef<HTMLButtonElement>(null),router=useRouter();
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
  if(r.plan.policyVersion==="session-orchestration-v4")return <RoundSurface record={r} bar={bar} change={change} go={href=>{void (async()=>{const snapshot=controller.current?.current();await controller.current?.flush();if(snapshot?.index===controller.current?.current()?.index)router.push(href);})();}}/>;
  const task=r.plan.tasks[r.index],state=r.tasks[r.index],finished=state.status==="finished";
  const scenes=r.plan.policyVersion==="session-orchestration-v3"?twelveScenes(r.plan.seed,r.plan.tasks[0].contentVersion===1?1:2):null;
  const miniScene=miniSceneAt(r.plan,r.index);
  const micro=(id:string)=>bundle.micros.find(m=>m.id===id)!;
  const kindOf=(t:SessionRecord["plan"]["tasks"][number]):ActivityKind=>t.kind==="scene"?({bubbles:"select","code-order":"arrange","language-map":"mapping","console-predict":"predict","bug-line":"bug","value-change":"manipulate","branch-path":"observe","loop-table":"observe","indent-depth":"arrange","flow-tree":"observe","value-tree":"observe","transfer-plan":"sequence"} as Record<string,ActivityKind>)[t.form]:t.kind==="warmup"?"warmup":t.kind==="micro"?microGuidance(micro(t.contentId)).kind:t.kind==="code-arrange"?"arrange":"write";
  const kinds:ActivityKind[]=r.plan.tasks.map(kindOf);
  const title=(index:number)=>{const t=r.plan.tasks[index];return t.kind==="scene"?scenes![index].title:t.kind==="warmup"?"Five quick questions":t.kind==="workspace"?bundle.problems.find(p=>p.id===t.contentId)!.title:t.kind==="code-arrange"?labs.find(d=>d.contentId===t.contentId)!.title:micro(t.contentId).form;};
  const practised=(index:number)=>{const t=r.plan.tasks[index];if(t.kind==="scene")return scenes![index].title;if(t.kind!=="micro")return title(index);const m=micro(t.contentId);return microCopy(m)?.knowledge??m.form;};
  const label=task.kind==="scene"?scenes![r.index].method.replaceAll("-"," "):task.kind==="micro"?microGuidance(micro(task.contentId)).label:task.kind==="code-arrange"?arrangeGuidance(true).label:task.kind==="warmup"?"Warm-up":writeGuidance.label;
  const knowledge=task.kind==="micro"?microCopy(micro(task.contentId))?.knowledge:undefined;
  const answerable=task.kind==="micro"||task.kind==="warmup"||task.kind==="scene";
  const canContinue=finished||(answerable&&state.status==="submitted"&&(task.kind!=="scene"||state.correct===true));
  const result=task.kind==="micro"&&state.status==="submitted"?(state.correct?"right":"retry"):undefined;
  const navigate=(index:number)=>change(r=>navigateTask(r,index,now()));
  const next=()=>{if(r.completedAt&&r.index===r.tasks.length-1)setReview(false);change(current=>{const kind=current.plan.tasks[current.index].kind;const ended=kind==="micro"||kind==="warmup"||kind==="scene"?finishTask(current,now()):current;if(ended.tasks[ended.index].status!=="finished")return ended;return ended.index<ended.tasks.length-1?navigateTask(ended,ended.index+1,now()):ended;});};
  const focusNext=()=>requestAnimationFrame(()=>nextButton.current?.focus());
  const go=async(href:string)=>{const snapshot=controller.current?.current();await controller.current?.flush();if(snapshot?.index===controller.current?.current()?.index)router.push(href);};
  const workspaceHref=`/problem/${task.contentId.replaceAll("_","-")}?session=${encodeURIComponent(r.id)}`;
  const challenge=r.plan.challenge?bundle.problems.find(p=>p.id===r.plan.challenge!.contentId):undefined;
  const challengeHref=challenge?`/problem/${challenge.id.replaceAll("_","-")}?session=${encodeURIComponent(r.id)}`:"";
  return <div className="quick-shell">
    {bar}
    <ContinuePractice except={r.id} className="continue-practice quick-continue"/>
    <QuickTrail record={r} kinds={kinds} labels={scenes?.map(s=>s.title)} deal={!!view.deal} onOpen={i=>{if(r.completedAt)setReview(true);navigate(i);}}/>
    <section className="quick-stage" data-testid="learning-session" data-session-id={r.id} data-task-index={r.index} data-seed={r.plan.seed} data-complete={!!r.completedAt}>
      {r.completedAt&&!review?<article className="quick-card quick-finish">
        <h2>Practice finished</h2>
        <p>You finished all {r.tasks.length} tasks. Every answer stays here to review.</p>
        {challenge&&<section className="quick-challenge" data-testid="challenge" aria-labelledby="challenge-title">
          <p className="qt-kicker"><ActivityIcon kind="write"/>Next step · write a real program</p>
          <h3 id="challenge-title">{challenge.title}</h3>
          <p>Use what you just practised to build and run a real Python program. Help is there if you need it.</p>
          {r.challenge?.status==="finished"?<p className="quick-finished" role="status">Challenge finished. Its result is in the summary below.</p>
            :<Link className="button primary" href={challengeHref} data-testid="challenge-link" onClick={event=>{event.preventDefault();void go(challengeHref);}}>{r.challenge?"Continue the program":"Write the program"}</Link>}
        </section>}
        <LearningSummary key={r.challenge?.status??"none"} session={r}/>
        <div className="quick-finish-actions"><a className="button primary" href={quickStartHref(optionsOf(r))} data-testid="shuffle-again">Play another round</a><Link className="button" href="/practice-path">Enter staged training</Link></div>
        <h3>Your trail</h3>
        <ol className="quick-review">{r.plan.tasks.map((t,i)=><li key={t.contentId} data-kind={kinds[i]}><button aria-label={`Review task ${i+1}: ${plainTitle(kinds[i])}, ${practised(i)}`} onClick={()=>{setReview(true);navigate(i);}}><span className="review-step" aria-hidden="true">{i+1}</span><span><strong>{plainTitle(kinds[i])}</strong><span className="note">{practised(i)}</span></span></button></li>)}</ol>
      </article>:<>
        {miniScene&&<MiniScene scene={miniScene.scene} beat={miniScene.beat}/>}
        <article key={r.index} className={task.kind==="scene"?"quick-scene-stage":"quick-card"} data-kind={kinds[r.index]} data-result={result} data-scene={miniScene?.scene.id} data-scene-beat={miniScene?miniScene.beat+1:undefined}>
          <p className="qt-kicker" data-testid="task-type"><ActivityIcon kind={kinds[r.index]}/>{label}{knowledge&&<span className="qt-topic"> · {knowledge}</span>}</p>
          {task.kind==="scene"?<TwelveScene key={`${r.id}:${r.index}`} scene={scenes![r.index]} state={state} onDraft={draft=>change(r=>draftTask(r,draft),false)} onSubmit={data=>{change(r=>submitTask(r,data,now()));focusNext();}}/>
          :task.kind==="warmup"?<WarmUp key={`${r.id}:${r.index}`} itemIds={task.itemIds??[]} state={state} onDraft={draft=>change(r=>draftTask(r,draft),false)} onSubmit={data=>{change(r=>submitTask(r,data,now()));}} onSolvedLast={focusNext}/>
          :task.kind==="micro"?<QuickTask key={`${r.id}:${r.index}`} item={micro(task.contentId)} state={state} onDraft={draft=>change(r=>draftTask(r,draft),false)} onSubmit={data=>{change(r=>submitTask(r,data,now()));if(data.correct)focusNext();}}/>
          :task.kind==="code-arrange"?<><LabActivity key={`${r.id}:${r.index}`} definition={labs.find(d=>d.contentId===task.contentId)!} storageScope={r.id} onFinished={lab=>{if(r.index===r.tasks.length-1)setReview(true);change(r=>finishTask(r,now(),lab));focusNext();}}/></>
          :<section className="quick-handoff"><h2 className="qt-question">{title(r.index)}</h2><p>This one is a full coding task: build and run real Python in the workspace. Come back here when you have finished it, or when you choose to leave it.</p><Link className="button primary" href={workspaceHref} onClick={event=>{event.preventDefault();void go(workspaceHref);}}>Open Problem Workspace</Link>{state.attemptId&&<p className="note">Your workspace attempt is linked. Its code and help history stay in the workspace.</p>}</section>}
        </article>
        <nav className="quick-controls" aria-label="Tasks">
          <button type="button" className="task-chevron" aria-label="Previous task" disabled={r.index===0} onClick={()=>navigate(r.index-1)}><Chevron direction="left" /></button>
          {r.completedAt&&<button className="quiet" onClick={()=>setReview(false)}>Back to the finish page</button>}
          <button ref={nextButton} type="button" className="task-chevron primary" aria-label={r.index===r.tasks.length-1?"Finish session":"Next task"} disabled={!canContinue} onClick={next}><Chevron direction="right" /></button>
        </nav>
      </>}
    </section>
  </div>;
}
