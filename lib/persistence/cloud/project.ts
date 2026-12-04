import type { ProblemDefinition } from "../../../content/schema/problem";
import type { LocalAttemptRecord } from "../../contracts/local-attempt";
import type { ProblemAssessment } from "../../contracts/assessment";
import type { AttemptClassification } from "../../contracts/attempt-classification";
import type { ExecutionResult } from "../../contracts/runtime";
import type { SessionRecord } from "../../contracts/session";
import type { LearningEvidence } from "../../contracts/learning-evidence";
import { CLOUD_POLICY,cloudRecordSchema,type CloudWrite,type CloudTable } from "../../contracts/cloud";
import { validateSession } from "../../session/state";
import { validateObservation } from "../../evidence/learning-observations";
import { deriveEvidence } from "../../evidence/learning-state";
import { sameAssessmentSnapshot } from "../../assessment/correlation";

function row(table:CloudTable,id:string,payload:Record<string,unknown>,at:string,version:string,session:string|null=null,attempt:string|null=null,policy:string=CLOUD_POLICY):CloudWrite {
  return {table,record:cloudRecordSchema.parse({id,schema_version:1,policy_version:policy,content_version:version,session_id:session,attempt_id:attempt,occurred_at:at,payload})};
}
export function sessionWrites(input:SessionRecord):CloudWrite[]{
  const s=validateSession(input),version=s.plan.bundleVersion;
  return [row("sessions",s.id,{...s},s.completedAt??s.startedAt,version),...s.events.map(e=>row("interaction_events",e.id,{...e},e.occurredAt,version,s.id,e.attemptId??null))];
}
export function attemptWrites(r:LocalAttemptRecord,p:ProblemDefinition,sessionId:string|null,assessment:ProblemAssessment|null=null,classification:AttemptClassification|null=null):CloudWrite[]{
  if(r.schemaVersion!==1||r.classificationPolicyVersion!=="attempt-assistance-v1"||r.problemId!==p.id||r.contentVersion!==p.version)throw Error("Unsupported attempt version");
  const current=assessment?.functional.snapshot.source===r.source&&assessment?.concept.snapshot.source===r.source&&sameAssessmentSnapshot(assessment.functional.snapshot,assessment.concept.snapshot);
  const final=current?{functional:assessment!.functional.status,concept:assessment!.concept.status,assessmentPolicy:assessment!.functional.snapshot.assessmentPolicyVersion,sourceRevision:assessment!.functional.snapshot.sourceRevision,workspaceId:assessment!.functional.snapshot.workspaceId,runId:assessment!.functional.runId}:null;
  const completion=current&&classification?.attemptId===r.attemptId&&classification.assessmentCurrent&&sameAssessmentSnapshot(classification.snapshot,assessment!.functional.snapshot)?{status:classification.status,policyVersion:classification.policyVersion,revealingRequestCount:classification.revealingRequestCount}:null;
  return [row("attempts",r.attemptId,{attemptId:r.attemptId,problemId:r.problemId,contentVersion:r.contentVersion,patternId:p.patternId,contextId:p.contextId,startedAt:r.startedAt,updatedAt:r.updatedAt,sourceRevision:r.sourceRevision,classificationPolicy:r.classificationPolicyVersion,final,completion,scaffoldLevelStart:r.scaffoldLevelStart??"guided",...(r.scaffoldPolicyVersion?{scaffoldPolicyVersion:r.scaffoldPolicyVersion}:{})},r.updatedAt,String(p.version),sessionId)];
}
export async function sourceSnapshot(r:LocalAttemptRecord,source:string,trigger:string,at:string,sessionId:string|null):Promise<CloudWrite>{
  if(new TextEncoder().encode(source).length>51200)throw Error("Source snapshot too large");
  const digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(source));const hash=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,"0")).join("");
  return row("code_snapshots",`${r.attemptId}:${hash}`,{source,sourceHash:hash,trigger,sourceRevision:r.sourceRevision,retentionDays:90},at,String(r.contentVersion),sessionId,r.attemptId);
}
export async function assistanceWrites(r:LocalAttemptRecord,sessionId:string|null):Promise<CloudWrite[]>{
  const rows:CloudWrite[]=[];
  for(const h of r.hints)rows.push(row("hint_usage",h.id,{...h},h.occurredAt,String(r.contentVersion),sessionId,r.attemptId));
  for(const e of r.nextSteps){const {sourceSnapshot:before,resultSnapshot:after,edit:operation,...minimal}=e;void operation;
    const snapshots:CloudWrite[]=[];
    if(before!==undefined)snapshots.push(await sourceSnapshot(r,before,`next-step:${e.requestId}:before`,e.occurredAt,sessionId));
    if(after!==undefined)snapshots.push(await sourceSnapshot(r,after,`next-step:${e.requestId}:after`,e.occurredAt,sessionId));
    rows.push(...snapshots,row("next_step_usage",`${r.attemptId}:${e.sequence}`,{...minimal,beforeSnapshotId:snapshots[0]?.record.id??null,afterSnapshotId:after!==undefined?snapshots.at(-1)?.record.id??null:null},e.occurredAt,String(r.contentVersion),sessionId,r.attemptId));
  }return rows;
}
export async function executionWrites(r:LocalAttemptRecord,result:ExecutionResult,at:string,sessionId:string|null,assessment:ProblemAssessment|null,durationMs:number|null=null):Promise<CloudWrite[]>{
  const snapshot=await sourceSnapshot(r,result.source,result.mode==="trace"?"debug":"run",at,sessionId);
  const matches=assessment?.functional.runId===result.runId&&assessment.functional.evidenceSnapshot?.source===result.source&&assessment.concept.snapshot.source===result.source;
  return [snapshot,row("execution_runs",`${r.attemptId}:${result.runId}`,{runId:result.runId,sourceSnapshotId:snapshot.record.id,mode:result.mode,status:result.status,stdoutExcerpt:result.stdout.slice(0,2048),stderrExcerpt:result.stderr.slice(0,2048),error:result.error?{type:result.error.type.slice(0,100),message:result.error.message.slice(0,2048),line:result.error.line}:null,functional:matches?assessment!.functional.status:null,concept:matches?assessment!.concept.status:null,assessmentPolicy:matches?assessment!.functional.snapshot.assessmentPolicyVersion:null,durationMs:durationMs===null?null:Math.min(120000,Math.max(0,Math.round(durationMs)))},at,String(r.contentVersion),sessionId,r.attemptId)];
}
export function evidenceWrites(input:readonly LearningEvidence[],stateInput:readonly LearningEvidence[]=input):CloudWrite[]{
  const rows=input.map(validateObservation),result:CloudWrite[]=rows.map(e=>row("skill_evidence",e.id,{...e},e.occurredAt,String(e.contentVersion),e.sessionId,e.attemptId,e.policyVersion));
  for(const e of rows){if(e.misconceptionRuleId)result.push(row("misconception_observations",`misconception:${e.id}`,{ruleId:e.misconceptionRuleId,skillId:e.skillId,evidenceId:e.id,predicatePolicy:e.misconceptionPolicyVersion,evidenceIds:e.misconceptionEvidenceIds,resolvedAt:null},e.occurredAt,String(e.contentVersion),e.sessionId,e.attemptId,e.policyVersion));}
  // Reproducible bounded cache with its complete retained witness window.
  const stateRows=stateInput.map(validateObservation);
  for(const pair of new Set(rows.map(e=>`${e.skillId}:${e.dimension}`))){const e=rows.find(v=>`${v.skillId}:${v.dimension}`===pair)!;const state=deriveEvidence(stateRows,e.skillId,e.dimension);result.push(row("skill_states",pair,{...state,evidenceWindow:stateRows.filter(v=>v.skillId===e.skillId&&v.dimension===e.dimension)},rows.at(-1)!.occurredAt,"v01-m1.3-m2.1",null,null,e.policyVersion));}
  return result;
}
