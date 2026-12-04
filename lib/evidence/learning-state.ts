import { validateM12Bundle } from "../../content/m12-bundle";
import { validateObservation } from "./learning-observations";
import type { LearningEvidence, EvidenceState, EvidenceDimension, ScaffoldLevel } from "../contracts/learning-evidence";
import { EVIDENCE_POLICY, SCAFFOLD_POLICY } from "../contracts/learning-evidence";

const bundle=validateM12Bundle();
export const RECENT_OBSERVATIONS=12;
const levels:EvidenceState[]=["no-evidence","exploring","developing","reliable","independent"];
const key=(r:LearningEvidence)=>`${r.skillId}:${r.dimension}`;
const observationKey=(r:LearningEvidence)=>`${r.sessionId}:${r.taskId}:${r.kind==="code-arrange"?"arrangement":r.attemptId??r.id}:${r.runId??""}`;
export function successful(r:LearningEvidence){return r.outcome==="pass"&&(r.kind!=="workspace"||r.concept==="pass")&&!r.misconceptionRuleId;}
const noReveal=(r:LearningEvidence,all:readonly LearningEvidence[])=>r.assistance!=="code-revealing"&&!all.some(other=>other.attemptId!==null&&other.attemptId===r.attemptId&&other.revealingRequestCount>0);
export function transferQualifies(r:LearningEvidence,all:readonly LearningEvidence[]) {
  if(!r.transferSourceId||r.functional!=="pass"||r.concept!=="pass"||!noReveal(r,all)||r.completion!=="independent")return false;
  const source=all.find(s=>s.id===r.transferSourceId);
  return !!source&&successful(source)&&source.functional==="pass"&&source.concept==="pass"&&source.taskId!==r.taskId&&source.contextId!==r.contextId&&source.patternId===r.patternId&&source.skillId===r.skillId&&source.dimension===r.dimension&&bundle.registry.transfers.some(t=>t.sourceProblemId===source.taskId&&t.targetProblemId===r.taskId&&t.patternId===r.patternId);
}
export interface EvidenceAudit {
  policyVersion:typeof EVIDENCE_POLICY; skillId:string; dimension:EvidenceDimension; state:EvidenceState;
  needsReview:boolean; temporarySupport:boolean; rule:string; observationIds:string[]; taskIds:string[];
  assistance:string[]; contextIds:string[]; misconceptionIds:string[]; transferIds:string[]; recentIds:string[];
}
/** Collapse facets of the same observation conservatively: wrong indentation is
 * not erased by correct order. Repeated Runs of one task cannot earn Reliable. */
