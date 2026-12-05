import { cloudWriteSchema,syncStateSchema,SYNC_POLICY,type SyncState,type ReconcileOutcome } from "../../contracts/sync";
import type { CloudWrite } from "../../contracts/cloud";
export const writeKey=(w:CloudWrite)=>`${w.table}:${w.record.id}`;
export const mutable=(w:CloudWrite)=>["sessions","attempts","skill_states"].includes(w.table);
export function canonical(value:unknown):string {if(Array.isArray(value))return `[${value.map(canonical).join(",")}]`;if(value&&typeof value==="object")return `{${Object.entries(value).sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>`${JSON.stringify(k)}:${canonical(v)}`).join(",")}}`;return JSON.stringify(value)??"null";}
export function reconcile(local:CloudWrite,remote:CloudWrite):ReconcileOutcome {
  cloudWriteSchema.parse(local);cloudWriteSchema.parse(remote);
  if(writeKey(local)!==writeKey(remote)||local.record.content_version!==remote.record.content_version||local.record.policy_version!==remote.record.policy_version)return "version-conflict";
  if(canonical(local)===canonical(remote))return "identical";
  if(local.table==="code_snapshots"&&local.record.attempt_id===remote.record.attempt_id&&local.record.payload.source===remote.record.payload.source&&local.record.payload.sourceHash===remote.record.payload.sourceHash)return "identical";
  if(!mutable(local))return "version-conflict";
  const l=local.record.payload,r=remote.record.payload;
  const revision=local.table==="sessions"?"revision":local.table==="attempts"?"sourceRevision":null;
  if(revision){if(typeof l[revision]!=="number"||typeof r[revision]!=="number")return "version-conflict";if(l[revision]!==r[revision])return (l[revision] as number)>(r[revision] as number)?"local-newer":"remote-newer";}
  if(local.table==="attempts"){
    const base=(p:Record<string,unknown>)=>Object.fromEntries(Object.entries(p).filter(([k])=>k!=="final"&&k!=="completion"));
    if(canonical(base(l))===canonical(base(r))){
      if(!r.final&&l.final)return "local-newer";if(!l.final&&r.final)return "remote-newer";
      if(canonical(l.final)===canonical(r.final)){if(!r.completion&&l.completion)return "local-newer";if(!l.completion&&r.completion)return "remote-newer";}
    }
  }
  if(local.table==="skill_states"&&Date.parse(local.record.occurred_at)!==Date.parse(remote.record.occurred_at))return Date.parse(local.record.occurred_at)>Date.parse(remote.record.occurred_at)?"local-newer":"remote-newer";
  return "version-conflict";
}
export const emptySync=(epoch:string):SyncState=>syncStateSchema.parse({schemaVersion:1,policyVersion:SYNC_POLICY,epoch,items:{},deletion:null});
/** Pure, loss-preserving enqueue. Epoch guards invalidate writers that predate deletion. */
export function enqueue(input:SyncState,epoch:string,rows:readonly CloudWrite[]):SyncState {
  const next=structuredClone(syncStateSchema.parse(input));if(next.epoch!==epoch)throw Error("Learning data deletion takes precedence; reload before saving new records");
  for(const row of rows){const safe=cloudWriteSchema.parse(row),key=writeKey(safe),old=next.items[key];
    if(old){const decision=reconcile(safe,old.write);if(decision==="identical"||decision==="remote-newer")continue;
      if(decision==="version-conflict"){old.state="blocked";old.reason="version-conflict";if(!old.conflicts.some(v=>canonical(v)===canonical(safe)))old.conflicts.push(safe);continue;}
      if(old.state==="blocked") {if(!old.conflicts.some(v=>canonical(v)===canonical(safe)))old.conflicts.push(safe);continue;}
    }
    next.items[key]={write:safe,owner:old?.owner??null,remoteGeneration:old?.remoteGeneration??null,state:"pending",attempts:0,nextAt:0,reason:"none",conflicts:[]};
  }return syncStateSchema.parse(next);
}
export const backoff=(attempt:number)=>Math.min(300000,1000*2**Math.min(9,Math.max(0,attempt-1)));
export function uploadOrder(rows:readonly QueueItemLike[]){return [...rows].sort((a,b)=>rank(a.write)-rank(b.write)||writeKey(a.write).localeCompare(writeKey(b.write)));}
interface QueueItemLike {write:CloudWrite}
const rank=(w:CloudWrite)=>w.table==="sessions"?0:w.table==="attempts"?1:w.table==="code_snapshots"?2:w.table==="execution_runs"?4:3;
