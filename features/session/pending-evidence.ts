import type { LearningEvidence } from "../../lib/contracts/learning-evidence";
import { appendObservations } from "../../lib/evidence/learning-state";
// Bounded visit-only closing observations. No source or trace; never recreate a
// deleted session. The durable writer still verifies that its session exists.
const pending=new Map<string,LearningEvidence[]>();
export function rememberEvidence(sessionId:string,rows:readonly LearningEvidence[]){pending.set(sessionId,appendObservations(pending.get(sessionId)??[],rows));if(pending.size>8)pending.delete(pending.keys().next().value!);}
export function pendingEvidence(sessionId:string){return structuredClone(pending.get(sessionId)??[]);}
export function clearPendingEvidence(sessionId:string){pending.delete(sessionId);}
