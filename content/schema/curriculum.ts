import { z } from "zod";
import { validateBundle, type ProblemDefinition } from "./problem";
import { validateMicro } from "./micro";
const id = z.string().regex(/^[a-z][a-z0-9_.-]*$/), text = z.string().trim().min(1);
export const curriculumSchema = z.strictObject({
  schemaVersion: z.literal(1), version: z.number().int().min(1).max(2), scope: z.enum(["m1.1-partial","m1.2-content"]),
  topics: z.array(z.strictObject({ id, title: text })),
  skills: z.array(z.strictObject({ id, title: text, topicId: id, prerequisiteIds: z.array(id), patternIds: z.array(id), dimensions: z.array(z.enum(["concept","execution","decomposition","implementation","debugging/transfer"])).min(1) })),
  compatibility: z.array(z.strictObject({ id, title: text, specialisesSkillId: id, evidenceHandling: z.literal("retain-original-no-automatic-credit") })),
  patterns: z.array(z.strictObject({ id, description: text })), contexts: z.array(z.strictObject({ id, title: text })),
  transfers: z.array(z.strictObject({ sourceProblemId: id, targetProblemId: id, patternId: id, explanation: text })),
});
export type CurriculumDefinition = z.infer<typeof curriculumSchema>;
export function validateCurriculum(input: unknown, problems: ProblemDefinition[], microInputs: unknown[]) {
  const registry = curriculumSchema.parse(input);
  const unique = (ids: string[]) => { if (new Set(ids).size !== ids.length) throw new Error("Duplicate curriculum ID"); };
  for (const entries of [registry.topics,registry.skills,registry.compatibility,registry.patterns,registry.contexts]) unique(entries.map((r) => r.id));
  const skillIds = [...registry.skills,...registry.compatibility].map((s) => s.id); unique(skillIds);
  const refs = { topicIds: registry.topics.map((t) => t.id), skillIds, patternIds: registry.patterns.map((p) => p.id), contextIds: registry.contexts.map((c) => c.id), recogniserIds: ["numeric_input_assignment","stored_input_sum","stored_input_product","print_stored_result", "numeric_collection", "collection_loop_shell", "iteration_output", "accumulator_initialisation", "accumulator_loop_shell", "accumulator_body_update", "accumulator_output", "indexed_loop_shell", "indexed_body_output", "safe_collection_boundary", "builtin_collection_sum", "builtin_collection_count", "stored_builtin_average", "print_stored_average", "while_total_start", "while_counter_start", "while_condition_shell", "while_progress_update", "while_counter_update", "while_result_output", "authored_statement_template"], safeEditIds: [], misconceptionRuleIds:["off_by_one_boundary"] };
  const ref = (value: string, pool: string[]) => { if (!pool.includes(value)) throw new Error(`Unknown curriculum reference: ${value}`); };
  for (const s of registry.skills) { ref(s.topicId,refs.topicIds); s.prerequisiteIds.forEach((id) => ref(id, registry.skills.map((s) => s.id))); s.patternIds.forEach((id) => ref(id,refs.patternIds)); }
  const visiting = new Set<string>(), visited = new Set<string>();
  const visit = (id: string) => { if (visiting.has(id)) throw new Error("Skill prerequisite cycle"); if (visited.has(id)) return; visiting.add(id); registry.skills.find((s) => s.id === id)!.prerequisiteIds.forEach(visit); visiting.delete(id); visited.add(id); };
  registry.skills.forEach((s) => visit(s.id));
  const expectedCompatibility: Record<string,string> = { define_numeric_variables: "create_assignment", display_variable: "print_result" };
  if (registry.compatibility.length !== 2 || registry.compatibility.some((s) => expectedCompatibility[s.id] !== s.specialisesSkillId || !registry.skills.some((c) => c.id === s.specialisesSkillId))) throw new Error("Incompatible historical skill record");
  validateBundle(problems,refs);
  const micros = microInputs.map(validateMicro); unique(micros.map((m) => m.id));
  for (const m of micros) { ref(m.topicId,refs.topicIds); ref(m.primarySkillId,refs.skillIds); [...m.secondarySkillIds,...m.prerequisiteIds].forEach((id) => ref(id,refs.skillIds)); ref(m.patternId,refs.patternIds); ref(m.contextId,refs.contextIds); const skill=registry.skills.find((s) => s.id===m.primarySkillId); if (!skill || skill.topicId!==m.topicId || !skill.dimensions.includes(m.dimension)) throw new Error("Micro skill/topic/evidence mismatch"); }
  for (const p of problems) if (p.id !== "add_two_numbers" && [p.primarySkillId,...p.secondarySkillIds].some((id) => registry.compatibility.some((c) => c.id===id))) throw new Error("New content must use canonical skills, not historic aliases");
  unique(registry.transfers.map((t) => `${t.sourceProblemId}:${t.targetProblemId}`));
  for (const t of registry.transfers) { const a=problems.find((p) => p.id === t.sourceProblemId), b=problems.find((p) => p.id === t.targetProblemId); if (!a || !b || a.id === b.id || a.patternId !== t.patternId || b.patternId !== t.patternId || a.contextId === b.contextId) throw new Error("Broken transfer relationship"); ref(t.patternId,refs.patternIds); }
  return { registry, problems, micros, references: refs };
}
