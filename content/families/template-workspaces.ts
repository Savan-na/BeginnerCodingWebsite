import type { ProblemDefinition } from "../schema/problem";
import type { LearnerPresentation } from "../schema/learner-presentation";
import { topicDefinitions } from "./topic-problems";

/**
 * Combined workspace problems authored as statement templates (decision 0008, stage 5).
 *
 * Each step is one statement of an ordinary Python program, written once in canonical names. The
 * recogniser (lib/step-engine/recognise-template.ts) matches the learner's statements to these
 * templates token by token, letting the learner choose every name the problem lists as nameable,
 * and checks where each statement sits (which block of which step). Next Step
 * (lib/step-engine/plan-template.ts) writes one template with the learner's names. Compound
 * statements are matched by their header only; their bodies are other steps.
 */
export interface TemplateStep {
  /** Short key, unique in the problem. */
  role: string;
  goal: string; why: string;
  /** Logic card label and its role colour. */
  short: string; flow: "input" | "store" | "process" | "output";
  /** Pseudocode line, words and ←, not Python; indent counts levels. */
  pseudo: string; indent?: number;
  /**
   * Accepted forms, as the statement's own text without any nested blocks. A compound form lists
   * only its headers, e.g. "try: except ValueError:". The first form is the one Next Step writes,
   * unless `insert` gives the full text (compound statements use `pass` bodies there).
   */
  code: string[]; insert?: string;
  /** The compound step whose block holds this statement; `slot` picks the block (0 = first). */
  parent?: string; slot?: number;
  /** Further prerequisites besides the parent. */
  after?: string[];
}
export interface TemplateDefinition {
  id: string; title: string; topicId: "loops" | "python_foundations"; patternId: string; contextId: string;
  primarySkillId: string; secondarySkillIds: string[];
  prompt: string; phrases: [string, string[]][]; stdout: string; description: string;
  anatomy: { input: string[]; process: string[]; output: string[]; constraints: string[] };
  /** Hints for tools, variables, logic and structure; the pseudocode hint lists the step goals. */
  hints: [string, string, string, string];
  /** Canonical names the learner may choose: plain names, and names used after a dot or as a method. */
  names: { vars: string[]; attrs?: string[] };
  values: number[];
  steps: TemplateStep[];
  objective: string; pass: string; fail: string; summary: string;
  actions: { calculation: string; storage: string; output: string };
}

export const TEMPLATE_RECOGNISER = "authored_statement_template";

