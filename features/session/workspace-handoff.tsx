"use client";
import { useCallback,useEffect,useRef,useState } from "react";
import { useRouter } from "next/navigation";
import { SessionContinuity } from "./continuity";
import { linkWorkspace,finishTask,linkChallenge,finishChallenge } from "../../lib/session/state";
import type { SessionRecord } from "../../lib/contracts/session";
import type { LocalAttemptSession } from "../persistence/local-attempt-session";
import type { WorkspaceFindingsReader } from "../../lib/contracts/workspace-findings";
import { workspaceObservations } from "../../lib/evidence/learning-observations";
import { openLearningEvidenceStore } from "../../lib/persistence/learning-evidence-store";
import { rememberEvidence,clearPendingEvidence } from "./pending-evidence";
import { cloudWorkspaceCompletion } from "../../lib/persistence/cloud/browser-session";
import { TaskGuidance,writeGuidance } from "../interactions/task-guidance";

/** Lets the result pane offer the same session return once both checks pass (decision 0006, D6). */
export interface SessionContinue { run: () => void; busy: boolean; last: boolean }
export function WorkspaceHandoff({problemId,attemptId,continuity,readFindings,onContinue}:{problemId:string;attemptId:string;continuity:LocalAttemptSession;readFindings:WorkspaceFindingsReader;onContinue?:(value:SessionContinue|null)=>void}){
  const [busy,setBusy]=useState(false),[notice,setNotice]=useState("");
  const [state,setState]=useState<{id:string;status:string;linked:boolean;index:number;total:number;challenge:boolean}|null>(null);const host=useRef<SessionContinuity|null>(null),router=useRouter();
  useEffect(()=>{
    const id=new URLSearchParams(window.location.search).get("session");if(!id)return;
    // v1: the current workspace task. v2 (decision 0013): the challenge of a finished practice.
    const challengeOf=(r:SessionRecord|null)=>!!r?.completedAt&&r.plan.challenge?.contentId===problemId;
    let live=true;const c=new SessionContinuity((r,status)=>{if(!live)return;
      if(r&&challengeOf(r)){setState({id:r.id,status,linked:r.challenge?.attemptId===attemptId&&r.challenge.status==="started",index:r.tasks.length-1,total:r.tasks.length,challenge:true});return;}
      const task=r?.plan.tasks[r.index];if(!r||task?.kind!=="workspace"||task.contentId!==problemId){setState(null);return;}setState({id:r.id,status,linked:r.tasks[r.index].attemptId===attemptId||r.tasks[r.index].status==="finished",index:r.index,total:r.tasks.length,challenge:false});});host.current=c;
    void c.load(false,id).then(r=>{if(!live||!r)return;if(challengeOf(r))c.change(r=>linkChallenge(r,attemptId,new Date().toISOString()));else if(r.plan.tasks[r.index].kind==="workspace"&&r.plan.tasks[r.index].contentId===problemId)c.change(r=>linkWorkspace(r,attemptId,new Date().toISOString()));});
    return()=>{live=false;host.current=null;void c.dispose();};
  },[problemId,attemptId]);
  const finish=useCallback(async()=>{
    const target=state;if(!target||!target.linked||busy)return;
    setBusy(true);setNotice("");
    try{
      await continuity.flush();await host.current?.flush();
        const session=host.current?.current(),record=continuity.snapshot(),findings=await readFindings();
        const current=continuity.snapshot();
        if(!findings||record.sourceRevision!==current.sourceRevision||record.attemptId!==current.attemptId||JSON.stringify(record.hints)!==JSON.stringify(current.hints)||JSON.stringify(record.nextSteps)!==JSON.stringify(current.nextSteps)){setNotice("Your program or help history changed while finishing. Review it and return again.");return;}
        cloudWorkspaceCompletion(record,findings.assessment,findings.classification);
        if(session&&findings){const rows=workspaceObservations(session,record,findings.assessment,findings.classification,new Date().toISOString(),findings.diagnosis);if(rows.length){rememberEvidence(session.id,rows);let store:Awaited<ReturnType<typeof openLearningEvidenceStore>>|null=null;try{store=await openLearningEvidenceStore();await store.append(session.id,rows);clearPendingEvidence(session.id);}catch{/* Preserve visit-only findings and allow the existing session return. Summary reports the save boundary honestly. */}finally{store?.close();}}}
        host.current?.change(r=>target.challenge?finishChallenge(r,new Date().toISOString()):finishTask(r,new Date().toISOString()));await host.current?.flush();router.push(`/session?id=${encodeURIComponent(target.id)}`);
      }catch{setNotice("Your workspace is kept. Evidence could not be saved; retry returning when local saving is available.");}
      finally{setBusy(false);}
    },[state,busy,continuity,readFindings,router]);
  useEffect(()=>{onContinue?.(state?.linked?{run:()=>void finish(),busy,last:state.index+1>=state.total}:null);},[state,busy,finish,onContinue]);
  if(!state)return null;
  if(state.challenge)return <section className="panel session-handoff compact" aria-label="Learning session"><p><strong>Challenge</strong> from your Quick Practice.</p><p role="status">{notice||state.status}</p><button disabled={!state.linked||busy} onClick={()=>void finish()}>Finish and return to your practice</button><p className="note">Returning records what your program shows now; it does not claim that it passes both checks.</p></section>;
  return <section className="panel session-handoff compact" aria-label="Learning session"><TaskGuidance guidance={writeGuidance} position={{index:state.index,total:state.total}}/><p role="status">{notice||state.status}</p><button disabled={!state.linked||busy} onClick={()=>void finish()}>Finish task and return to session</button><p className="note">Returning finishes this task; it does not claim that your program passes both checks.</p></section>;
}
