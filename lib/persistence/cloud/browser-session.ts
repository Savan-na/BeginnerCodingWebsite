import { cloudConfig } from "./config";
import { CloudIdentityController } from "./identity";
import { DurableSync } from "./sync-engine";
import {openSyncStore} from "./sync-store";
import type {SyncRemote} from "../../contracts/sync";
import {clearDeviceLearning} from "./device-delete";
import {openAttemptStore} from "../indexeddb-attempt-store";
import {makeLearnerExport} from "./learner-export";
import {learnerMemoryEntries,clearLearnerMemory} from "../learner-memory";
import {importDeviceHistory} from "./import-history";
import {cloudWriteSchema} from "../../contracts/sync";
import {writeKey} from "./sync-policy";
import type {CloudWrite} from "../../contracts/cloud";
import { openCloudOwnership } from "./ownership";
import {emptySync} from "./sync-policy";
import { sessionWrites,attemptWrites,assistanceWrites,sourceSnapshot,executionWrites,evidenceWrites } from "./project";
import type { CloudStatus,IdentityState } from "../../contracts/cloud";
import type { SessionRecord } from "../../contracts/session";
import type { LocalAttemptRecord } from "../../contracts/local-attempt";
import type { ProblemDefinition } from "../../../content/schema/problem";
import type { ProblemAssessment } from "../../contracts/assessment";
import type { AttemptClassification } from "../../contracts/attempt-classification";
import type { ExecutionResult } from "../../contracts/runtime";
import type { LearningEvidence } from "../../contracts/learning-evidence";

export interface CloudView {identity:IdentityState;status:CloudStatus;configured:boolean}
let view:CloudView={identity:{kind:"local-only",user:null},status:"local-only",configured:false};
const listeners=new Set<(v:CloudView)=>void>();
let identity:CloudIdentityController|null=null,coordinator:DurableSync|null=null;
let syncStore:Awaited<ReturnType<typeof openSyncStore>>|null=null,remote:SyncRemote|null=null;
let deleting=false;
export const deletionTabId=crypto.randomUUID();
const volatileRecords=new Map<string,CloudWrite>();
let volatileBytes=0;
function captureRecords(rows:readonly CloudWrite[]){for(const raw of rows){const r=cloudWriteSchema.parse(raw),key=writeKey(r),previous=volatileRecords.get(key),nextBytes=volatileBytes+new TextEncoder().encode(JSON.stringify(r)).length-(previous?new TextEncoder().encode(JSON.stringify(previous)).length:0);if((!previous&&volatileRecords.size>=4000)||nextBytes>24*1024*1024)throw Error("Visit history bound reached; previous records kept");volatileRecords.set(key,structuredClone(r));volatileBytes=nextBytes;}return coordinator?.capture(rows);}
const localRemote:SyncRemote={generation:async()=>{throw Error("Not configured");},write:async()=>{throw Error("Not configured");},readAll:async()=>{throw Error("Not configured");},deleteAll:async()=>{throw Error("Not configured");}};
const syncProject=()=>configured()?.url??"local";
async function syncExclusive<T>(work:()=>Promise<T>){return navigator.locks?navigator.locks.request("learning-sync-and-delete",work):work();}
let opening:Promise<void>|null=null,session:SessionRecord|null=null,linked:SessionRecord|null=null;
const attempts=new Map<string,{record:LocalAttemptRecord;problem:ProblemDefinition}>();
const findings=new Map<string,{assessment:ProblemAssessment|null;classification:AttemptClassification|null}>();
let pending:Promise<void>=Promise.resolve();
/**
 * A guest cloud identity is created only after the first real learning action in this browser: an answer,
 * a finished task, a Run, help, or recorded evidence. Merely opening a page creates no account, which keeps
 * Supabase's per-network anonymous sign-up limit for people who actually practise (PROMPTS 78).
 */
