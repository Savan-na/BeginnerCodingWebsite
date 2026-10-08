"use client";
import { useEffect,useRef,useState } from "react";
import { useRouter } from "next/navigation";
import { SessionContinuity } from "./continuity";
import { linkWorkspace,finishTask } from "../../lib/session/state";
import type { LocalAttemptSession } from "../persistence/local-attempt-session";
import type { WorkspaceFindingsReader } from "../../lib/contracts/workspace-findings";
import { workspaceObservations } from "../../lib/evidence/learning-observations";
import { openLearningEvidenceStore } from "../../lib/persistence/learning-evidence-store";
import { rememberEvidence,clearPendingEvidence } from "./pending-evidence";
import { cloudWorkspaceCompletion } from "../../lib/persistence/cloud/browser-session";
import { TaskGuidance,writeGuidance } from "../interactions/task-guidance";

export function WorkspaceHandoff({problemId,attemptId,continuity,readFindings}:{problemId:string;attemptId:string;continuity:LocalAttemptSession;readFindings:WorkspaceFindingsReader}){
  const [busy,setBusy]=useState(false),[notice,setNotice]=useState("");
  const [state,setState]=useState<{id:string;status:string;linked:boolean;index:number;total:number}|null>(null);const host=useRef<SessionContinuity|null>(null),router=useRouter();
  useEffect(()=>{
    const id=new URLSearchParams(window.location.search).get("session");if(!id)return;
    let live=true;const c=new SessionContinuity((r,status)=>{if(!live)return;const task=r?.plan.tasks[r.index];if(!r||task?.kind!=="workspace"||task.contentId!==problemId){setState(null);return;}setState({id:r.id,status,linked:r.tasks[r.index].attemptId===attemptId||r.tasks[r.index].status==="finished",index:r.index,total:r.tasks.length});});host.current=c;
    void c.load(false,id).then(r=>{if(live&&r?.plan.tasks[r.index].kind==="workspace"&&r.plan.tasks[r.index].contentId===problemId)c.change(r=>linkWorkspace(r,attemptId,new Date().toISOString()));});
    return()=>{live=false;host.current=null;void c.dispose();};
  },[problemId,attemptId]);
  if(!state)return null;
  return <section className="panel session-handoff" aria-label="Learning session"><TaskGuidance guidance={writeGuidance} position={{index:state.index,total:state.total}}/><p>You are working on your session’s Problem Workspace. Your source and assistance history remain in this attempt.</p><p role="status">{notice||state.status}</p><button disabled={!state.linked||busy} onClick={async()=>{
    setBusy(true);setNotice("");
    try{
      await continuity.flush();await host.current?.flush();
      const session=host.current?.current(),record=continuity.snapshot(),findings=await readFindings();
      const current=continuity.snapshot();
      if(!findings||record.sourceRevision!==current.sourceRevision||record.attemptId!==current.attemptId||JSON.stringify(record.hints)!==JSON.stringify(current.hints)||JSON.stringify(record.nextSteps)!==JSON.stringify(current.nextSteps)){setNotice("Your program or help history changed while finishing. Review it and return again.");return;}
      cloudWorkspaceCompletion(record,findings.assessment,findings.classification);
      if(session&&findings){const rows=workspaceObservations(session,record,findings.assessment,findings.classification,new Date().toISOString(),findings.diagnosis);if(rows.length){rememberEvidence(session.id,rows);let store:Awaited<ReturnType<typeof openLearningEvidenceStore>>|null=null;try{store=await openLearningEvidenceStore();await store.append(session.id,rows);clearPendingEvidence(session.id);}catch{/* Preserve visit-only findings and allow the existing session return. Summary reports the save boundary honestly. */}finally{store?.close();}}}
      host.current?.change(r=>finishTask(r,new Date().toISOString()));await host.current?.flush();router.push(`/session?id=${encodeURIComponent(state.id)}`);
    }catch{setNotice("Your workspace is kept. Evidence could not be saved; retry returning when local saving is available.");}
    finally{setBusy(false);}
  }}>Finish workspace task and return to session</button><p className="note">Returning finishes this task; it does not claim that your program passes both checks.</p></section>;
}
