"use client";
import { useEffect,useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { observeCloud,startCloud,retryCloud,requestCloudEmail,confirmCloudEmail,type CloudView } from "../../lib/persistence/cloud/browser-session";
import {LearnerDataControls} from "./learner-data-controls";
import { FEEDBACK_URL } from "../../lib/presentation/site-links";
const feedback=<a href={FEEDBACK_URL} target="_blank" rel="noopener noreferrer" data-testid="feedback-link">Feedback<span className="sr-only"> (opens a Google Form in a new tab)</span></a>;
export function CloudAccount(){
  // Home and Your data share the card layout for the full controls.
  const pathname=usePathname(),homepage=pathname==="/data",full=homepage;
  const [state,setState]=useState<CloudView>({identity:{kind:"local-only",user:null},status:"local-only",configured:false});
  const [open,setOpen]=useState(false),[email,setEmail]=useState(""),[token,setToken]=useState(""),[sent,setSent]=useState(false),[busy,setBusy]=useState(false),[notice,setNotice]=useState(""),[existing,setExisting]=useState(false);
  useEffect(()=>{const off=observeCloud(setState);void startCloud();return off;},[]);
  const recovery=state.identity.kind==="lost"||existing;
  const message=state.status==="synced"?"Saved to cloud for this identity.":state.status==="pending-cloud"?"Saving to cloud…":state.status==="failed-retryable"?"Cloud save unavailable. Your local learning is kept.":state.identity.kind==="ready"?"Cloud account connected. New learning saves on this device and syncs when available.":state.identity.kind==="waiting"?"Saved on this device. Cloud saving starts after your first answer.":"Learning continues on this device. Cloud saving is unavailable.";
  const act=async()=>{setBusy(true);try{if(sent){await confirmCloudEmail(email,token,recovery);setNotice("Account verified. Learning data stays private to your identity.");setOpen(false);setSent(false);}else{await requestCloudEmail(email,recovery);setSent(true);setNotice("Check your email for a confirmation link. Open it in this browser. If the email also contains a code, you can enter it here.");}}catch(error){const detail=error instanceof Error&&(/^(This test project can email only|The test project's email limit was reached)/).test(error.message)?` ${error.message}`:"";setNotice(`Account verification is unavailable.${detail} Your learning is kept on this device; retry when available.`);}finally{setBusy(false);}};
  // Decision 0006 D1: data controls live on Home and Your data; other pages show status and a link.
  if(!full)return <footer className="site-footer" aria-label="Account and cloud saving" data-testid="cloud-account"><p role="status" data-testid="cloud-save-status">{message}</p><LearnerDataControls compact/><Link href="/data">Your data</Link>{feedback}</footer>;
  return <footer className={homepage?"learning-page homepage-data-card":"learning-page"} aria-label="Account and cloud saving" data-testid="cloud-account">
    {homepage&&<h2>Your account and learning data</h2>}
    <p className="note">{state.configured?(homepage?"Start without an account. Your records are private. Link an email to recover them on another device.":"You can begin without creating an account. Learning records are private to your identity. Linking an email enables recovery across devices."):(homepage?"Start without an account. Your work stays on this device when local saving succeeds. Export or delete it below.":"You can begin without creating an account. Your work stays on this device when local saving succeeds.")}</p>
    <div className={homepage?"homepage-saving":"account-saving"}>
    {homepage&&<h3>Learning status</h3>}
    <p role="status" data-testid="cloud-save-status">{message}</p>
    {state.identity.kind==="ready"&&state.identity.user.anonymous&&<p className="note">Guest cloud saving is tied to this browser’s auth session. Link an email before moving devices or clearing browser data.</p>}
    {state.identity.kind==="ready"&&!state.identity.user.anonymous?<p>{state.status==="synced"?"Saved to your account":"Your email account is linked; check saving status above."}</p>:state.configured&&<>
      {recovery&&<p>Your earlier cloud identity is unavailable. Recover a linked account with its email. An unlinked guest cannot recover cloud records after its auth storage is lost; local learning still works.</p>}
      {(state.identity.kind==="ready"||state.identity.kind==="waiting"||recovery)&&<button onClick={()=>{setExisting(false);setOpen(v=>!v);setNotice("");setSent(false);}} aria-expanded={open}>{state.identity.kind==="lost"?"Recover linked account":"Save across devices"}</button>}
      {state.identity.kind==="ready"&&<button onClick={()=>{setExisting(true);setOpen(true);setSent(false);setNotice("Signing in does not transfer this visit’s guest records to another identity. Local learning is kept.");}}>Use an existing linked account</button>}
    </>}
    {state.configured&&state.status!=="synced"&&state.identity.kind!=="waiting"&&<button disabled={busy} onClick={()=>{setBusy(true);void retryCloud().finally(()=>setBusy(false));}}>Retry cloud saving</button>}
    {open&&<form onSubmit={e=>{e.preventDefault();void act();}}><label>Email <input type="email" required autoComplete="email" value={email} disabled={sent} onChange={e=>setEmail(e.target.value)}/></label>{sent&&<label>Verification code <input required autoComplete="one-time-code" value={token} onChange={e=>setToken(e.target.value)} /></label>}<button disabled={busy}>{sent?"Verify email":"Send confirmation email"}</button><button type="button" onClick={()=>setOpen(false)}>Keep learning without linking</button></form>}
    {notice&&<p role="status">{notice}</p>}
    </div><LearnerDataControls homepage={homepage}/>
    <p className="note">Something confusing or broken? {feedback}. Please don't include personal details or your code.</p>
  </footer>;
}
