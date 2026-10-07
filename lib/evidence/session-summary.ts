import { validateM12Bundle } from "../../content/m12-bundle";
import type { SessionRecord } from "../contracts/session";
import type { LearningEvidence } from "../contracts/learning-evidence";
import { deriveEvidence,scaffoldFor } from "./learning-state";
import { recommendExperience } from "./recommend-experience";
const bundle=validateM12Bundle();
export function sessionSummary(session:SessionRecord,rows:readonly LearningEvidence[]) {
  const own=rows.filter(r=>r.sessionId===session.id),pairs=[...new Set(own.map(r=>`${r.skillId}:${r.dimension}`))];
  const capabilities=pairs.map(pair=>{const row=own.find(r=>`${r.skillId}:${r.dimension}`===pair)!;const audit=deriveEvidence(rows,row.skillId,row.dimension);return {title:bundle.registry.skills.find(s=>s.id===row.skillId)!.title,dimension:row.dimension,audit};});
  const workspace=own.find(r=>r.kind==="workspace"),assisted=own.some(r=>r.assistance==="code-revealing");
  return {capabilities,assisted,hasTransfer:own.some(r=>r.role==="transfer"&&r.completion==="independent"&&r.functional==="pass"&&r.concept==="pass"),scaffold:workspace?scaffoldFor(rows,workspace.patternId):null,next:recommendExperience(rows,`next:${session.id}`),insufficient:!capabilities.length};
}
