"use client";
import { useEffect,useState } from "react";
import type { SessionRecord } from "../../lib/contracts/session";
import { sessionSummary } from "../../lib/evidence/session-summary";
import { sessionObservations } from "../../lib/evidence/learning-observations";
import { openLearningEvidenceStore } from "../../lib/persistence/learning-evidence-store";
import { appendObservations } from "../../lib/evidence/learning-state";
import { pendingEvidence,clearPendingEvidence } from "./pending-evidence";
const labels={"no-evidence":"Needs another example",exploring:"Exploring",developing:"Developing",reliable:"Reliable",independent:"Independent"};
export function LearningSummary({session}:{session:SessionRecord}) {
  const [summary,setSummary]=useState<ReturnType<typeof sessionSummary>|null>(null),[status,setStatus]=useState("Opening your learning evidence…");
  useEffect(()=>{let live=true;void(async()=>{let store:Awaited<ReturnType<typeof openLearningEvidenceStore>>|null=null;try{store=await openLearningEvidenceStore();const ledger=await store.append(session.id,[...pendingEvidence(session.id),...sessionObservations(session)]);clearPendingEvidence(session.id);if(live){setSummary(sessionSummary(session,ledger.rows));setStatus("Learning evidence saved on this device.");}}catch{if(live){if(!store){const current=appendObservations(pendingEvidence(session.id),sessionObservations(session));setSummary({...sessionSummary(session,current),next:null});setStatus("Learning evidence is in this visit only. Local saving is unavailable; refresh will not retain these findings.");}else setStatus("Learning evidence is unavailable or incompatible. Your saved records have not been replaced.");}}finally{store?.close();}})();return()=>{live=false;};},[session]);
  return <section aria-label="Learning summary" data-testid="learning-summary"><h3>What you can do now</h3><p role="status">{status}</p>{summary&&<>
    {summary.insufficient?<p>Needs another example. There are not enough recorded findings to describe a capability yet.</p>:<ul>{summary.capabilities.map(c=><li key={`${c.audit.skillId}:${c.dimension}`}><span>{c.title} <span className="note">({c.dimension==="debugging/transfer"?"Debugging / Transfer":c.dimension[0].toUpperCase()+c.dimension.slice(1)})</span></span> — <strong>{labels[c.audit.state]}</strong>{c.audit.needsReview&&<span> · Try another example to check this.</span>}{c.audit.temporarySupport&&<span> Try one more example with the structure visible.</span>}</li>)}</ul>}
    <p>{summary.assisted?"You used step-by-step code support here. Try the same idea in a new context.":"No code-revealing help was recorded for these findings."}</p>
    {summary.hasTransfer&&<p>You rebuilt the same idea successfully in a different context without code-revealing help.</p>}
    {summary.next&&session.plan.policyVersion!=="session-orchestration-v3"&&<><h3>What to try next</h3><p>{summary.next.title}. This starts a new practice that ends with a matching program to write.</p><button data-testid="summary-next-action" onClick={()=>window.location.assign(`/session?new=1&from=${encodeURIComponent(session.id)}`)}>Start the recommended practice</button></>}
  </>}</section>;
}
