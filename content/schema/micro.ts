import { z } from "zod";
const id = z.string().regex(/^[a-z][a-z0-9_.-]*$/), text = z.string().trim().min(1);
export const microSchema = z.strictObject({
  schemaVersion: z.literal(1), version: z.literal(1), id, topicId: id, primarySkillId: id, secondarySkillIds: z.array(id),
  form: z.enum(["Quick Select", "Sequence", "Prediction", "Keyword Mapping", "Bug Hunt", "Manipulation"]),
  prompt: text, expectedAction: text, feedback: z.strictObject({ correct: text, incorrect: text }),
  dimension: z.enum(["concept", "execution", "decomposition", "implementation", "debugging/transfer"]),
  prerequisiteIds: z.array(id), patternId: id, contextId: id, timedPulseEligible: z.boolean(), pulseRequiresPriorUntimedPractice: z.literal(true),
  placement: z.tuple([z.literal("before"), z.literal("after")]),
  fields: z.array(z.strictObject({ id, label: text, choices: z.array(text) })).min(1),
  answer: z.discriminatedUnion("kind", [
    z.strictObject({ kind: z.literal("fields"), expected: z.record(id, text), numericFieldIds: z.array(id).optional() }),
    z.strictObject({ kind: z.literal("order"), cardIds: z.array(id).min(2), before: z.array(z.tuple([id,id])).min(1) }),
  ]),
  fixture: z.strictObject({ source: text, editableValue: z.strictObject({ fieldId: id, token: text, allowed: z.array(text).min(1) }).optional(), requiredForCheck: z.boolean() }).optional(),
});
export type MicroDefinition = z.infer<typeof microSchema>;
export function validateMicro(input: unknown): MicroDefinition {
  const m = microSchema.parse(input), fieldIds = m.fields.map((f) => f.id);
  if (new Set(fieldIds).size !== fieldIds.length || new Set(m.prerequisiteIds).size !== m.prerequisiteIds.length) throw new Error("Duplicate micro field/prerequisite");
  if (m.answer.kind === "order") {
    const a = m.answer;
    if (m.form !== "Sequence" || new Set(a.cardIds).size !== a.cardIds.length || a.cardIds.length !== fieldIds.length || !a.cardIds.every((id) => fieldIds.includes(id)) || a.before.some(([a,b]) => a === b || !fieldIds.includes(a) || !fieldIds.includes(b))) throw new Error("Malformed sequence answer");
    const visit = (id: string, path: string[]): void => { if (path.includes(id)) throw new Error("Sequence cycle"); a.before.filter(([from]) => from === id).forEach(([,to]) => visit(to,[...path,id])); };
    fieldIds.forEach((id) => visit(id,[]));
  } else {
    const expected = m.answer.expected;
    if (m.form === "Sequence" || Object.keys(expected).length !== fieldIds.length || fieldIds.some((id) => !Object.hasOwn(expected,id)) || m.fields.some((f) => f.choices.length && !f.choices.includes(expected[f.id]))) throw new Error("Malformed field answer");
    if (m.answer.numericFieldIds?.some((id) => !fieldIds.includes(id) || !Number.isFinite(Number(expected[id])))) throw new Error("Invalid numeric answer field");
  }
  if (m.fixture?.editableValue) {
    const e = m.fixture.editableValue;
    if (!fieldIds.includes(e.fieldId) || m.fixture.source.split(e.token).length !== 2 || !m.fields.find((f) => f.id === e.fieldId)?.choices.every((c) => e.allowed.includes(c)) || e.allowed.some((v) => !/^\d+$/.test(v))) throw new Error("Invalid bounded fixture edit");
  }
  return m;
}
