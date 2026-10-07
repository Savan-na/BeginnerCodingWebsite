import type { WorkspaceFindings } from "../contracts/workspace-findings";
import type { ExecutionResult } from "../contracts/runtime";
import type { ProblemDefinition } from "../../content/schema/problem";
import type { SemanticRecognition } from "../contracts/semantic";
import { diagnoseBoundary } from "../step-engine/boundary-diagnosis";
import { sameAssessmentSnapshot } from "../assessment/correlation";
/** Read-only bridge: exact authoritative findings, no new grading or exposure
 * calculation. Missing/stale runtime can never manufacture a misconception. */
export function bridgeWorkspaceFindings(findings:Pick<WorkspaceFindings,"assessment"|"classification">,problem:ProblemDefinition,recognition:SemanticRecognition|null,runtime:ExecutionResult|null):WorkspaceFindings {
  const value=structuredClone(findings),f=value.assessment?.functional;
  const current=!!f?.evidenceSnapshot&&sameAssessmentSnapshot(f.snapshot,f.evidenceSnapshot)&&f.runId===runtime?.runId&&f.snapshot.problemId===problem.id&&f.snapshot.contentVersion===problem.version;
  const diagnosis=current&&recognition&&runtime?diagnoseBoundary(f!.snapshot.source,problem,recognition,{problemId:problem.id,contentVersion:problem.version,result:runtime}):null;
  return {...value,diagnosis};
}