export function buildTemplateWorkspace(d: TemplateDefinition) {
  const id = (suffix: string) => `${d.id}_${suffix}`;
  const stepId = (role: string) => id(`step_${role}`);
  const objectiveId = id("objective");
  const prerequisites = (s: TemplateStep) => [...new Set([...(s.parent ? [s.parent] : []), ...(s.after ?? [])])];
  const steps = d.steps.map((s) => ({ id: stepId(s.role), goal: s.goal, prerequisiteIds: prerequisites(s).map(stepId), recogniserId: TEMPLATE_RECOGNISER, why: s.why, objectiveIds: [objectiveId] }));
  const byRole = new Map(d.steps.map((s) => [s.role, s]));
  const roleOf = (roles: string[]): "input" | "process" | "output" => {
    const flows = roles.map((r) => byRole.get(r)!.flow);
    return flows.includes("output") ? "output" : flows.every((f) => f === "input" || f === "store") ? "input" : "process";
  };
  const hintTexts = [d.hints[0], d.hints[1], d.hints[2], d.steps.map((s) => `${s.goal}.`).join(" "), d.hints[3]];
  const problem: ProblemDefinition = {
    schemaVersion: 2, id: d.id, version: 1, title: d.title, prompt: d.prompt, topicId: d.topicId, patternId: d.patternId, contextId: d.contextId,
    primarySkillId: d.primarySkillId, secondarySkillIds: [...d.secondarySkillIds],
    execution: { mode: "fixed_script", starterSource: "", description: d.description },
    anatomy: { input: [...d.anatomy.input], process: [...d.anatomy.process], output: [...d.anatomy.output], constraints: [...d.anatomy.constraints] },
    logicNodes: d.steps.map((s) => ({ id: id(`logic_${s.role}`), operation: s.goal, dependsOn: prerequisites(s).map((p) => id(`logic_${p}`)) })),
    pseudocode: d.steps.map((s) => ({ id: id(`plan_${s.role}`), text: `${s.goal}.`, stepId: stepId(s.role) })),
    mappings: d.phrases.map(([phrase, roles], i) => ({
      id: id(`map_${i}`), exactPhrase: phrase, occurrence: 0, role: roleOf(roles),
      meaning: roles.map((r) => byRole.get(r)!.why).join(" "), codeIntention: roles.map((r) => byRole.get(r)!.goal).join("; "),
      logicNodeIds: roles.map((r) => id(`logic_${r}`)), stepIds: roles.map(stepId), pseudocodeIds: roles.map((r) => id(`plan_${r}`)),
    })),
    steps,
    hints: (["tools", "variables", "logic", "pseudocode", "structure"] as const).map((category, i) => ({
      id: id(`hint_${category}`), category, strength: i + 1, band: i === 0 ? "reference" as const : i < 3 ? "reasoning" as const : "strong-scaffold" as const,
      codeRevealing: false, learningGoal: `Reason about ${d.title.toLowerCase()} using ${category} help.`, text: hintTexts[i], linkedStepIds: steps.map((s) => s.id),
    })),
    functionalTests: [{ id: id("test_stdout"), mode: "fixed_script", expectedStdout: d.stdout, timeoutMs: 5000 }],
    conceptObjectives: [{ id: objectiveId, recogniserId: TEMPLATE_RECOGNISER, required: true, explanation: d.objective }],
  };
  const presentation: LearnerPresentation = {
    schemaVersion: 1, id: id("presentation"), version: 1, problemId: d.id, problemVersion: 1, executionSummary: d.summary,
    flow: d.steps.map((s) => ({ id: id(`logic_${s.role}`), logicNodeId: id(`logic_${s.role}`), role: s.flow, label: s.short })),
    pseudocode: d.steps.map((s) => ({ pseudocodeId: id(`plan_${s.role}`), text: s.pseudo, ...(s.indent ? { indent: s.indent } : {}) })),
  };
  const planning = {
    schemaVersion: 1 as const, policyVersion: "loop-planning-v1" as const, problemId: d.id, contentVersion: 1, kind: "template" as const,
    roles: Object.fromEntries(d.steps.map((s) => [s.role, stepId(s.role)])) as Record<string, string>,
    values: [...d.values],
    templates: d.steps.map((s) => ({ stepId: stepId(s.role), code: [...s.code], insert: s.insert ?? s.code[0], parent: s.parent ? stepId(s.parent) : null, slot: s.slot ?? 0 })),
    names: { vars: [...d.names.vars], attrs: [...(d.names.attrs ?? [])] },
    actions: { calculation: stepId(d.actions.calculation), storage: stepId(d.actions.storage), output: stepId(d.actions.output) },
  };
  const assessment = {
    schemaVersion: 1 as const, policyVersion: "loop-assessment-v1" as const, recognitionPolicyVersion: "loop-structural-v1" as const,
    problemId: d.id, contentVersion: 1, functionalTestId: id("test_stdout"), outputComparison: "exact" as const, objectiveId,
    requiredStepIds: steps.map((s) => s.id), kind: "template" as const, passMessage: d.pass, failMessage: d.fail,
  };
  return { problem, presentation, planning, assessment };
}

export const templateWorkspaces = topicDefinitions.map(buildTemplateWorkspace);
export type TemplateWorkspace = typeof templateWorkspaces[number];
