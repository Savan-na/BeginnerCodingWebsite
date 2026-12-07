import { z } from "zod";
export const CLOUD_SCHEMA = 1 as const;
export const CLOUD_POLICY = "private-learning-records-v1" as const;
export const cloudTables = ["sessions", "attempts", "interaction_events", "code_snapshots", "hint_usage", "next_step_usage", "execution_runs", "misconception_observations", "skill_evidence", "skill_states"] as const;
export type CloudTable = typeof cloudTables[number];
export const cloudRecordSchema = z.strictObject({
  id:z.string().min(1).max(500), schema_version:z.literal(1), policy_version:z.string().min(1).max(100),
  session_id:z.string().uuid().nullable(), attempt_id:z.string().uuid().nullable(),
  content_version:z.string().min(1).max(100), occurred_at:z.string().datetime(),
  payload:z.record(z.string(),z.unknown()).refine(v=>new TextEncoder().encode(JSON.stringify(v)).length<=262144,"Cloud payload too large"),
});
/** Ownership is assigned at the adapter boundary, never taken from a local payload. */
export type CloudRecord=z.infer<typeof cloudRecordSchema>;
export interface CloudWrite { table:CloudTable; record:CloudRecord }
export type CloudStatus="local-only"|"pending-cloud"|"synced"|"failed-retryable";
export interface LearningCloudStore { write(userId:string,rows:readonly CloudWrite[]):Promise<void> }
export interface CloudIdentity { id:string; anonymous:boolean }
/** `waiting`: cloud is configured but no guest identity is created until the first learning action (saves Auth sign-up capacity). */
export type IdentityState={kind:"local-only"|"unavailable"|"lost"|"waiting";user:null}|{kind:"ready";user:CloudIdentity};