let acted=false;
const learned=(record:SessionRecord)=>record.events.some(e=>e.type==="interaction_answered"||e.type==="interaction_finished"||e.type==="workspace_attempt_linked");
const publish=()=>listeners.forEach(f=>f(structuredClone(view)));
export function observeCloud(f:(v:CloudView)=>void){listeners.add(f);f(structuredClone(view));return()=>{listeners.delete(f);};}
const configured=()=>cloudConfig(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
export function startCloud(){
  if(opening)return opening;
  opening=(async()=>{
    const config=configured();
    syncStore=await openSyncStore(config?.url??"local");
    const interrupted=(await syncStore.read()).deletion;
    if(interrupted&&!interrupted.deviceCleared){
      await syncExclusive(async()=>{await clearDeviceLearning();await syncStore!.change(s=>{if(s.deletion?.id===interrupted.id){s.deletion.deviceCleared=true;if(!s.deletion.owner)s.deletion.state="synced";}return s;});});
      clearLearnerMemory();window.location.replace("/data?learning-data="+(interrupted.owner?"pending-cloud":"device-deleted"));return;
    }
    if(!config){coordinator=new DurableSync(syncStore,localRemote,async()=>({kind:"local-only",user:null}),async()=>false,status=>{view={...view,status};publish();},syncExclusive);await coordinator.init();publish();return;}
    view={...view,configured:true};publish();
    const {createBrowserSupabase,authPort,supabaseSync}=await import("./supabase-adapter");
    const client=createBrowserSupabase(config),marker=`learning-cloud-owner:${config.url}`;
    const ownership=await openCloudOwnership(config.url);
    identity=new CloudIdentityController(authPort(client),ownership,()=>navigator.onLine,async work=>navigator.locks?await navigator.locks.request(marker,work):await work());
    remote=supabaseSync(client);
    coordinator=new DurableSync(syncStore,remote,()=>identity!.ensure(acted),ownership.claim,status=>{view={...view,status,identity:identity!.current()};publish();},syncExclusive);
    await coordinator.init();
    // Import earlier unowned local-only queue records without changing their IDs.
    for(const state of await syncStore.all())for(const item of Object.values(state.items))if(item.owner===null)void captureRecords([item.write]);
    const ensure=async()=>{view={...view,identity:await identity!.ensure(acted)};publish();};
    void ensure();
    client.auth.onAuthStateChange((event)=>{if(event==="SIGNED_OUT"){view={...view,identity:{kind:"lost",user:null},status:"local-only"};publish();}else if(event==="SIGNED_IN"||event==="USER_UPDATED"||event==="TOKEN_REFRESHED")setTimeout(()=>{void ensure();},0);});
    // Versioned current-session import, never overwrites local storage.
    const {openSessionStore}=await import("../session-store");
    let store:Awaited<ReturnType<typeof openSessionStore>>|null=null;
    try{store=await openSessionStore();const current=await store.read();if(current)cloudSessionChanged(current);}catch{/* Local learning still works. */}finally{store?.close();}
    if(session)void captureRecords(sessionWrites(session));
    for(const {record,problem} of attempts.values())void captureRecords(attemptWrites(record,problem,sessionFor(record.attemptId)));
    const {openLearningEvidenceStore}=await import("../learning-evidence-store");
    let ledger:Awaited<ReturnType<typeof openLearningEvidenceStore>>|null=null;
    try{ledger=await openLearningEvidenceStore();const all=(await ledger.read()).rows,rows=all.filter(r=>r.sessionId===session?.id&&!r.attemptId);if(rows.length)void captureRecords(evidenceWrites(rows,all));}catch{/* Incompatible records are preserved. */}finally{ledger?.close();}
    void coordinator.flush();
    const device=await openAttemptStore().catch(()=>null);
    try{if(device?.lifecycle)void captureRecords(await importDeviceHistory(await device.lifecycle.entries()));}finally{device?.close();}
    window.addEventListener("online",()=>{void coordinator?.flush();});
    // Bounded polling, persisted per-item exponential backoff, no timer/typing events.
    window.setInterval(()=>{if(navigator.onLine&&!deleting)void coordinator?.flush();},30000);
  })().catch(async()=>{view={...view,identity:{kind:"unavailable",user:null},status:"local-only"};coordinator=null;if(syncStore){try{const fallback=new DurableSync(syncStore,localRemote,async()=>({kind:"unavailable",user:null}),async()=>false,status=>{view={...view,status};publish();},syncExclusive);await fallback.init();coordinator=fallback;}catch{/* Unsupported sync metadata is kept; learning and memory export remain available. */}}publish();});
  return opening;
}
const sessionFor=(attemptId:string)=>{const s=linked??session;return s?.tasks.some(t=>t.attemptId===attemptId)||s?.challenge?.attemptId===attemptId?s.id:null;};
/** The session's newest state in this visit, used only to link attempts to it; it is queued for upload once saved (cloudSessionChanged). */
export function cloudSessionLinked(record:SessionRecord){if(deleting)return;linked=structuredClone(record);}
function observe(work:()=>Promise<void>|void){if(deleting)return;pending=pending.then(async()=>{await startCloud();if(deleting)return;await work();void coordinator?.flush();}).catch(()=>{view={...view,status:"failed-retryable"};publish();});}
export function cloudSessionChanged(record:SessionRecord){if(deleting)return;if(learned(record))acted=true;session=structuredClone(record);if(!linked||linked.id!==record.id||linked.revision<=record.revision)linked=structuredClone(record);observe(()=>{
  captureRecords(sessionWrites(record));for(const {record:r,problem} of attempts.values())if(sessionFor(r.attemptId)){const f=findings.get(r.attemptId);captureRecords(attemptWrites(r,problem,sessionFor(r.attemptId),f?.assessment,f?.classification));}
});}
export function cloudAttemptOpened(record:LocalAttemptRecord,problem:ProblemDefinition){if(deleting)return;attempts.set(record.attemptId,{record:structuredClone(record),problem});observe(()=>{void captureRecords(attemptWrites(record,problem,sessionFor(record.attemptId)));});}
export function cloudAssistance(record:LocalAttemptRecord,problem:ProblemDefinition){acted=true;cloudAttemptOpened(record,problem);observe(async()=>{captureRecords([await sourceSnapshot(record,record.source,"hint-or-code-reveal",record.updatedAt,sessionFor(record.attemptId)),...await assistanceWrites(record,sessionFor(record.attemptId))]);});}
export function cloudRunStarted(record:LocalAttemptRecord,problem:ProblemDefinition,source:string,mode:string){acted=true;cloudAttemptOpened(record,problem);observe(async()=>{captureRecords([await sourceSnapshot(record,source,mode==="trace"?"debug":"run",new Date().toISOString(),sessionFor(record.attemptId))]);});}
export function cloudRuntimeFindings(record:LocalAttemptRecord,problem:ProblemDefinition,result:ExecutionResult,assessment:ProblemAssessment|null,classification:AttemptClassification|null,durationMs:number|null=null){if(deleting)return;acted=true;attempts.set(record.attemptId,{record:structuredClone(record),problem});findings.set(record.attemptId,{assessment:structuredClone(assessment),classification:structuredClone(classification)});observe(async()=>{void captureRecords([...attemptWrites(record,problem,sessionFor(record.attemptId),assessment,classification),...await executionWrites(record,result,new Date().toISOString(),sessionFor(record.attemptId),assessment,durationMs)]);});}
export function cloudWorkspaceCompletion(record:LocalAttemptRecord,assessment:ProblemAssessment|null,classification:AttemptClassification|null){if(deleting)return;acted=true;const p=attempts.get(record.attemptId)?.problem;if(!p)return;attempts.set(record.attemptId,{record:structuredClone(record),problem:p});findings.set(record.attemptId,{assessment:structuredClone(assessment),classification:structuredClone(classification)});observe(async()=>{void captureRecords([...attemptWrites(record,p,sessionFor(record.attemptId),assessment,classification),await sourceSnapshot(record,record.source,"completion",new Date().toISOString(),sessionFor(record.attemptId))]);});}
export function cloudLearningEvidence(rows:readonly LearningEvidence[]){if(rows.length)acted=true;observe(()=>{const eligible=rows.filter(r=>r.sessionId===session?.id&&(!r.attemptId||attempts.has(r.attemptId)));captureRecords(evidenceWrites(eligible,rows));});}
export async function retryCloud(){if(!coordinator||(configured()&&(!identity||view.identity.kind==="unavailable")))opening=null;await startCloud();if(identity){view={...view,identity:await identity.ensure()};publish();}await coordinator?.flush(true);}
export async function requestCloudEmail(email:string,recovery:boolean){if(!identity)throw Error("Cloud unavailable");if(!recovery&&identity.current().kind==="waiting"){acted=true;view={...view,identity:await identity.ensure(true)};publish();}if(recovery)await identity.requestRecovery(email);else await identity.requestLink(email);}
export async function confirmCloudEmail(email:string,token:string,recovery:boolean){if(!identity)throw Error("Cloud unavailable");const next=recovery?await identity.confirmRecovery(email,token):await identity.confirmLink(email,token);view={...view,identity:next};publish();await coordinator?.flush();}
export async function exportLearningData(){
  await startCloud();await pending;await coordinator?.flush();
  const store=await openAttemptStore().catch(()=>null);let entries:Array<{key:IDBValidKey;value:unknown}>;
  let available=false,unverifiedSync=false;
  try{entries=await store?.lifecycle?.entries()??[];available=!!store;}catch{entries=[];}finally{store?.close();}
  const queue=await syncStore?.read().catch(()=>{unverifiedSync=true;return null;})??null;let cloud:"included"|"unavailable"|"not-configured"|"identity-unavailable"=configured()?"identity-unavailable":"not-configured",rows:Awaited<ReturnType<SyncRemote["readAll"]>>=[];
  const user=identity?.current();
  if(user?.kind==="ready"&&remote){try{const before=await remote.generation(user.user.id);rows=await remote.readAll(user.user.id);if(before!==await remote.generation(user.user.id))throw Error("Cloud changed during export");cloud="included";}catch{rows=[];cloud="unavailable";}}
  // Include eligible pending copies from a previously unconfigured visit without exporting association/auth metadata.
  const extra=(await syncStore?.all().catch(()=>{unverifiedSync=true;return [];})??[]).flatMap(s=>Object.values(s.items).filter(i=>!i.owner).map(i=>i.write));
  if(unverifiedSync)entries.push({key:"unsupported-sync-container",value:null});
  return makeLearnerExport(entries,learnerMemoryEntries(),queue,[...rows,...extra],user?.kind==="ready"?user.user:null,cloud,available,new Date().toISOString(),[...volatileRecords.values()]);
}
export async function deleteLearningData(){
  await startCloud();if(!syncStore)throw Error("Local deletion storage unavailable; nothing reported deleted");
  deleting=true;await coordinator?.quiesce();await pending;
  const remembered=identity?.current();let owner=remembered?.kind==="ready"?remembered.user.id:null;
  if(!owner&&configured()){const ownership=await openCloudOwnership(syncProject());try{const previous=await ownership.read();if(previous&&previous!=="creation-pending")owner=previous;}finally{ownership.close();}}
  await syncExclusive(async()=>{const existing=(await syncStore!.read().catch(()=>null))?.deletion;if(!existing||existing.deviceCleared)await syncStore!.deleteLocal(owner,crypto.randomUUID(),new Date().toISOString());await clearDeviceLearning();await syncStore!.change(s=>{if(s.deletion){s.deletion.deviceCleared=true;if(!s.deletion.owner)s.deletion.state="synced";}return s;});});
  session=null;linked=null;attempts.clear();findings.clear();volatileRecords.clear();volatileBytes=0;clearLearnerMemory();
  const channel=typeof BroadcastChannel!=="undefined"?new BroadcastChannel("learning-data-deleted"):null;channel?.postMessage({type:"deleted",origin:deletionTabId});channel?.close();
  coordinator?.resume();await coordinator?.flush(true);
  const deletion=(await syncStore.read()).deletion;
  return deletion&&deletion.state!=="synced"?"pending-cloud":owner?"deleted":"device-deleted";
}
export async function learningDeletionStatus(){await startCloud();return (await syncStore?.read())?.deletion?.state??null;}
/** Account removal follows successful cloud learning deletion. It cannot run
 * offline or for an unlinked guest, and never accepts a caller-supplied UID. */
export async function deleteLinkedAccount():Promise<"deleted"|"pending-cloud">{
  await startCloud();const config=configured(),current=identity?.current();
  if(!config||current?.kind!=="ready"||current.user.anonymous)throw Error("Linked account unavailable");
  const outcome=await deleteLearningData();
  if(outcome!=="deleted")return "pending-cloud";
  const {createBrowserSupabase}=await import("./supabase-adapter"),client=createBrowserSupabase(config);
  const {data,error}=await client.auth.getSession();
  if(error||!data.session||data.session.user.id!==current.user.id)throw Error("Account identity changed");
  const response=await fetch("/api/account/delete",{method:"POST",headers:{Authorization:`Bearer ${data.session.access_token}`},cache:"no-store"});
  if(!response.ok)throw Error("Account deletion unavailable");
  const ownership=await openCloudOwnership(config.url);
  try{await ownership.forget(current.user.id);}finally{ownership.close();}
  await syncStore?.change(()=>emptySync(crypto.randomUUID()));
  await client.auth.signOut({scope:"local"});
  return "deleted";
}
/** The existing device-only deletion must also discard device outbound copies, without deleting cloud history. */
export async function discardDeviceOutbound(){
  if(typeof window==="undefined")return;
  await startCloud();await pending;
  if(!syncStore)throw Error("Pending device records could not be removed safely");
  await syncExclusive(async()=>{const epoch=crypto.randomUUID();await syncStore!.change(s=>({...s,epoch,items:{}}));});
  await coordinator?.init();
  volatileRecords.clear();
  volatileBytes=0;
}
