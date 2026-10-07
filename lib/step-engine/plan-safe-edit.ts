import { collectionWorkspace } from "../../content/families/workspaces";
import { planCollectionEdit } from "./plan-collections";
import { planningFor, operatorFor, recognitionPolicyFor } from "../../content/variables/workspace-profiles";
import { validateArithmeticPlanning } from "../../content/schema/arithmetic-profile";
import type { CandidateOperation, EditPlan, PlanningInput, StructuralParser } from "../contracts/edit-plan";
import type { SemanticEvidence, SyntaxNode } from "../contracts/semantic";
import type { HintCategory } from "../contracts/learning";
import { recogniseProblem, isRecognitionCurrent } from "./recognise";
import { selectNextAction, isProposalCurrent } from "./select-next-action";

export const PLANNER_POLICY = "safe-edit-planner-v1" as const;
const named = (n: SyntaxNode) => n.children.filter((c) => c.named && c.type !== "comment");
const field = (n: SyntaxNode, name: string) => n.children.find((c) => c.field === name);
const equal = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** Single operation on a string copy, never an editor operation. */
export function candidateSource(source: string, edit: CandidateOperation) {
  if (!Number.isInteger(edit.start) || !Number.isInteger(edit.end) || edit.start < 0 || edit.end < edit.start || edit.end > source.length) throw new Error("Invalid candidate range");
  return source.slice(0, edit.start) + edit.text + source.slice(edit.end);
}

