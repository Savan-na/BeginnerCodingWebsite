import { cloudConfig } from "./config";
import { CloudIdentityController } from "./identity";
import { CloudCoordinator } from "./coordinator";
import { openCloudOwnership } from "./ownership";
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
let identity:CloudIdentityController|null=null,coordinator:CloudCoordinator|null=null;
let opening:Promise<void>|null=null,session:SessionRecord|null=null;
const attempts=new Map<string,{record:LocalAttemptRecord;problem:ProblemDefinition}>();
const findings=new Map<string,{assessment:ProblemAssessment|null;classification:AttemptClassification|null}>();
let pending:Promise<void>=Promise.resolve();
const publish=()=>listeners.forEach(f=>f(structuredClone(view)));
export function observeCloud(f:(v:CloudView)=>void){listeners.add(f);f(structuredClone(view));return()=>{listeners.delete(f);};}
const configured=()=>cloudConfig(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
export function startCloud(){
  if(opening)return opening;
  opening=(async()=>{
    const config=configured();if(!config){publish();return;}
    view={...view,configured:true};publish();
    const {createBrowserSupabase,authPort,supabaseStore}=await import("./supabase-adapter");
    const client=createBrowserSupabase(config),marker=`learning-cloud-owner:${config.url}`;
    const ownership=await openCloudOwnership(config.url);
    identity=new CloudIdentityController(authPort(client),ownership,()=>navigator.onLine,async work=>navigator.locks?await navigator.locks.request(marker,work):await work());
    coordinator=new CloudCoordinator(identity,supabaseStore(client),status=>{view={...view,status,identity:identity!.current()};publish();},ownership.claim);
    const ensure=async()=>{view={...view,identity:await identity!.ensure()};publish();};
    await ensure();
    client.auth.onAuthStateChange((event)=>{if(event==="SIGNED_OUT"){view={...view,identity:{kind:"lost",user:null},status:"local-only"};publish();}else if(event==="USER_UPDATED"||event==="TOKEN_REFRESHED")setTimeout(()=>{void ensure();},0);});
    // Versioned current-session import, never overwrites local storage.
    const {openSessionStore}=await import("../session-store");
    let store:Awaited<ReturnType<typeof openSessionStore>>|null=null;
    try{store=await openSessionStore();const current=await store.read();if(current)cloudSessionChanged(current);}catch{/* Local learning still works. */}finally{store?.close();}
    if(session)coordinator.capture(sessionWrites(session));
    for(const {record,problem} of attempts.values())coordinator.capture(attemptWrites(record,problem,sessionFor(record.attemptId)));
    const {openLearningEvidenceStore}=await import("../learning-evidence-store");
    let ledger:Awaited<ReturnType<typeof openLearningEvidenceStore>>|null=null;
    try{ledger=await openLearningEvidenceStore();const all=(await ledger.read()).rows,rows=all.filter(r=>r.sessionId===session?.id&&!r.attemptId);if(rows.length)coordinator.capture(evidenceWrites(rows,all));}catch{/* Incompatible records are preserved. */}finally{ledger?.close();}
  })().catch(()=>{view={...view,identity:{kind:"unavailable",user:null},status:"local-only"};publish();});
  return opening;
}
const sessionFor=(attemptId:string)=>session?.tasks.some(t=>t.attemptId===attemptId)?session.id:null;
function observe(work:()=>Promise<void>|void){if(!configured())return;pending=pending.then(async()=>{await startCloud();await work();}).catch(()=>{view={...view,status:"failed-retryable"};publish();});}
export function cloudSessionChanged(record:SessionRecord){if(!configured())return;session=structuredClone(record);observe(()=>{
  coordinator?.capture(sessionWrites(record));for(const {record:r,problem} of attempts.values())if(sessionFor(r.attemptId)){const f=findings.get(r.attemptId);coordinator?.capture(attemptWrites(r,problem,sessionFor(r.attemptId),f?.assessment,f?.classification));}
});}
export function cloudAttemptOpened(record:LocalAttemptRecord,problem:ProblemDefinition){if(!configured())return;attempts.set(record.attemptId,{record:structuredClone(record),problem});observe(()=>{coordinator?.capture(attemptWrites(record,problem,sessionFor(record.attemptId)));});}
export function cloudAssistance(record:LocalAttemptRecord,problem:ProblemDefinition){cloudAttemptOpened(record,problem);observe(async()=>{coordinator?.capture([await sourceSnapshot(record,record.source,"hint-or-code-reveal",record.updatedAt,sessionFor(record.attemptId)),...await assistanceWrites(record,sessionFor(record.attemptId))]);});}
export function cloudRunStarted(record:LocalAttemptRecord,problem:ProblemDefinition,source:string,mode:string){cloudAttemptOpened(record,problem);observe(async()=>{coordinator?.capture([await sourceSnapshot(record,source,mode==="trace"?"debug":"run",new Date().toISOString(),sessionFor(record.attemptId))]);});}
export function cloudRuntimeFindings(record:LocalAttemptRecord,problem:ProblemDefinition,result:ExecutionResult,assessment:ProblemAssessment|null,classification:AttemptClassification|null,durationMs:number|null=null){if(!configured())return;attempts.set(record.attemptId,{record:structuredClone(record),problem});findings.set(record.attemptId,{assessment:structuredClone(assessment),classification:structuredClone(classification)});observe(async()=>{coordinator?.capture([...attemptWrites(record,problem,sessionFor(record.attemptId),assessment,classification),...await executionWrites(record,result,new Date().toISOString(),sessionFor(record.attemptId),assessment,durationMs)]);});}
export function cloudWorkspaceCompletion(record:LocalAttemptRecord,assessment:ProblemAssessment|null,classification:AttemptClassification|null){if(!configured())return;const p=attempts.get(record.attemptId)?.problem;if(!p)return;attempts.set(record.attemptId,{record:structuredClone(record),problem:p});findings.set(record.attemptId,{assessment:structuredClone(assessment),classification:structuredClone(classification)});observe(async()=>{coordinator?.capture([...attemptWrites(record,p,sessionFor(record.attemptId),assessment,classification),await sourceSnapshot(record,record.source,"completion",new Date().toISOString(),sessionFor(record.attemptId))]);});}
export function cloudLearningEvidence(rows:readonly LearningEvidence[]){observe(()=>{const eligible=rows.filter(r=>r.sessionId===session?.id&&(!r.attemptId||attempts.has(r.attemptId)));coordinator?.capture(evidenceWrites(eligible,rows));});}
export async function retryCloud(){if(!identity)opening=null;await startCloud();if(identity){view={...view,identity:await identity.ensure()};publish();await coordinator?.flush();}}
export async function requestCloudEmail(email:string,recovery:boolean){if(!identity)throw Error("Cloud unavailable");if(recovery)await identity.requestRecovery(email);else await identity.requestLink(email);}
export async function confirmCloudEmail(email:string,token:string,recovery:boolean){if(!identity)throw Error("Cloud unavailable");const next=recovery?await identity.confirmRecovery(email,token):await identity.confirmLink(email,token);view={...view,identity:next};publish();await coordinator?.flush();}
