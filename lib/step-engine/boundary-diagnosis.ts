import type { ProblemDefinition } from "../../content/schema/problem";
import { boundaryRule } from "../../content/loops/boundary-rule";
import type { SemanticRecognition } from "../contracts/semantic";
import type { LatestRuntimeEvidence } from "../contracts/next-action";

/** A technical IndexError alone is never a pedagogical diagnosis. No execution or editing here. */
export function diagnoseBoundary(source:string,problem:ProblemDefinition,recognition:SemanticRecognition,latest?:LatestRuntimeEvidence) {
  const b=recognition.boundaryEvidence,r=latest?.result;
  if(problem.id!==boundaryRule.problemId || problem.version!==1 || !problem.misconceptionRuleIds?.includes(boundaryRule.id) || recognition.policyVersion!=="loop-structural-v1" || recognition.schemaVersion!==1 || recognition.source!==source || recognition.problemId!==problem.id || recognition.contentVersion!==problem.version || recognition.syntaxBlocked || recognition.issues.length || !b || b.kind!=="extra" || !b.values.length || b.values.some((v) => !Number.isInteger(v)) || !r || latest!.problemId!==problem.id || latest!.contentVersion!==problem.version || !r.runId || r.source!==source || r.status!=="failed" || r.error?.type!=="IndexError" || r.error.message!=="list index out of range" || r.error.line!==b.bodyRange.line || r.stdout!==b.expectedPrefix) return null;
  if([b.stopRange,b.bodyRange,b.loopRange].some((x) => !Number.isSafeInteger(x.start) || !Number.isSafeInteger(x.end) || x.start<0 || x.end<=x.start || x.end>source.length) || b.bodyRange.start<=b.stopRange.end || !source.slice(b.stopRange.start,b.stopRange.end).includes("+")) return null;
  // With this entire supported body and numeric literal list, stdout proves all
  // valid elements ran before the failing subscript. The range proves the next index.
  // In trace mode additionally require the actual captured exception state.
  if(r.mode==="trace" && !r.trace.some((e) => e.event==="exception" && e.line===b.bodyRange.line && e.locals[b.indexName]?.display===String(b.values.length))) return null;
  return {schemaVersion:1 as const,policyVersion:boundaryRule.evidencePredicate,ruleId:boundaryRule.id,source,problemId:problem.id,contentVersion:problem.version,runId:r.runId,invalidIndex:b.values.length,lastValidIndex:b.values.length-1,stopRange:{...b.stopRange},evidenceIds:[`runtime:${r.runId}:error`,...recognition.steps.flatMap((s) => s.evidence.map((e) => e.id))],explanation:boundaryRule.explanation};
}