export async function planSafeEdit(input: PlanningInput, parse: StructuralParser): Promise<EditPlan> {
  if(collectionWorkspace(input.problem)) return planCollectionEdit(input,parse);
  const { source, problem, recognition, proposal, latestRuntime, selection } = input;
  const profile = planningFor(problem), operator = operatorFor(problem);
  const currentProposal = selectNextAction(source, problem, recognition, latestRuntime);
  const base = {
    schemaVersion: 1 as const, plannerPolicyVersion: PLANNER_POLICY, authoringPolicyVersion: profile.policyVersion,
    recognitionPolicyVersion: recognitionPolicyFor(problem), selectorPolicyVersion: "read-only-next-action-v1" as const,
    source, problemId: problem.id, contentVersion: problem.version, latestRunId: currentProposal.latestRunId,
    selection: selection ? { ...selection } : null, proposal: currentProposal,
  };
  function fallback(reason: string, category: HintCategory = "logic"): EditPlan {
    const hint = problem.hints.find((h) => h.category === category);
    return { ...base, kind: "hint-fallback", reason, hintId: hint?.id ?? null, category: hint?.category ?? null };
  }
  if (!isRecognitionCurrent(recognition, source, problem) || !isProposalCurrent(proposal, source, problem, latestRuntime) || !equal(proposal, currentProposal)) {
    return fallback("Recognition or proposal is stale or inconsistent. Reanalyse before planning an edit.");
  }
  if (selection && (selection.source !== source || !Number.isInteger(selection.start) || !Number.isInteger(selection.end) || selection.start < 0 || selection.end < selection.start || selection.end > source.length)) return fallback("Selection context is stale or invalid.");
  if (problem.id !== profile.problemId || problem.version !== profile.contentVersion) return fallback("No version-matching authored planning profile is available.");
  if (proposal.kind === "hint") return fallback(proposal.explanation, proposal.category ?? "logic");
  if (proposal.kind === "runtime-recovery") return fallback("A NameError does not uniquely identify the intended correction. Inspect the authored variables help; no typo correction is guessed.", "variables");
  try {
    validateArithmeticPlanning(profile, problem);
    const snapshot = await parse(source);
    if (snapshot.source !== source) return fallback("Parser snapshot is not correlated to the requested source.");
    const fresh = recogniseProblem(snapshot, problem);
    if (!equal(fresh, recognition)) return fallback("Recognition does not agree with a fresh structural parse.");
    if (proposal.kind === "none") return { ...base, kind: "no-edit", reason: "All authored semantic steps are structurally present; no edit is planned." };
    const all: SyntaxNode[] = [];
    const pending = [snapshot.root];
    while (pending.length) { const n = pending.pop()!; all.push(n); pending.push(...n.children); }
    const raw = (n: SyntaxNode) => source.slice(n.range.start, n.range.end);
    const occupied = new Set(all.filter((n) => n.type === "identifier").map((n) => raw(n).normalize("NFKC")));
    function newName(preferred: string) {
      let name = preferred;
      for (let suffix = 2; occupied.has(name.normalize("NFKC")); suffix++) name = `${preferred}_${suffix}`;
      return name;
    }
    const nodeFor = (e: SemanticEvidence) => all.find((n) => n.type === e.nodeType && n.range.start === e.range.start && n.range.end === e.range.end);
    function assignmentFor(id: string) {
      const step = fresh.steps.find((s) => s.stepId === id);
      if (step?.status !== "completed" || step.confidence !== "high" || step.evidence.length !== 1) return null;
      const node = nodeFor(step.evidence[0]), left = node && field(node, "left");
      return node?.type === "assignment" && left?.type === "identifier" ? { node, left, evidence: step.evidence[0], name: raw(left) } : null;
    }
    const inputs = profile.inputs.map((p) => assignmentFor(p.stepId));
    let stepId: string, edit: CandidateOperation, repair = false, reason: string;
    if (proposal.kind === "syntax-recovery") {
      // Only a terminal ERROR with exactly `target = known_input +` is constrained.
      const errors = named(snapshot.root).filter((n) => n.type === "ERROR");
      if (errors.length !== 1 || inputs.some((a) => !a)) return fallback("The unfinished action is not uniquely constrained by two verified input definitions.", "variables");
      const error = errors[0], tokens = error.children.filter((n) => n.type !== "comment");
      if (tokens.length !== 4 || tokens[0].type !== "identifier" || tokens[1].type !== "=" || tokens[2].type !== "identifier" || tokens[3].type !== operator ||
          named(snapshot.root).some((n) => n.range.start > error.range.start && n.type !== "ERROR") || !/^\s*(?:#[^\r\n]*(?:\r?\n\s*)?)*$/.test(source.slice(error.range.end))) {
        return fallback("This partial syntax has more than one reasonable completion. Use authored reasoning rather than a guessed repair.", "logic");
      }
      const target = raw(tokens[0]).normalize("NFKC"), operand = raw(tokens[2]).normalize("NFKC");
      const known = inputs.map((a) => a!);
      if (known.some((a) => a.name.normalize("NFKC") === target) || ["print", "__builtins__"].includes(target) || !known.some((a) => a.name.normalize("NFKC") === operand)) return fallback("The partial assignment does not uniquely express a distinct stored sum.", "variables");
      const other = known.find((a) => a.name.normalize("NFKC") !== operand)!;
      stepId = profile.storageStepId; edit = { start: tokens[3].range.end, end: tokens[3].range.end, text: ` ${other.name}` };
      repair = true; reason = operator === "+" ? "Complete this existing addition with the other verified input, keeping the learner's target name. Explicit acceptance is required." : "Complete this existing multiplication with the other verified input, keeping the learner's target name. Explicit acceptance is required.";
    } else {
      if (snapshot.root.hasError || proposal.kind !== "semantic") return fallback("Source is not safe for semantic insertion.");
      stepId = proposal.stepId;
      let anchor: SyntaxNode | null = null, statement: string;
      if (stepId === profile.inputs[0].stepId) statement = `${newName(profile.inputs[0].defaultName)} = ${profile.inputs[0].value}`;
      else if (stepId === profile.inputs[1].stepId) {
        if (!inputs[0]) return fallback("The first input's variable provenance is not verified.", "variables");
        let rhs = field(inputs[0].node, "right");
        while (rhs?.type === "parenthesized_expression") rhs = named(rhs)[0];
        if (!rhs || !["integer", "float"].includes(rhs.type)) return fallback("The missing fixed input cannot be chosen from this value expression.", "variables");
        const value = Number(raw(rhs).replaceAll("_", ""));
        const missing = profile.inputs.find((p) => p.value !== value);
        if (!profile.inputs.some((p) => p.value === value) || !missing) return fallback("The existing input does not uniquely identify the missing authored fixed value.", "variables");
        statement = `${newName(profile.inputs[1].defaultName)} = ${missing.value}`; anchor = inputs[0].node;
      } else if (stepId === profile.storageStepId) {
        if (inputs.some((a) => !a)) return fallback("Both input names and their source definitions must be uniquely verified.", "variables");
        const known = inputs.map((a) => a!);
        statement = `${newName(profile.resultName)} = ${known[0].name} ${operator} ${known[1].name}`;
        anchor = known.reduce((a, b) => a.node.range.end > b.node.range.end ? a : b).node;
      } else if (stepId === profile.outputStepId) {
        const stored = assignmentFor(profile.storageStepId);
        if (!stored) return fallback("The stored-result provenance is not uniquely verified.", "tools");
        statement = `print(${stored.name})`; anchor = stored.node;
      } else return fallback("No authored one-action template exists for this step.");
      // `print` appears as an identifier in normal calls, so only binding it is unsafe.
      if (stepId === profile.outputStepId && all.some((n) => n.type === "assignment" && field(n, "left")?.type === "identifier" && raw(field(n, "left")!).normalize("NFKC") === "print")) return fallback("The print name is bound in learner source.", "tools");
      const hasCRLF = source.includes("\r\n");
      if (source.includes("\r") && (!hasCRLF || source.replaceAll("\r\n", "").includes("\r")) || hasCRLF && source.replaceAll("\r\n", "").includes("\n")) return fallback("Mixed or unsupported line endings make this placement uncertain.", "structure");
      const eol = hasCRLF ? "\r\n" : "\n";
      let position = source.length, prefix = source && !source.endsWith("\n") ? eol : "";
      if (anchor) {
        const startLine = source.lastIndexOf("\n", anchor.range.start - 1) + 1;
        const newline = source.indexOf("\n", anchor.range.end);
        const endLine = newline < 0 ? source.length : newline - (source[newline - 1] === "\r" ? 1 : 0);
        if (source.slice(startLine, anchor.range.start).trim() || !/^[ \t]*(?:#[^\r\n]*)?$/.test(source.slice(anchor.range.end, endLine))) return fallback("The dependency shares a statement line or has ambiguous placement. Preserve it and use authored code-structure help.", "structure");
        position = newline < 0 ? source.length : newline + 1;
        prefix = newline < 0 ? eol : "";
      }
      edit = { start: position, end: position, text: `${prefix}${statement}${eol}` }; reason = proposal.explanation;
    }
    const after = candidateSource(source, edit);
    const candidate = await parse(after);
    if (candidate.source !== after || candidate.root.hasError) return fallback("Candidate reparse did not establish correlated valid syntax.");
    const result = recogniseProblem(candidate, problem);
    const beforeIds = fresh.steps.filter((s) => s.status === "completed").map((s) => s.stepId);
    const afterIds = result.steps.filter((s) => s.status === "completed").map((s) => s.stepId);
    const advanced = afterIds.filter((id) => !beforeIds.includes(id));
    if (result.steps.some((s) => s.status === "uncertain") || beforeIds.some((id) => !afterIds.includes(id)) || advanced.length !== 1 || advanced[0] !== stepId) return fallback("Candidate recognition did not advance exactly the intended action while preserving prior completed steps.");
    if (after.slice(0, edit.start) !== source.slice(0, edit.start) || after.slice(edit.start + edit.text.length) !== source.slice(edit.end)) return fallback("Candidate preservation checks failed.");
    const authored = problem.steps.find((s) => s.id === stepId)!;
    return { ...base, kind: repair ? "repair-proposal" : "candidate-edit", stepId, edit, reason, requiresAcceptance: repair,
      prerequisiteIds: [...authored.prerequisiteIds], evidenceIds: [...new Set([...proposal.evidenceIds, ...authored.prerequisiteIds.flatMap((id) => fresh.steps.find((s) => s.stepId === id)!.evidence.map((e) => e.id))])],
      expectedEffect: "complete-selected-semantic-step", validation: { syntax: "parseable", advancedStepIds: [stepId], preservedStepIds: beforeIds } };
  } catch { return fallback("Parsing or candidate validation was unavailable. Keep the source and use authored help."); }
}

export function isPlanCurrent(plan: EditPlan, input: Omit<PlanningInput, "recognition" | "proposal">) {
  const profile = collectionWorkspace(input.problem)?.planning ?? planningFor(input.problem);
  return plan.schemaVersion === 1 && plan.plannerPolicyVersion === PLANNER_POLICY && plan.authoringPolicyVersion === profile.policyVersion &&
    plan.source === input.source && plan.problemId === input.problem.id && plan.contentVersion === input.problem.version &&
    plan.recognitionPolicyVersion === recognitionPolicyFor(input.problem) && plan.selectorPolicyVersion === "read-only-next-action-v1" &&
    plan.latestRunId === plan.proposal.latestRunId && equal(plan.selection, input.selection ?? null) && isProposalCurrent(plan.proposal, input.source, input.problem, input.latestRuntime);
}
