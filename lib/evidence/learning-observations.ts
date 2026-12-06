import { validateM12Bundle } from "../../content/m12-bundle";
import { validateCodeArrangeActivities } from "../../content/interactions/code-arrange";
import type { SessionRecord } from "../contracts/session";
import { EVIDENCE_POLICY, learningEvidenceSchema, type LearningEvidence, type AssistanceBand } from "../contracts/learning-evidence";
import type { LocalAttemptRecord } from "../contracts/local-attempt";
import type { ProblemAssessment } from "../contracts/assessment";
import type { AttemptClassification } from "../contracts/attempt-classification";
import { historicalFinding } from "../persistence/local-lifecycle-policy";
import { validateSession } from "../session/state";
import { evaluateMicro } from "../content/evaluate-micro";
import type { diagnoseBoundary } from "../step-engine/boundary-diagnosis";

const bundle = validateM12Bundle(), labs = validateCodeArrangeActivities();
const bands: AssistanceBand[] = ["none", "reference", "reasoning", "strong-scaffold", "code-revealing"];
export function assistanceBand(c:AttemptClassification):AssistanceBand {
  if(c.revealingRequestCount>0)return "code-revealing";
  return c.nonRevealingHints.reduce<AssistanceBand>((highest,h)=>{
    const band:AssistanceBand=h.band==="reference"?"reference":h.band==="strong-scaffold"?"strong-scaffold":"reasoning";
    return bands.indexOf(band)>bands.indexOf(highest)?band:highest;
  },"none");
}
/** Authored response dimensions only. No timer or supplied-source execution credit. */
export function sessionObservations(input:SessionRecord):LearningEvidence[] {
  const s=validateSession(input), result:LearningEvidence[]=[];
  for(let index=0;index<s.tasks.length;index++) {
    const task=s.plan.tasks[index], state=s.tasks[index];
    if(state.status!=="finished"||task.kind==="workspace")continue;
    const m=bundle.micros.find(m=>m.id===task.contentId),p=bundle.problems.find(p=>p.id===task.contentId),content=m??p;
    if(!content)continue;
    const base={schemaVersion:1 as const,policyVersion:EVIDENCE_POLICY,sessionId:s.id,taskId:task.contentId,contentVersion:1 as const,attemptId:null,patternId:content.patternId,contextId:content.contextId,kind:task.kind,form:task.form,functional:null,concept:null,completion:null,revealingRequestCount:0,misconceptionRuleId:null,runId:null,sourceRevision:null,role:"first-attempt" as const,transferSourceId:null};
    if(task.kind==="micro"&&m) {
      const answers=s.events.filter(e=>e.taskIndex===index&&e.type==="interaction_answered"&&typeof e.correct==="boolean");
      for(const [n,event] of answers.entries())for(const skillId of [m.primarySkillId,...m.secondarySkillIds]) {
        if(!bundle.registry.skills.some(k=>k.id===skillId&&k.dimensions.includes(m.dimension)))continue;
        if(!event.response||evaluateMicro(m,event.response).correct!==event.correct)continue;
        result.push(learningEvidenceSchema.parse({...base,id:`${event.id}:${skillId}`,skillId,dimension:m.dimension,facet:"response",outcome:event.correct?"pass":"fail",assistance:"none",role:n?"retry":"first-attempt",occurredAt:event.occurredAt,syntaxRecall:null}));
      }
    } else if(task.kind==="code-arrange"&&state.lab) {
      const definition=labs.find(d=>d.contentId===task.contentId)!;
      const time=s.events.find(e=>e.type==="interaction_finished"&&e.taskIndex===index)?.occurredAt??s.startedAt;
      for(const skillId of definition.skillIds) {
        // The frozen accumulator skill has no decomposition dimension. Retain its
        // Lab findings in session data, without manufacturing a new dimension.
        if(!bundle.registry.skills.some(k=>k.id===skillId&&k.dimensions.includes(definition.dimension)))continue;
        for(const facet of ["order",...(definition.maxDepth>0?["indentation"]:[])] as const) {
          result.push(learningEvidenceSchema.parse({...base,id:`${s.id}:${index}:${skillId}:${facet}`,skillId,dimension:definition.dimension,facet,outcome:(facet==="order"?state.lab.orderPass:state.lab.indentationPass)?"pass":"fail",assistance:"strong-scaffold",occurredAt:time,syntaxRecall:"not-assessed-syntax-supplied"}));
        }
      }
    }
  }
  return result;
}
const implementedSkills=new Set(["create_assignment","print_result","update_value","store_calculated_result","collection_iteration","construct_loop","accumulator_update","detect_boundary_error"]);
/** Closing evidence is descriptive history, never a restored execution authority. */
export function workspaceObservations(s:SessionRecord,record:LocalAttemptRecord,assessment:ProblemAssessment|null,classification:AttemptClassification|null,now:string,diagnosis:ReturnType<typeof diagnoseBoundary>=null):LearningEvidence[] {
  // v1: the current workspace task. v2 (decision 0013): the practice's challenge, linked after the practice.
  const task=s.plan.tasks[s.index],challenge=s.plan.challenge?.contentId===record.problemId&&s.challenge?.attemptId===record.attemptId;
  if(!challenge&&(task.kind!=="workspace"||task.contentId!==record.problemId||s.tasks[s.index].attemptId!==record.attemptId))return [];
  const finding=historicalFinding(record,assessment,classification,now),p=bundle.problems.find(p=>p.id===record.problemId);
  if(!finding||!p||!classification||!assessment||finding.functionalStatus==="stale"||finding.functionalStatus==="not-run"||finding.functionalStatus==="unavailable"||assessment.concept.status==="unavailable")return [];
  const misconception=diagnosis&&diagnosis.source===record.source&&diagnosis.problemId===record.problemId&&diagnosis.contentVersion===record.contentVersion&&diagnosis.runId===finding.runId&&diagnosis.policyVersion==="indexed-length-plus-one-v1"?diagnosis.ruleId:null;
  const rows:LearningEvidence[]=[];
  for(const skillId of [p.primarySkillId,...p.secondarySkillIds]) {
    const skill=bundle.registry.skills.find(k=>k.id===skillId);
    if(!skill||(!implementedSkills.has(skillId)&&skillId!==p.primarySkillId))continue;
    // Source demonstrates construction/required objectives, not the learner's
    // unaided prediction, decomposition reasoning or interpretation of a trace.
    for(const dimension of skill.dimensions.filter(d=>d==="concept"||d==="implementation"||(skillId==="detect_boundary_error"&&d==="debugging/transfer"))) {
      const pass=finding.conceptStatus==="pass"&&(dimension==="concept"||finding.functionalStatus==="pass");
      rows.push(learningEvidenceSchema.parse({schemaVersion:1,policyVersion:EVIDENCE_POLICY,id:`${s.id}:${record.attemptId}:${record.sourceRevision}:${finding.runId}:${skillId}:${dimension}:${assistanceBand(classification)}:${finding.revealingRequestCount}`,sessionId:s.id,taskId:p.id,attemptId:record.attemptId,contentVersion:p.version,skillId,dimension,patternId:p.patternId,contextId:p.contextId,kind:"workspace",form:"Problem Workspace",facet:"objective",outcome:pass?"pass":finding.conceptStatus==="uncertain"||finding.conceptStatus==="pass"?"partial":"fail",assistance:assistanceBand(classification),role:"first-attempt",transferSourceId:null,functional:finding.functionalStatus,concept:finding.conceptStatus,completion:finding.completionKind,revealingRequestCount:finding.revealingRequestCount,misconceptionRuleId:skillId==="detect_boundary_error"?misconception:null,...(skillId==="detect_boundary_error"&&misconception&&diagnosis?{misconceptionPolicyVersion:diagnosis.policyVersion,misconceptionEvidenceIds:diagnosis.evidenceIds}:{}),runId:finding.runId,sourceRevision:record.sourceRevision,occurredAt:now,syntaxRecall:null}));
    }
  }
  return rows;
}
export function validateObservation(input:unknown):LearningEvidence {
  const r=learningEvidenceSchema.parse(input),skill=bundle.registry.skills.find(s=>s.id===r.skillId),m=bundle.micros.find(m=>m.id===r.taskId),p=bundle.problems.find(p=>p.id===r.taskId),content=m??p;
  if(!skill||!skill.dimensions.includes(r.dimension)||!content||content.version!==r.contentVersion||content.patternId!==r.patternId||content.contextId!==r.contextId)throw Error("Evidence references do not match frozen content");
  if(r.kind==="micro"&&(!m||![m.primarySkillId,...m.secondarySkillIds].includes(r.skillId)||m.dimension!==r.dimension||r.form!==m.form||r.facet!=="response"))throw Error("Undeclared micro evidence");
  if(r.kind==="code-arrange") {const d=labs.find(d=>d.contentId===r.taskId);if(!d||!d.skillIds.includes(r.skillId)||d.dimension!==r.dimension||r.syntaxRecall!=="not-assessed-syntax-supplied"||r.assistance!=="strong-scaffold"||!["order","indentation"].includes(r.facet)||(r.facet==="indentation"&&!d.maxDepth))throw Error("Undeclared supplied-code evidence");}
  if(r.kind==="workspace"&&(!p||![p.primarySkillId,...p.secondarySkillIds].includes(r.skillId)||r.facet!=="objective"||!r.attemptId||!r.runId))throw Error("Undeclared workspace evidence");
  if(r.kind==="workspace") {
    if(!["concept","implementation"].includes(r.dimension)&&!(r.skillId==="detect_boundary_error"&&r.dimension==="debugging/transfer"))throw Error("Runtime does not prove unaided prediction or decomposition");
    if(r.outcome==="pass"&&(r.concept!=="pass"||(r.dimension!=="concept"&&r.functional!=="pass")))throw Error("Unsupported workspace success");
    if(r.completion!=="incomplete"&&(r.functional!=="pass"||r.concept!=="pass"))throw Error("Missing required completion results");
    if(r.revealingRequestCount>0&&r.assistance!=="code-revealing"||r.completion==="independent"&&r.revealingRequestCount>0)throw Error("Conflicting assistance history");
  }
  if(r.misconceptionRuleId&&(r.taskId!=="collection_boundary_repair"||r.skillId!=="detect_boundary_error"||r.functional!=="fail"||r.misconceptionPolicyVersion!=="indexed-length-plus-one-v1"||!r.misconceptionEvidenceIds?.includes(`runtime:${r.runId}:error`)))throw Error("Unsupported misconception");
  return r;
}