function groups(rows:readonly LearningEvidence[]) {
  const map=new Map<string,LearningEvidence[]>();
  for(const row of rows){const k=observationKey(row);map.set(k,[...(map.get(k)??[]),row]);}
  return [...map.values()].map(rows=>({rows,pass:rows.every(successful),partial:rows.some(r=>r.outcome!=="fail"),task:rows[0].taskId}));
}
function unresolvedIn(window:ReturnType<typeof groups>) {
  const rows=window.flatMap(g=>g.rows),rules=[...new Set(rows.flatMap(r=>r.misconceptionRuleId?[r.misconceptionRuleId]:[]))];
  return rules.some(rule=>{const failures=window.filter(g=>g.rows.some(r=>r.misconceptionRuleId===rule)),last=failures.at(-1)?.rows[0];return failures.length>=2&&!!last&&!rows.some(r=>successful(r)&&r.taskId===last.taskId&&r.occurredAt>last.occurredAt);});
}
export function deriveEvidence(all:readonly LearningEvidence[],skillId:string,dimension:EvidenceDimension):EvidenceAudit {
  const valid=all.map(validateObservation),rows=valid.filter(r=>r.skillId===skillId&&r.dimension===dimension).sort((a,b)=>a.occurredAt.localeCompare(b.occurredAt)||a.id.localeCompare(b.id));
  const recent=groups(rows).slice(-RECENT_OBSERVATIONS),recentRows=recent.flatMap(g=>g.rows);
  const contrary=recent.slice(-3).filter(g=>!g.pass),repeated=contrary.length>=2;
  const misconceptionIds=[...new Set(recentRows.flatMap(r=>r.misconceptionRuleId?[r.misconceptionRuleId]:[]))];
  const unresolved=unresolvedIn(recent);
  let state:EvidenceState=rows.length?"exploring":"no-evidence",rule=rows.length?"meaningful-observation":"no-valid-observation";
  // Promotion witnesses remain bounded and reproducible. Review never deletes
  // an earned state; repeated difficulty changes the support recommendation.
  const ordered=groups(rows);
  for(let end=1;end<=ordered.length;end++) {
    const window=ordered.slice(Math.max(0,end-RECENT_OBSERVATIONS),end), successes=window.filter(g=>g.pass), distinct=[...new Set(successes.map(g=>g.task))];
    const improving=window.some((g,i)=>i>0&&g.pass&&window.slice(0,i).some(p=>!p.pass));
    let next:EvidenceState="exploring",why="meaningful-observation";
    if(improving||successes.some(g=>g.rows.some(r=>r.kind==="workspace"&&r.completion==="supported"&&r.functional==="pass"&&r.concept==="pass"))){next="developing";why="improvement-or-supported-completion";}
    const blocked=unresolvedIn(window);
    if(distinct.length>=2&&!blocked){next="reliable";why="two-distinct-successful-tasks";
      if(successes.some(g=>g.rows.some(r=>r.kind==="workspace"&&r.completion==="independent"&&noReveal(r,valid)&&r.functional==="pass"&&r.concept==="pass"))&&successes.some(g=>g.rows.some(r=>transferQualifies(r,valid)))){next="independent";why="reliable-plus-no-reveal-authored-transfer";}}
    if(levels.indexOf(next)>levels.indexOf(state)){state=next;rule=why;}
  }
  if(unresolved)rule+=":unresolved-recent-misconception";
  return {policyVersion:EVIDENCE_POLICY,skillId,dimension,state,needsReview:contrary.length>0,temporarySupport:repeated||unresolved,rule,observationIds:rows.map(r=>r.id),taskIds:[...new Set(rows.map(r=>r.taskId))],assistance:[...new Set(rows.map(r=>r.assistance))],contextIds:[...new Set(rows.map(r=>r.contextId))],misconceptionIds,transferIds:rows.filter(r=>transferQualifies(r,valid)).map(r=>r.id),recentIds:recentRows.map(r=>r.id)};
}
/** Twelve recent observation groups plus at most three successful task groups
 * per skill/dimension. No unbounded historical scoring. Transfer source groups
 * are retained with their witness. Maximum 15 groups per pair. */
