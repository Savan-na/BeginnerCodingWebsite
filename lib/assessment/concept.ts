import type { ProblemDefinition } from "../../content/schema/problem";
import type { ArithmeticAssessmentProfile, ArithmeticOnlyAssessmentProfile } from "../../content/variables/workspace-profiles";
import type { AssessmentSnapshot, ConceptAssessment, ConceptAssessmentEvidence } from "../contracts/assessment";
import type { SemanticEvidence, SemanticRecognition } from "../contracts/semantic";
import { sameAssessmentSnapshot } from "./correlation";

/** Find one coherent input → addition → distinct storage → output evidence chain. */
function objectiveChain(recognition: SemanticRecognition, profile: ArithmeticOnlyAssessmentProfile): string[] | null {
  const step = (id: string) => recognition.steps.find((step) => step.stepId === id)!;
  const valid = (e: SemanticEvidence) => Number.isInteger(e.range.start) && Number.isInteger(e.range.end) &&
    e.range.start >= 0 && e.range.end > e.range.start && e.range.end <= recognition.source.length &&
    e.id === `syntax:${e.range.start}:${e.range.end}:${e.nodeType}`;
  const inputs = profile.inputStepIds.map((id) => step(id).evidence.filter((e) => valid(e) && e.nodeType === "assignment"));
  for (const first of inputs[0]) for (const second of inputs[1]) {
    if (first.id === second.id || first.range.end > second.range.start) continue;
    for (const calculation of recognition.actions.calculation.evidence) {
      if (!valid(calculation) || calculation.nodeType !== "binary_operator" || calculation.dependencyIds.length !== 2 ||
          ![first, second].every((e) => calculation.dependencyIds.includes(e.id) && e.range.end <= calculation.range.start)) continue;
      for (const stored of step(profile.storageStepId).evidence) {
        if (!valid(stored) || stored.nodeType !== "assignment" || stored.dependencyIds.length !== 3 ||
            ![first, second, calculation].every((e) => stored.dependencyIds.includes(e.id)) ||
            stored.range.start > calculation.range.start || stored.range.end < calculation.range.end || second.range.end > stored.range.start) continue;
        const output = step(profile.outputStepId).evidence.find((e) => valid(e) && e.nodeType === "call" &&
          e.dependencyIds.length === 1 && e.dependencyIds[0] === stored.id && e.range.start >= stored.range.end);
        if (output) return [first.id, second.id, calculation.id, stored.id, output.id];
      }
    }
  }
  return null;
}

