import {validateM12Bundle} from "../../../content/m12-bundle";
import {validateSession} from "../../session/state";
import {validateLedger} from "../learning-evidence-store";
import {validateLocalAttempt} from "../local-attempt-schema";
import {validateHistory} from "../local-lifecycle-policy";
import {sessionWrites,attemptWrites,assistanceWrites,sourceSnapshot,evidenceWrites} from "./project";
import type {CloudWrite} from "../../contracts/cloud";
/** Versioned import at one meaningful migration boundary. Local records and IDs stay intact. */
export async function importDeviceHistory(entries:readonly {key:IDBValidKey;value:unknown}[]):Promise<CloudWrite[]> {
  const rows:CloudWrite[]=[],sessions=[];const bundle=validateM12Bundle();
  for(const e of entries)if(typeof e.key==="string"&&e.key.startsWith("session:")&&e.key!=="session:active"){try{const s=validateSession(e.value);sessions.push(s);rows.push(...sessionWrites(s));}catch{/* Unsupported history remains local/export reports it. */}}
  for(const e of entries)for(const p of bundle.problems){const current=validateLocalAttempt(e.value,p),ended=typeof e.key==="string"&&e.key.startsWith("history:")?validateHistory(e.value,p):null;const r=current.kind==="compatible"&&e.key===p.id?current.record:ended?.record;if(!r)continue;
    const session=sessions.find(s=>s.tasks.some(t=>t.attemptId===r.attemptId))?.id??null;
    const attemptRows=attemptWrites(r,p,session),snapshot=await sourceSnapshot(r,r.source,"versioned-device-import",r.updatedAt,session);
    if(ended?.finding){const f=ended.finding;attemptRows[0].record.payload.final={functional:f.functionalStatus,concept:f.conceptStatus,assessmentPolicy:f.assessmentPolicyVersion,sourceRevision:r.sourceRevision,sourceSnapshotId:snapshot.record.id,runId:f.runId,historical:true,capturedAt:f.capturedAt};attemptRows[0].record.payload.completion={status:f.completionKind,policyVersion:f.classificationPolicyVersion,revealingRequestCount:f.revealingRequestCount};}
    rows.push(...attemptRows,...await assistanceWrites(r,session));
    // One current/closed snapshot on migration, not a stream of draft edits.
    rows.push(snapshot);
    if(ended){for(const reset of ended.resets)rows.push(await sourceSnapshot(reset.record,reset.record.source,"import-pre-reset",reset.occurredAt,session));}
    break;
  }
  const ledger=entries.find(e=>e.key==="learning:evidence:v1");if(ledger){try{const all=validateLedger(ledger.value).rows;rows.push(...evidenceWrites(all));}catch{/* Unsupported ledger is never reinterpreted. */}}
  return rows;
}