export function boundEvidence(input:readonly LearningEvidence[]):LearningEvidence[] {
  const unique=new Map<string,LearningEvidence>();for(const r of input){const safe=validateObservation(r);const previous=unique.get(safe.id);if(previous&&JSON.stringify(previous)!==JSON.stringify(safe))throw Error("Evidence ID conflict");unique.set(safe.id,safe);}
  const all=[...unique.values()].sort((a,b)=>a.occurredAt.localeCompare(b.occurredAt)||a.id.localeCompare(b.id)),keep=new Set<string>();
  for(const pair of new Set(all.map(key))) {
    const gs=groups(all.filter(r=>key(r)===pair)),recent=gs.slice(-RECENT_OBSERVATIONS);
    recent.forEach(g=>g.rows.forEach(r=>keep.add(r.id)));
    const transfer=gs.find(g=>g.pass&&g.rows.some(r=>transferQualifies(r,all)));
    const source=transfer?.rows.find(r=>r.transferSourceId)?.transferSourceId;
    const sourceGroup=source?gs.find(g=>g.rows.some(r=>r.id===source)):undefined;
    const witnesses=[...(sourceGroup?[sourceGroup]:[]),...(transfer?[transfer]:[])];
    for(const g of gs.filter(g=>g.pass))if(witnesses.length<3&&!witnesses.some(w=>w.task===g.task))witnesses.push(g);
    witnesses.forEach(g=>g.rows.forEach(r=>keep.add(r.id)));
  }
  const bounded=all.filter(r=>keep.has(r.id)),result:LearningEvidence[]=[];
  // Same Run can acquire additional help after a prior return. Keep first and
  // latest disclosure snapshots, without unlimited rows or invented new tasks.
  for(const pair of new Set(bounded.map(key)))for(const g of groups(bounded.filter(r=>key(r)===pair)))result.push(...(g.rows.length>2?[g.rows[0],g.rows.at(-1)!]:g.rows));
  return result.sort((a,b)=>a.occurredAt.localeCompare(b.occurredAt)||a.id.localeCompare(b.id));
}
export function appendObservations(old:readonly LearningEvidence[],incoming:readonly LearningEvidence[]) {
  const rows=[...old];
  for(const raw of incoming){let r=validateObservation(raw);if(rows.some(e=>e.id===r.id))continue;
    const earlier=rows.filter(e=>e.skillId===r.skillId&&e.dimension===r.dimension&&successful(e));
    const source=earlier.find(e=>e.functional==="pass"&&e.concept==="pass"&&e.contextId!==r.contextId&&e.patternId===r.patternId&&bundle.registry.transfers.some(t=>t.sourceProblemId===e.taskId&&t.targetProblemId===r.taskId));
    if(source&&r.kind==="workspace")r={...r,transferSourceId:source.id,rematch:source.assistance==="code-revealing",role:r.assistance==="code-revealing"?"rematch":"transfer"};
    else if(rows.some(e=>e.taskId===r.taskId&&(e.attemptId!==r.attemptId||e.sessionId!==r.sessionId)))r={...r,role:"retry"};
    rows.push(r);
  }
  return boundEvidence(rows);
}
export function scaffoldFor(rows:readonly LearningEvidence[],patternId:string,moreStructure=false) {
  const relevant=rows.filter(r=>r.patternId===patternId&&r.kind==="workspace"),pass=relevant.filter(r=>r.functional==="pass"&&r.concept==="pass"),independent=pass.filter(r=>r.completion==="independent"&&noReveal(r,rows));
  const distinct=new Set(pass.map(r=>r.attemptId)),contexts=new Set(pass.map(r=>r.contextId));
  const latest=pass.at(-1);
  const ipo=rows.some(r=>r.taskId==="micro_var_input_process_output"&&successful(r)&&r.assistance==="none");
  let level:ScaffoldLevel="guided",rule="unseen-or-insufficient-pattern";
  if(distinct.size>=2&&ipo&&latest?.completion==="independent"&&noReveal(latest,rows)){level="supported";rule="two-attempts-ipo-and-recent-no-reveal";}
  if(new Set(pass.map(r=>r.taskId)).size>=2&&contexts.size>=2&&independent.length){level="independent";rule="two-problems-new-context-and-no-reveal";}
  if(independent.some(r=>bundle.registry.transfers.some(t=>t.sourceProblemId===r.taskId))){level="transfer";rule="offer-authored-transfer-after-independent-attempt";}
  const temporarySupport=relevant.some(r=>deriveEvidence(rows,r.skillId,r.dimension).temporarySupport);
  if(moreStructure){level="guided";rule="learner-requested-structure";}
  return {policyVersion:SCAFFOLD_POLICY,level,rule,temporarySupport,helpAvailable:true as const};
}
/** Select a presentation for one authored workspace, not merely its pattern.
 * A transfer presentation belongs only to a declared target after its source
 * was completed without code reveal. Existing attempts pin this result. */
export function scaffoldForWorkspace(rows:readonly LearningEvidence[],problemId:string,patternId:string):ScaffoldLevel {
  const result=scaffoldFor(rows,patternId);
  if(result.level!=="transfer")return result.level;
  const eligible=bundle.registry.transfers.some(t=>t.targetProblemId===problemId&&t.patternId===patternId&&rows.some(r=>r.taskId===t.sourceProblemId&&r.patternId===patternId&&r.kind==="workspace"&&r.completion==="independent"&&r.functional==="pass"&&r.concept==="pass"&&noReveal(r,rows)));
  return eligible?"transfer":"independent";
}
