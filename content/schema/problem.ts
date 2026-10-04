import { z } from "zod";

const id = z.string().min(1);
export const hintCategories = ["tools", "variables", "logic", "pseudocode", "structure"] as const;
export const problemSchema = z.strictObject({
  schemaVersion: z.literal(1), id, version: z.number().int().positive(),
  title: id, prompt: id, topicId: id, patternId: id, contextId: id,
  primarySkillId: id, secondarySkillIds: z.array(id),
  execution: z.strictObject({ mode: z.literal("fixed_script"), description: id, starterSource: z.string() }),
  anatomy: z.strictObject({ input: z.array(id), process: z.array(id), output: z.array(id), constraints: z.array(id) }),
  logicNodes: z.array(z.strictObject({ id, operation: id, dependsOn: z.array(id) })).min(1),
  pseudocode: z.array(z.strictObject({ id, text: id, stepId: id })).min(1),
  mappings: z.array(z.strictObject({ id, exactPhrase: id, occurrence: z.number().int().nonnegative(), role: z.enum(["input", "process", "output", "constraint"]), logicNodeIds: z.array(id).min(1), stepIds: z.array(id).min(1) })).min(1),
  steps: z.array(z.strictObject({ id, goal: id, prerequisiteIds: z.array(id), recogniserId: id, safeEditId: id.optional(), why: id, objectiveIds: z.array(id) })).min(1),
  hints: z.array(z.strictObject({ id, category: z.enum(hintCategories), strength: z.number().int().min(1).max(5), codeRevealing: z.boolean(), text: id, linkedStepIds: z.array(id) })),
  functionalTests: z.array(z.strictObject({ id, mode: z.literal("fixed_script"), expectedStdout: z.string(), timeoutMs: z.number().int().positive() })).min(1),
  conceptObjectives: z.array(z.strictObject({ id, recogniserId: id, explanation: id, required: z.boolean() })).min(1),
});
export type ProblemDefinition = z.infer<typeof problemSchema>;
export interface ContentRegistry { topicIds: string[]; skillIds: string[]; patternIds: string[]; recogniserIds: string[]; safeEditIds: string[] }

export function validateProblem(input: unknown, registry: ContentRegistry): ProblemDefinition {
  const problem = problemSchema.parse(input);
  const errors: string[] = [];
  const checkRef = (value: string, allowed: string[], label: string) => { if (!allowed.includes(value)) errors.push(`Unknown ${label}: ${value}`); };
  const unique = (ids: string[], label: string) => { if (new Set(ids).size !== ids.length) errors.push(`Duplicate ${label} ID`); };
  checkRef(problem.topicId, registry.topicIds, "topic");
  checkRef(problem.patternId, registry.patternIds, "pattern");
  for (const skill of [problem.primarySkillId, ...problem.secondarySkillIds]) checkRef(skill, registry.skillIds, "skill");
  const stepIds = problem.steps.map((step) => step.id);
  const logicIds = problem.logicNodes.map((node) => node.id);
  const objectiveIds = problem.conceptObjectives.map((objective) => objective.id);
  for (const [label, entries] of Object.entries({ step: problem.steps, logic: problem.logicNodes, objective: problem.conceptObjectives, hint: problem.hints, mapping: problem.mappings, pseudocode: problem.pseudocode, test: problem.functionalTests })) unique(entries.map((entry) => entry.id), label);
  for (const step of problem.steps) {
    step.prerequisiteIds.forEach((ref) => checkRef(ref, stepIds, "step prerequisite"));
    step.objectiveIds.forEach((ref) => checkRef(ref, objectiveIds, "objective"));
    checkRef(step.recogniserId, registry.recogniserIds, "recogniser");
    if (step.safeEditId) checkRef(step.safeEditId, registry.safeEditIds, "safe edit");
  }
  for (const node of problem.logicNodes) node.dependsOn.forEach((ref) => checkRef(ref, logicIds, "logic prerequisite"));
  for (const objective of problem.conceptObjectives) checkRef(objective.recogniserId, registry.recogniserIds, "objective recogniser");
  if (!problem.conceptObjectives.some((item) => item.required)) errors.push("A required concept objective is missing");
  for (const mapping of problem.mappings) {
    if (problem.prompt.split(mapping.exactPhrase).length - 1 <= mapping.occurrence) errors.push(`Broken phrase anchor: ${mapping.id}`);
    mapping.logicNodeIds.forEach((ref) => checkRef(ref, logicIds, "mapped logic"));
    mapping.stepIds.forEach((ref) => checkRef(ref, stepIds, "mapped step"));
  }
  problem.pseudocode.forEach((item) => checkRef(item.stepId, stepIds, "pseudocode step"));
  for (const category of hintCategories) if (!problem.hints.some((hint) => hint.category === category)) errors.push(`Missing Hint category: ${category}`);
  for (const hint of problem.hints) hint.linkedStepIds.forEach((ref) => checkRef(ref, stepIds, "Hint step"));
  function checkCycles(nodes: Array<{ id: string; dependencies: string[] }>, label: string) {
    const visiting = new Set<string>(), done = new Set<string>();
    const walk = (nodeId: string): void => {
      if (visiting.has(nodeId)) { errors.push(`${label} graph cycle`); return; }
      if (done.has(nodeId)) return;
      visiting.add(nodeId);
      nodes.find((node) => node.id === nodeId)?.dependencies.forEach(walk);
      visiting.delete(nodeId); done.add(nodeId);
    };
    nodes.forEach((node) => walk(node.id));
  }
  checkCycles(problem.steps.map((step) => ({ id: step.id, dependencies: step.prerequisiteIds })), "Step");
  checkCycles(problem.logicNodes.map((node) => ({ id: node.id, dependencies: node.dependsOn })), "Logic");
  if (errors.length) throw new Error(errors.join("\n"));
  return problem;
}

export function validateBundle(input: unknown[], registry: ContentRegistry): ProblemDefinition[] {
  const problems = input.map((item) => validateProblem(item, registry));
  if (new Set(problems.map((problem) => problem.id)).size !== problems.length) throw new Error("Duplicate problem ID");
  return problems;
}
