import { z } from "zod";

export const EVIDENCE_POLICY = "bounded-learning-evidence-v1" as const;
export const RECOMMENDATION_POLICY = "authored-next-experience-v1" as const;
export const SCAFFOLD_POLICY = "evidence-scaffold-v1" as const;
export const dimensionSchema = z.enum(["concept", "execution", "decomposition", "implementation", "debugging/transfer"]);
export const assistanceSchema = z.enum(["none", "reference", "reasoning", "strong-scaffold", "code-revealing"]);
const id = z.string().min(1).max(200);
export const learningEvidenceSchema = z.strictObject({
  schemaVersion: z.literal(1), policyVersion: z.literal(EVIDENCE_POLICY),
  id, sessionId: z.string().uuid(), taskId: id, attemptId: id.nullable(), contentVersion: z.literal(1),
  skillId: id, dimension: dimensionSchema, patternId: id, contextId: id,
  kind: z.enum(["micro", "code-arrange", "workspace"]), form: id,
  facet: z.enum(["response", "order", "indentation", "objective"]),
  outcome: z.enum(["pass", "partial", "fail"]), assistance: assistanceSchema,
  role: z.enum(["first-attempt", "retry", "rematch", "transfer"]), transferSourceId: id.nullable(),
  rematch: z.boolean().optional(),
  functional: z.enum(["pass", "fail", "not-run", "stale", "unavailable"]).nullable(),
  concept: z.enum(["pass", "fail", "uncertain", "unavailable"]).nullable(),
  completion: z.enum(["incomplete", "supported", "guided-independent", "independent"]).nullable(),
  revealingRequestCount: z.number().int().min(0).max(10000),
  misconceptionRuleId: z.literal("off_by_one_boundary").nullable(),
  misconceptionPolicyVersion: z.literal("indexed-length-plus-one-v1").optional(),
  misconceptionEvidenceIds: z.array(id).min(1).max(64).optional(),
  runId: id.nullable(), sourceRevision: z.number().int().min(0).nullable(),
  occurredAt: z.string().datetime(), syntaxRecall: z.literal("not-assessed-syntax-supplied").nullable(),
});
export type LearningEvidence = z.infer<typeof learningEvidenceSchema>;
export type EvidenceDimension = z.infer<typeof dimensionSchema>;
export type AssistanceBand = z.infer<typeof assistanceSchema>;
export type EvidenceState = "no-evidence" | "exploring" | "developing" | "reliable" | "independent";
export type ScaffoldLevel = "guided" | "supported" | "independent" | "transfer";
export const evidenceLedgerSchema = z.strictObject({schemaVersion:z.literal(1),policyVersion:z.literal(EVIDENCE_POLICY),revision:z.number().int().min(1),rows:z.array(learningEvidenceSchema).max(2550)});
export type EvidenceLedger = z.infer<typeof evidenceLedgerSchema>;
