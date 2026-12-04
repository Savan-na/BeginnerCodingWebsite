import { z } from "zod";
import type { ProblemDefinition } from "../../content/schema/problem";
import type { LocalAttemptRecord } from "../contracts/local-attempt";
import { CLASSIFICATION_POLICY } from "../contracts/attempt-classification";
import { SCAFFOLD_POLICY } from "../contracts/learning-evidence";

export const LOCAL_LIMITS = { sourceBytes: 50 * 1024, recordBytes: 4 * 1024 * 1024, events: 2000 } as const;
const id = z.string().min(1).max(160), time = z.iso.datetime({ offset: true });
const integer = z.number().int().nonnegative();
const source = z.string().refine((value) => new TextEncoder().encode(value).length <= LOCAL_LIMITS.sourceBytes);
const identity = { schemaVersion: z.literal(1), attemptId: id, problemId: id, contentVersion: z.number().int().positive() };
const hint = z.strictObject({ ...identity, id, hintId: id, event: z.literal("hint_revealed"),
  category: z.enum(["tools", "variables", "logic", "pseudocode", "structure"]), strength: z.number().int().min(1).max(5),
  band: z.enum(["reference", "reasoning", "strong-scaffold", "code-revealing"]), codeRevealing: z.boolean(), applied: z.literal(false), occurredAt: time });
const step = z.strictObject({ ...identity, sequence: z.number().int().positive(), requestId: id, occurredAt: time,
  kind: z.enum(["next_step_requested", "proposal_resolved", "code_revealed", "next_step_applied", "repair_accepted", "repair_cancelled", "next_step_undone", "next_step_redone", "application_rejected"]),
  stepId: id.nullable(), codeRevealing: z.boolean(), resolution: z.enum(["semantic", "repair", "hint", "none"]).optional(),
  reason: z.string().max(1000).optional(), sourceSnapshot: source.optional(), resultSnapshot: source.optional(),
  edit: z.strictObject({ start: integer, end: integer, text: source }).optional() });
const recordSchema = z.strictObject({ schemaVersion: z.literal(1), classificationPolicyVersion: z.literal(CLASSIFICATION_POLICY),
  attemptId: id, problemId: id, contentVersion: z.number().int().positive(), startedAt: time, updatedAt: time,
  revision: z.number().int().positive(), sourceRevision: integer, source, hints: z.array(hint).max(LOCAL_LIMITS.events), nextSteps: z.array(step).max(LOCAL_LIMITS.events),
  scaffoldLevelStart: z.enum(["guided", "supported", "independent", "transfer"]).optional(), scaffoldPolicyVersion: z.literal(SCAFFOLD_POLICY).optional() });
export type Restoration = { kind: "compatible"; record: LocalAttemptRecord } | { kind: "invalid" | "incompatible" };

/** Untrusted storage; reject unsupported versions and actionable/transient extra fields. Never migrate implicitly. */
export function validateLocalAttempt(value: unknown, problem: ProblemDefinition): Restoration {
  if (value && typeof value === "object") {
    const header = value as Record<string, unknown>;
    if ((header.schemaVersion !== undefined && header.schemaVersion !== 1) || (header.problemId !== undefined && header.problemId !== problem.id) ||
      (header.contentVersion !== undefined && header.contentVersion !== problem.version) || (header.classificationPolicyVersion !== undefined && header.classificationPolicyVersion !== CLASSIFICATION_POLICY)) return { kind: "incompatible" };
  }
  const parsed = recordSchema.safeParse(value);
  if (!parsed.success) return { kind: "invalid" };
  const record = parsed.data;
  if ((record.scaffoldLevelStart === undefined) !== (record.scaffoldPolicyVersion === undefined)) return { kind: "invalid" };
  if (new TextEncoder().encode(JSON.stringify(record)).length > LOCAL_LIMITS.recordBytes || Date.parse(record.updatedAt) < Date.parse(record.startedAt)) return { kind: "invalid" };
  const sameAttempt = (event: { attemptId: string; problemId: string; contentVersion: number }) => event.attemptId === record.attemptId && event.problemId === record.problemId && event.contentVersion === record.contentVersion;
  const hints = new Set<string>();
  for (const event of record.hints) {
    const authored = problem.hints.find((entry) => entry.id === event.hintId);
    if (!sameAttempt(event) || hints.has(event.id) || !authored || authored.category !== event.category || authored.strength !== event.strength || authored.band !== event.band || authored.codeRevealing !== event.codeRevealing) return { kind: "invalid" };
    hints.add(event.id);
  }
  let sequence = 0;
  const requested = new Set<string>();
  for (const event of record.nextSteps) {
    if (!sameAttempt(event) || event.sequence <= sequence || (event.stepId && !problem.steps.some((entry) => entry.id === event.stepId)) ||
      (["code_revealed", "next_step_applied", "next_step_redone"].includes(event.kind) && !event.codeRevealing)) return { kind: "invalid" };
    if (event.kind === "next_step_requested") {
      if (requested.has(event.requestId)) return { kind: "invalid" };
      requested.add(event.requestId);
    } else if (!requested.has(event.requestId)) return { kind: "invalid" };
    if (event.edit && (event.edit.end < event.edit.start || event.sourceSnapshot === undefined || event.edit.end > event.sourceSnapshot.length)) return { kind: "invalid" };
    sequence = event.sequence;
  }
  return { kind: "compatible", record };
}
