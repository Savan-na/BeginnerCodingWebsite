import { diagnoseBoundary } from "./boundary-diagnosis";
import type { ProblemDefinition } from "../../content/schema/problem";
import type { SemanticRecognition } from "../contracts/semantic";
import type { LatestRuntimeEvidence, NextActionProposal } from "../contracts/next-action";
import type { HintCategory } from "../contracts/learning";
import { isRecognitionCurrent } from "./recognise";

export const SELECTOR_POLICY = "read-only-next-action-v1" as const;
import { recognitionPolicyFor } from "../../content/variables/workspace-profiles";
function matchingRuntime(source: string, problem: ProblemDefinition, latest?: LatestRuntimeEvidence) {
  return latest && latest.problemId === problem.id && latest.contentVersion === problem.version && latest.result.source === source && latest.result.runId
    ? latest.result : null;
}

/** Select descriptive intent only. No generated code, edit ranges or editor APIs. */
export function selectNextAction(source: string, problem: ProblemDefinition, recognition: SemanticRecognition, latest?: LatestRuntimeEvidence): NextActionProposal {
  const runtime = matchingRuntime(source, problem, latest);
  const base = { schemaVersion: 1 as const, selectorPolicyVersion: SELECTOR_POLICY, recognitionPolicyVersion: recognitionPolicyFor(problem),
    source, problemId: problem.id, contentVersion: problem.version, latestRunId: runtime?.runId ?? null,
    prerequisiteIds: [] as string[], evidenceIds: [] as string[] };
  function hint(explanation: string, category: HintCategory, stepId?: string): NextActionProposal {
    const linked = problem.hints.filter((h) => !stepId || h.linkedStepIds.includes(stepId));
    const authored = linked.find((h) => h.category === category) ?? linked[0] ?? problem.hints.find((h) => h.category === category) ?? problem.hints[0];
    return { ...base, kind: "hint", status: authored ? "fallback" : "unavailable", confidence: "low", futureChange: "none",
      explanation, hintId: authored?.id ?? null, category: authored?.category ?? null };
  }
  if (!isRecognitionCurrent(recognition, source, problem) || recognition.schemaVersion !== 1 || recognition.policyVersion !== recognitionPolicyFor(problem)) {
    return hint("Recognition does not match the current source or supported version. Reanalyse before choosing an action; authored help remains available.", "logic");
  }
  const byId = new Map(recognition.steps.map((step) => [step.stepId, step]));
  const authoredIds = new Set(problem.steps.map((step) => step.id));
  if (authoredIds.size !== problem.steps.length || byId.size !== problem.steps.length || recognition.steps.length !== problem.steps.length || problem.steps.some((step) => {
    const evidence = byId.get(step.id);
    return !evidence || evidence.recogniserId !== step.recogniserId ||
      evidence.prerequisiteIds.length !== step.prerequisiteIds.length || !step.prerequisiteIds.every((id) => authoredIds.has(id) && evidence.prerequisiteIds.includes(id));
  })) return hint("The recognition and authored graph do not agree. A safe action cannot be selected from these references.", "logic");

  if (recognition.syntaxBlocked || recognition.issues.some((issue) => issue.kind === "syntax")) {
    const index = recognition.issues.findIndex((issue) => issue.kind === "syntax");
    return { ...base, kind: "syntax-recovery", status: "proposed", confidence: "high", recoveryReason: "incomplete-syntax", futureChange: "completion",
      evidenceIds: [index >= 0 ? `recognition:issue:${index}` : "recognition:syntaxBlocked"],
      explanation: "Complete the unfinished or malformed current Python action before adding another programming step." };
  }
  const boundary=diagnoseBoundary(source,problem,recognition,latest);
  if(boundary) return {...base,kind:"runtime-recovery",status:"proposed",confidence:"high",recoveryReason:"supported-boundary-overrun",futureChange:"repair",evidenceIds:boundary.evidenceIds,explanation:boundary.explanation};
  if (runtime && runtime.status !== "finished") {
    const error = runtime.error;
    if (runtime.status === "failed" && error?.type === "NameError" && error.line !== null && Number.isInteger(error.line) && error.line >= 1 && error.line <= source.split("\n").length && /^name '.+' is not defined$/.test(error.message)) {
      return { ...base, kind: "runtime-recovery", status: "proposed", confidence: "high", recoveryReason: "matching-name-error", futureChange: "repair",
        evidenceIds: [`runtime:${runtime.runId}:error`], explanation: `Inspect the undefined name reported by this Run on line ${error.line}; resolve that name before continuing the plan.` };
    }
    return hint("The matching Run reports a blocker outside the supported recovery rule. Use the authored Python tools help while inspecting the original runtime feedback.", "tools");
  }
  if (recognition.steps.some((step) => step.status === "uncertain" || step.confidence !== "high") || recognition.issues.some((issue) => issue.kind === "unsupported" || issue.kind === "ambiguous")) {
    return hint("The current source has unsupported or ambiguous semantic evidence. Review the authored programming logic; no next programming action is guessed.", "logic");
  }
  if (recognition.issues.some((issue) => issue.kind === "dependency")) {
    return hint("A name or value dependency is not verified at its point of use. Review the authored variables help before adding another action.", "variables");
  }
  const completed = new Set(recognition.steps.filter((step) => step.status === "completed" && step.confidence === "high").map((step) => step.stepId));
  if (recognition.steps.some((step) => step.status === "completed" && (!step.evidence.length || step.prerequisiteIds.some((id) => !completed.has(id))))) {
    return hint("Completed-step evidence is inconsistent with its prerequisites. Reanalyse before proposing another action.", "logic");
  }
  if (problem.steps.length > 0 && problem.steps.every((step) => completed.has(step.id))) {
    return { ...base, kind: "none", status: "structurally-complete", confidence: "high", futureChange: "none",
      evidenceIds: recognition.steps.flatMap((step) => step.evidence.map((e) => e.id)),
      explanation: "All authored semantic steps are structurally present. No further semantic action is proposed; functional correctness and attempt completion remain separate." };
  }
  const candidate = problem.steps.find((step) => !completed.has(step.id) && step.prerequisiteIds.every((id) => completed.has(id)));
  if (!candidate) return hint("No unmet action has verified prerequisites. Review the authored programming logic instead of guessing an order.", "logic");
  if(candidate.recogniserId==="safe_collection_boundary") return hint("Inspect the current boundary failure with Run before requesting a supported repair. No boundary correction is guessed without matching execution evidence.","logic",candidate.id);
  const evidence = byId.get(candidate.id)!;
  if (evidence.status !== "absent" && evidence.status !== "incomplete") return hint("The next candidate is not confidently understood. Review its authored reasoning first.", "logic", candidate.id);
  return { ...base, kind: "semantic", status: "proposed", confidence: "high", stepId: candidate.id,
    futureChange: evidence.status === "incomplete" ? "completion" : "insertion",
    explanation: `${candidate.goal}. ${candidate.why}`, prerequisiteIds: [...candidate.prerequisiteIds],
    evidenceIds: [...new Set([...candidate.prerequisiteIds.flatMap((id) => byId.get(id)!.evidence.map((item) => item.id)), ...evidence.evidence.map((item) => item.id)])] };
}

export function isProposalCurrent(proposal: NextActionProposal, source: string, problem: ProblemDefinition, latest?: LatestRuntimeEvidence) {
  return proposal.schemaVersion === 1 && proposal.selectorPolicyVersion === SELECTOR_POLICY && proposal.recognitionPolicyVersion === recognitionPolicyFor(problem) &&
    proposal.source === source && proposal.problemId === problem.id && proposal.contentVersion === problem.version &&
    proposal.latestRunId === (matchingRuntime(source, problem, latest)?.runId ?? null);
}
