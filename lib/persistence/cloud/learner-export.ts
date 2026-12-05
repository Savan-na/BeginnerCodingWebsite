import {z} from "zod";
import {validateM12Bundle} from "../../../content/m12-bundle";
import {validateCodeArrangeActivities} from "../../../content/interactions/code-arrange";
import {validateSession} from "../../session/state";
import {validateLedger} from "../learning-evidence-store";
import {validateLocalAttempt} from "../local-attempt-schema";
import {validateMetadata,validateHistory} from "../local-lifecycle-policy";
import {validateLabRecord} from "../code-arrange-store";
import {PRACTICE_KEY,practiceRecordSchema} from "../practice-store";
import {REVIEW_KEY,reviewRecordSchema} from "../../report/review-record";
import {deriveEvidence} from "../../evidence/learning-state";
import {cloudWriteSchema,type SyncState} from "../../contracts/sync";
import type {CloudWrite,CloudIdentity} from "../../contracts/cloud";
import {canonical,reconcile,writeKey} from "./sync-policy";
const kinds=["session","attempt","attempt-history","attempt-metadata","lab","evidence-ledger","practice-completion","practice-review"] as const;
function privateKeys(value:unknown):boolean {if(!value||typeof value!=="object")return false;return Object.entries(value).some(([k,v])=>/^(access_token|refresh_token|service_role|auth_token|database_password|jwt_secret|trace)$/i.test(k)||privateKeys(v));}
function localKind(key:string,value:unknown):typeof kinds[number]|null {
  if(privateKeys(value))return null;
  try {if(key.startsWith("session:")&&key!=="session:active"){validateSession(value);return "session";}
    if(key==="learning:evidence:v1"){validateLedger(value);return "evidence-ledger";}
    if(key===PRACTICE_KEY){practiceRecordSchema.parse(value);return "practice-completion";}
    if(key===REVIEW_KEY){reviewRecordSchema.parse(value);return "practice-review";}
    if(key.startsWith("lab:")||key.startsWith("sessionLab:")){const d=validateCodeArrangeActivities().find(d=>d.contentId===(value as {contentId?:string})?.contentId);if(d){validateLabRecord(value,d);return "lab";}return null;}
    for(const p of validateM12Bundle().problems){const current=validateLocalAttempt(value,p);if(current.kind==="compatible"&&key===p.id)return "attempt";
      if(key.startsWith("history:")&&validateHistory(value,p))return "attempt-history";
      const header=value as {attemptId?:string};if(key.startsWith("metadata:")&&header?.attemptId&&validateMetadata(value,{attemptId:header.attemptId,problemId:p.id,contentVersion:p.version},p))return "attempt-metadata";
    }
  }catch{/* Unknown versions kept in storage; never serialized as trusted records. */}return null;
}
export const learnerExportSchema=z.strictObject({exportVersion:z.literal(1),policyVersion:z.literal("unified-learner-export-v1"),exportedAt:z.string().datetime(),identity:z.strictObject({id:z.string().uuid(),anonymous:z.boolean()}).nullable(),scope:z.strictObject({localStorage:z.boolean(),memory:z.boolean(),cloud:z.enum(["included","unavailable","not-configured","identity-unavailable"]),unsupportedLocalRecords:z.number().int().nonnegative(),conflicts:z.number().int().nonnegative()}),local:z.array(z.strictObject({key:z.string(),kind:z.enum(kinds),storage:z.enum(["device","memory"]),value:z.unknown()})).superRefine((rows,ctx)=>{for(const r of rows)if(localKind(r.key,r.value)!==r.kind)ctx.addIssue({code:"custom",message:"Unsupported local export record"});}),cloudRecords:z.array(cloudWriteSchema),pendingRecords:z.array(cloudWriteSchema),conflictingRecords:z.array(cloudWriteSchema),memoryRecords:z.array(cloudWriteSchema),derivedStates:z.array(z.unknown())}).superRefine((v,ctx)=>{if(privateKeys(v))ctx.addIssue({code:"custom",message:"Private credentials or raw traces are not exportable"});});
export function makeLearnerExport(entries:readonly {key:IDBValidKey;value:unknown}[],memory:readonly {key:string;value:unknown}[],queue:SyncState|null,remote:readonly CloudWrite[],identity:CloudIdentity|null,cloud:"included"|"unavailable"|"not-configured"|"identity-unavailable",available:boolean,now:string,volatile:readonly CloudWrite[]=[]){
  const local:z.infer<typeof learnerExportSchema>["local"]=[];let unsupported=0;
  for(const [rows,storage] of [[entries,"device"],[memory,"memory"]] as const){for(const entry of rows){if(typeof entry.key!=="string") {unsupported++;continue;}if(entry.key.startsWith("cloud:")||entry.key==="session:active")continue;const kind=localKind(entry.key,entry.value);if(!kind){unsupported++;continue;}if(!local.some(r=>r.key===entry.key&&canonical(r.value)===canonical(entry.value)))local.push({key:entry.key,kind,storage,value:structuredClone(entry.value)});}}
  const records=new Map<string,CloudWrite>(),pending:CloudWrite[]=[],conflicts:CloudWrite[]=[];
  for(const r of remote){cloudWriteSchema.parse(r);const existing=records.get(writeKey(r));if(!existing)records.set(writeKey(r),structuredClone(r));else{const outcome=reconcile(r,existing);if(outcome==="local-newer")records.set(writeKey(r),structuredClone(r));else if(outcome==="version-conflict")conflicts.push(structuredClone(r));}}
  for(const item of Object.values(queue?.items??{})){
    if(item.owner&&identity&&item.owner!==identity.id)continue;
    const row=item.write,old=records.get(writeKey(row));if(item.state!=="synced")pending.push(structuredClone(row));
    if(!old)records.set(writeKey(row),structuredClone(row));else{const outcome=reconcile(row,old);if(outcome==="local-newer")records.set(writeKey(row),structuredClone(row));else if(outcome==="version-conflict")conflicts.push(structuredClone(row));}
    conflicts.push(...structuredClone(item.conflicts));
  }
  const ledger=local.filter(r=>r.kind==="evidence-ledger").flatMap(r=>validateLedger(r.value).rows);
  const unique=[...new Map(ledger.map(r=>[r.id,r])).values()];const states=[...new Set(unique.map(r=>`${r.skillId}:${r.dimension}`))].map(pair=>{const row=unique.find(r=>`${r.skillId}:${r.dimension}`===pair)!;return deriveEvidence(unique,row.skillId,row.dimension);});
  const memoryRecords=volatile.filter(r=>!records.has(writeKey(r))||reconcile(r,records.get(writeKey(r))!)!=="identical");
  return learnerExportSchema.parse({exportVersion:1,policyVersion:"unified-learner-export-v1",exportedAt:now,identity,scope:{localStorage:available,memory:memory.length>0||memoryRecords.length>0,cloud,unsupportedLocalRecords:unsupported,conflicts:conflicts.length},local,cloudRecords:[...records.values()],pendingRecords:pending,conflictingRecords:conflicts,memoryRecords,derivedStates:states});
}
