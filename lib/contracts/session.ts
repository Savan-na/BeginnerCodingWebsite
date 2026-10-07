import { z } from "zod";

export const SESSION_BUNDLE = "v01-m1.3-m2.1" as const;
export const SESSION_POLICY = "session-orchestration-v1" as const;
export const taskSchema = z.strictObject({ contentId:z.string().min(1).max(100), contentVersion:z.literal(1), kind:z.enum(["micro","code-arrange","workspace"]), form:z.string(), presentationVersion:z.literal(1) });
export const eligibilitySchema = z.strictObject({ topicIds:z.array(z.string()).min(1).max(3), orientedSkillIds:z.array(z.string()).max(17), transferSourceIds:z.array(z.string()).max(9), excludedIds:z.array(z.string()).max(32), preferredTaskKeys:z.array(z.string().max(120)).max(2).optional() });
export const planSchema = z.strictObject({ schemaVersion:z.literal(1), policyVersion:z.literal(SESSION_POLICY), bundleVersion:z.literal(SESSION_BUNDLE), seed:z.string().min(1).max(100), eligibility:eligibilitySchema, tasks:z.array(taskSchema).min(10).max(15) });
export type SessionTask=z.infer<typeof taskSchema>;
export type SessionPlan=z.infer<typeof planSchema>;
export type Eligibility=z.infer<typeof eligibilitySchema>;
const response=z.union([z.array(z.string().max(100)).max(8),z.record(z.string().max(100),z.string().max(300)).refine(r=>Object.keys(r).length<=8)]);
export const taskStateSchema=z.strictObject({ status:z.enum(["pending","started","submitted","finished"]), fields:z.record(z.string().max(100),z.string().max(300)).refine(r=>Object.keys(r).length<=8).optional(), order:z.array(z.string().max(100)).max(8).optional(), response:response.optional(), correct:z.boolean().optional(), attemptId:z.string().max(100).optional(), lab:z.strictObject({orderPass:z.boolean(),indentationPass:z.boolean(),syntaxRecall:z.literal("not-assessed-syntax-supplied"),elapsedMs:z.number().int().min(0).max(31536000000)}).optional() });
export const eventSchema=z.strictObject({ id:z.string().max(100), type:z.enum(["session_started","interaction_started","interaction_answered","interaction_finished","workspace_attempt_linked","session_completed"]), occurredAt:z.string().datetime(), taskIndex:z.number().int().min(0).max(14).nullable(), response:response.optional(), correct:z.boolean().optional(), attemptId:z.string().max(100).optional() });
export const sessionSchema=z.strictObject({ schemaVersion:z.literal(1), id:z.string().uuid(), revision:z.number().int().min(1), plan:planSchema, index:z.number().int().min(0).max(14), tasks:z.array(taskStateSchema).min(10).max(15), startedAt:z.string().datetime(), completedAt:z.string().datetime().nullable(), events:z.array(eventSchema).max(256), eventsCapped:z.boolean() });
export type SessionRecord=z.infer<typeof sessionSchema>;
export type TaskState=z.infer<typeof taskStateSchema>;
export type SessionEvent=z.infer<typeof eventSchema>;
