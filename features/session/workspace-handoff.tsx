"use client";
import { useEffect,useRef,useState } from "react";
import { useRouter } from "next/navigation";
import { SessionContinuity } from "./continuity";
import { linkWorkspace,finishTask } from "../../lib/session/state";
import type { LocalAttemptSession } from "../persistence/local-attempt-session";

export function WorkspaceHandoff({problemId,attemptId,continuity}:{problemId:string;attemptId:string;continuity:LocalAttemptSession}){
  const [state,setState]=useState<{id:string;status:string;linked:boolean}|null>(null);const host=useRef<SessionContinuity|null>(null),router=useRouter();
  useEffect(()=>{
    const id=new URLSearchParams(window.location.search).get("session");if(!id)return;
    let live=true;const c=new SessionContinuity((r,status)=>{if(!live)return;const task=r?.plan.tasks[r.index];if(!r||task?.kind!=="workspace"||task.contentId!==problemId){setState(null);return;}setState({id:r.id,status,linked:r.tasks[r.index].attemptId===attemptId||r.tasks[r.index].status==="finished"});});host.current=c;
    void c.load(false,id).then(r=>{if(live&&r?.plan.tasks[r.index].kind==="workspace"&&r.plan.tasks[r.index].contentId===problemId)c.change(r=>linkWorkspace(r,attemptId,new Date().toISOString()));});
    return()=>{live=false;host.current=null;void c.dispose();};
  },[problemId,attemptId]);
  if(!state)return null;
  return <section className="panel session-handoff" aria-label="Learning session"><p>You are working on your session’s Problem Workspace. Your source and assistance history remain in this attempt.</p><p role="status">{state.status}</p><button disabled={!state.linked} onClick={async()=>{await continuity.flush();host.current?.change(r=>finishTask(r,new Date().toISOString()));await host.current?.flush();router.push(`/session?id=${encodeURIComponent(state.id)}`);}}>Finish workspace task and return to session</button><p className="note">Returning finishes this task; it does not claim that your program passes both checks.</p></section>;
}