/** Called with a validated profile. Runtime outcome and assistance are intentionally not inputs. */
export function assessConcept(snapshot: AssessmentSnapshot, problem: ProblemDefinition, profile: ArithmeticAssessmentProfile, evidence?: ConceptAssessmentEvidence): ConceptAssessment {
  const ids = problem.conceptObjectives.filter((objective) => objective.required).map((objective) => objective.id);
  const recognition = evidence?.recognition;
  const verdict = (status: ConceptAssessment["status"], reason: string, evidenceIds: string[] = []): ConceptAssessment => ({
    snapshot, status, requiredObjectiveIds: ids, satisfiedObjectiveIds: status === "pass" ? ids : [],
    missingObjectiveIds: status === "fail" ? ids : [], uncertainObjectiveIds: status === "uncertain" || status === "unavailable" ? ids : [],
    evidenceIds, recognitionPolicyVersion: recognition?.policyVersion ?? null, reason,
  });
  if (!evidence) return verdict("unavailable", "Checking the current code structure…");
  if (!sameAssessmentSnapshot(snapshot, evidence.snapshot) || (recognition && (recognition.source !== snapshot.source ||
      recognition.problemId !== problem.id || recognition.contentVersion !== problem.version))) {
    return verdict("unavailable", "Earlier structural evidence cannot assess the current code. Waiting for fresh analysis.");
  }
  if (!recognition) return verdict("unavailable", "Structural analysis is unavailable. Your source is preserved and Run remains available.");
  if (recognition.schemaVersion !== 1 || recognition.policyVersion !== profile.recognitionPolicyVersion ||
      recognition.steps.length !== problem.steps.length || new Set(recognition.steps.map((step) => step.stepId)).size !== problem.steps.length ||
      problem.steps.some((authored) => {
        const step = recognition.steps.find((step) => step.stepId === authored.id);
        return !step || step.recogniserId !== authored.recogniserId || step.prerequisiteIds.length !== authored.prerequisiteIds.length ||
          !authored.prerequisiteIds.every((id) => step.prerequisiteIds.includes(id));
      })) return verdict("unavailable", "The structural evidence does not match this problem's assessment contract.");
  if (recognition.issues.some((issue) => issue.kind === "unsupported" || issue.kind === "ambiguous") ||
      recognition.steps.some((step) => step.status === "uncertain" || step.confidence !== "high") ||
      Object.values(recognition.actions).some((action) => action.status === "uncertain" || action.confidence !== "high")) {
    return verdict("uncertain", "This code uses a form the current recogniser cannot assess confidently. This does not mean the Python is wrong; you can still Run it.");
  }
  if ("requiredStepIds" in profile) {
    const completed=recognition.steps.filter((s) => s.status==="completed");
    const valid=completed.every((s) => s.prerequisitesSatisfied && s.evidence.length && s.evidence.every((e) =>
      Number.isSafeInteger(e.range.start) && Number.isSafeInteger(e.range.end) && e.range.start>=0 &&
      e.range.end>e.range.start && e.range.end<=snapshot.source.length &&
      e.id===`syntax:${e.range.start}:${e.range.end}:${e.nodeType}` &&
      s.prerequisiteIds.every((id) => completed.find((p) => p.stepId===id)?.evidence.some((p) => e.dependencyIds.includes(p.id)))));
    if(profile.requiredStepIds.every((id) => completed.some((s) => s.stepId===id)) && !valid) return verdict("uncertain","The completed-action evidence does not establish a coherent prerequisite chain. Reanalyse before a confident concept check.");
    if(profile.requiredStepIds.every((id) => completed.some((s) => s.stepId===id)) && valid) return verdict("pass","passMessage" in profile && typeof profile.passMessage==="string" ? profile.passMessage : profile.kind==="savings" ? "The while loop tests the savings total, its body adds to that total and counts each week, and the count is printed after the loop." : profile.kind==="average" ? "The same non-empty collection supplies SUM and COUNT, a distinct stored average, and output of that average. This is not explicit-loop evidence." : profile.kind==="accumulator" ? "The code initialises once, visits the collection, adds each item to the previous total and prints the final total after the loop." : profile.kind==="boundary" ? "The indexed loop stops at the proved collection length and prints each valid element." : "The collection loop performs the required print action for every current item.",completed.flatMap((s) => s.evidence.map((e) => e.id)));
    return verdict("fail","failMessage" in profile && typeof profile.failMessage==="string" ? profile.failMessage : profile.kind==="savings" ? "Not yet: a while loop whose condition tests the total, whose body adds to the total and counts each week, and a count printed after the loop is not all demonstrated." : profile.kind==="average" ? "Not yet: the builtin SUM, COUNT, distinct stored division and output relationship is incomplete." : profile.kind==="accumulator" ? "Not yet: the once-only initialisation, explicit repeated addition and final output relationship is incomplete." : profile.kind==="boundary" ? "Not yet: the supported indexed output needs a safe exclusive collection boundary." : "Not yet: an explicit collection loop with the required body output is not demonstrated.",completed.flatMap((s) => s.evidence.map((e) => e.id)));
  }
  if (recognition.steps.every((step) => step.status === "completed")) {
    if (Object.values(recognition.actions).some((action) => action.status !== "completed")) return verdict("uncertain", "The structural evidence contains inconsistent action results. A confident concept check is not available.");
    const chain = objectiveChain(recognition, profile);
    return chain ? verdict("pass", profile.policyVersion === "addition-assessment-v1" ? "The code adds two numeric inputs, stores their sum in a distinct variable, and prints that stored result." : "The code multiplies two numeric inputs, stores their product in a distinct variable, and prints that stored result.", chain)
      : verdict("uncertain", "The evidence does not establish one connected input, calculation, storage and output relationship.");
  }
  const storage = recognition.steps.find((step) => step.stepId === profile.storageStepId)!;
  const direct = recognition.actions.calculation.status === "completed" && recognition.actions.output.status === "completed" && storage.status !== "completed";
  return verdict("fail", direct
    ? "Not yet: the calculation is printed directly instead of first being stored in a distinct result variable."
    : storage.status === "completed"
      ? (profile.policyVersion === "addition-assessment-v1" ? "Not yet: the stored sum also needs to be printed through that result variable." : "Not yet: the stored product also needs to be printed through that result variable.")
      : (profile.policyVersion === "addition-assessment-v1" ? "Not yet: the current code does not demonstrate adding two numeric inputs, storing the sum in a distinct variable, then printing it." : "Not yet: the current code does not demonstrate multiplying two numeric inputs, storing the product in a distinct variable, then printing it."),
  recognition.steps.filter((step) => step.status === "completed").flatMap((step) => step.evidence.map((e) => e.id)));
}
