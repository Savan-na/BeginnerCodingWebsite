import type { ProblemAssessment } from "./assessment";
import type { AttemptClassification } from "./attempt-classification";
import type { diagnoseBoundary } from "../step-engine/boundary-diagnosis";
export interface WorkspaceFindings {assessment:ProblemAssessment|null;classification:AttemptClassification|null;diagnosis:ReturnType<typeof diagnoseBoundary>}
export type WorkspaceFindingsReader=()=>Promise<WorkspaceFindings|null>;
