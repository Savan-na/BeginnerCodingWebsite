"use client";
import { useEffect,useState } from "react";
import type { ProblemDefinition } from "../../content/schema/problem";
import type { ExecutionResult } from "../../lib/contracts/runtime";
import { parsePythonStructure } from "../../lib/parser/python-parser";
import { recogniseProblem } from "../../lib/step-engine/recognise";
import { diagnoseBoundary } from "../../lib/step-engine/boundary-diagnosis";
/** Separate evidence-backed pedagogical paragraph; the raw/technical error stays unchanged. */
export function BoundaryFeedback({problem,source,result}:{problem:ProblemDefinition;source:string;result:ExecutionResult|null}) {
  const [finding,setFinding]=useState<ReturnType<typeof diagnoseBoundary>>(null);
  useEffect(() => {let cancelled=false;if(result && result.source===source)void parsePythonStructure(source).then((syntax) => {const value=diagnoseBoundary(source,problem,recogniseProblem(syntax,problem),{problemId:problem.id,contentVersion:problem.version,result});if(!cancelled)setFinding(value);}).catch(() => {if(!cancelled)setFinding(null);});return () => {cancelled=true;};},[source,result,problem]);
  if(!finding || finding.source!==source || finding.runId!==result?.runId)return null;
  return <div role="status" data-testid="boundary-diagnosis" data-rule-id={finding.ruleId} data-run-id={finding.runId}><h3>Check the final index</h3><p>{finding.explanation}</p><p>This Run reached index {finding.invalidIndex}; the last valid index is {finding.lastValidIndex}. Next Step can propose one boundary repair for you to review.</p></div>;
}
