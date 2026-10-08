import { z } from "zod";
import { cloudRecordSchema, cloudTables, type CloudWrite } from "./cloud";
import {sessionSchema,eventSchema} from "./session";
import {learningEvidenceSchema} from "./learning-evidence";
export const SYNC_POLICY = "owned-outbound-sync-v1" as const;
export const cloudWriteSchema = z.strictObject({table:z.enum(cloudTables),record:cloudRecordSchema}).superRefine((row,ctx)=>{
  const evidence=["skill_evidence","skill_states","misconception_observations"].includes(row.table);
  if(row.record.policy_version!==(evidence?"bounded-learning-evidence-v1":"private-learning-records-v1"))ctx.addIssue({code:"custom",message:"Unsupported record policy"});
  if(Object.keys(row.record.payload).some(k=>/^(access_token|refresh_token|service_role|password|trace|keystrokes)$/i.test(k)))ctx.addIssue({code:"custom",message:"Private or unbounded payload"});
  const p=row.record.payload;
  let valid=true;
  if(row.table==="sessions")valid=sessionSchema.safeParse(p).success&&p.id===row.record.id;
  else if(row.table==="interaction_events")valid=eventSchema.safeParse(p).success&&p.id===row.record.id;
  else if(row.table==="attempts")valid=p.attemptId===row.record.id&&typeof p.problemId==="string"&&p.classificationPolicy==="attempt-assistance-v1"&&Number.isInteger(p.sourceRevision)&&Number(p.sourceRevision)>=0&&!Object.hasOwn(p,"source");
  else if(row.table==="code_snapshots")valid=typeof p.source==="string"&&new TextEncoder().encode(p.source).length<=51200&&typeof p.sourceHash==="string"&&/^[a-f0-9]{64}$/.test(p.sourceHash)&&!!row.record.attempt_id;
  else if(row.table==="execution_runs")valid=typeof p.runId==="string"&&typeof p.sourceSnapshotId==="string"&&["run","trace"].includes(String(p.mode))&&["finished","failed","output_limit"].includes(String(p.status))&&typeof p.stdoutExcerpt==="string"&&p.stdoutExcerpt.length<=2048&&typeof p.stderrExcerpt==="string"&&p.stderrExcerpt.length<=2048;
  else if(row.table==="hint_usage")valid=typeof p.hintId==="string"&&["tools","variables","logic","pseudocode","structure"].includes(String(p.category))&&Number.isInteger(p.strength)&&typeof p.codeRevealing==="boolean";
  else if(row.table==="next_step_usage")valid=typeof p.requestId==="string"&&["next_step_requested","proposal_resolved","code_revealed","next_step_applied","repair_accepted","repair_cancelled","next_step_undone","next_step_redone","application_rejected"].includes(String(p.kind))&&typeof p.codeRevealing==="boolean";
  else if(row.table==="skill_evidence")valid=learningEvidenceSchema.safeParse(p).success&&p.id===row.record.id;
  else if(row.table==="skill_states")valid=Array.isArray(p.evidenceWindow)&&p.evidenceWindow.every(v=>learningEvidenceSchema.safeParse(v).success)&&["no-evidence","exploring","developing","reliable","independent"].includes(String(p.state));
  else if(row.table==="misconception_observations")valid=typeof p.ruleId==="string"&&typeof p.skillId==="string"&&typeof p.evidenceId==="string";
  if(!valid)ctx.addIssue({code:"custom",message:"Unsupported meaningful record shape"});
});
export const queueItemSchema=z.strictObject({write:cloudWriteSchema,owner:z.string().uuid().nullable(),remoteGeneration:z.string().uuid().nullable(),state:z.enum(["pending","syncing","synced","retryable-failure","blocked"]),attempts:z.number().int().min(0).max(30),nextAt:z.number().int().nonnegative(),reason:z.enum(["none","network","identity","version-conflict","deleted-generation","incompatible"]),conflicts:z.array(cloudWriteSchema).max(20)});
export const deletionSchema=z.strictObject({id:z.string().uuid(),owner:z.string().uuid().nullable(),requestedAt:z.string().datetime(),state:z.enum(["pending","synced","blocked"]),deviceCleared:z.boolean().default(false),attempts:z.number().int().min(0).max(30).default(0),nextAt:z.number().int().nonnegative().default(0)});
export const syncStateSchema=z.strictObject({schemaVersion:z.literal(1),policyVersion:z.literal(SYNC_POLICY),epoch:z.string().uuid(),items:z.record(z.string().max(600),queueItemSchema).refine(v=>Object.keys(v).length<=4000),deletion:deletionSchema.nullable()}).refine(v=>new TextEncoder().encode(JSON.stringify(v)).length<=24*1024*1024,"Sync storage capacity reached; data was not truncated");
export type SyncState=z.infer<typeof syncStateSchema>;
export type QueueItem=z.infer<typeof queueItemSchema>;
export interface SyncStorage {read():Promise<SyncState>;change(update:(state:SyncState)=>SyncState):Promise<SyncState>}
export type ReconcileOutcome="identical"|"local-newer"|"remote-newer"|"version-conflict";
export interface SyncRemote {generation(owner:string):Promise<string>;write(owner:string,generation:string,row:CloudWrite):Promise<"written"|"identical"|"remote-newer"|"version-conflict">;readAll(owner:string):Promise<CloudWrite[]>;deleteAll(owner:string,requestId:string):Promise<string>}
