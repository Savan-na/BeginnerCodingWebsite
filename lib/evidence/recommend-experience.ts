import { validateM12Bundle } from "../../content/m12-bundle";
import { RECOMMENDATION_POLICY, type LearningEvidence } from "../contracts/learning-evidence";
import { planSession, firstEligibility } from "../session/planner";
import type { Eligibility, SessionPlan } from "../contracts/session";
import { deriveEvidence, successful } from "./learning-state";
import { validateObservation } from "./learning-observations";

const bundle=validateM12Bundle();
export function evidenceEligibility(input:readonly LearningEvidence[]):Eligibility {
  const rows=input.map(validateObservation);
  if(!rows.length)return {...firstEligibility};
  const oriented=new Set<string>();
  for(const r of rows) {
    if(r.kind==="micro"||r.kind==="code-arrange") {
      const m=bundle.micros.find(m=>m.id===r.taskId);
      if(m){oriented.add(m.primarySkillId);if(m.id==="micro_var_input_process_output")oriented.add("print_result");}
    } else if(successful(r)&&r.dimension==="implementation")oriented.add(r.skillId);
  }
  return {topicIds:bundle.references.topicIds,orientedSkillIds:[...oriented].sort(),transferSourceIds:[...new Set(rows.filter(r=>r.kind==="workspace"&&r.functional==="pass"&&r.concept==="pass").map(r=>r.taskId))].filter(id=>bundle.registry.transfers.some(t=>t.sourceProblemId===id)).sort(),excludedIds:[]};
}
export interface NextExperience {policyVersion:typeof RECOMMENDATION_POLICY;kind:"session";taskId:string|null;title:string;reason:string;plan:SessionPlan;focusSkillId:string|null;limitation:string|null}
/** Lexicographic priorities, no opaque score or speed input. Every candidate is
 * proved feasible by the existing seeded planner before it can be recommended. */
export function recommendExperience(input:readonly LearningEvidence[],seed:string):NextExperience|null {
  const rows=input.map(validateObservation),eligibility=evidenceEligibility(rows);
  if(!rows.length){const p=planSession("first-session-v1");return p.kind==="plan"?{policyVersion:RECOMMENDATION_POLICY,kind:"session",taskId:null,title:"Start a learning session",reason:"beginner-safe-first-path",plan:p.plan,focusSkillId:null,limitation:null}:null;}
  const workspace=rows.filter(r=>r.kind==="workspace").at(-1),problem=workspace&&bundle.problems.find(p=>p.id===workspace.taskId),focus=problem?.primarySkillId??rows.at(-1)!.skillId;
  const focusDimension=workspace?(bundle.registry.skills.find(s=>s.id===focus)?.dimensions.includes("implementation")?"implementation":workspace.dimension):rows.at(-1)!.dimension;
  const pool=[...bundle.problems.map(p=>({p,kind:"workspace" as const,form:"Problem Workspace",dimension:focusDimension})),...bundle.micros.filter(m=>m.id!=="micro_py_statement_order").map(p=>({p,kind:"micro" as const,form:p.form,dimension:p.dimension}))];
  const candidates=pool.map(({p,kind,form,dimension})=>{
    const state=deriveEvidence(rows,p.primarySkillId,dimension);
    const weak=p.primarySkillId===focus&&dimension===focusDimension&&["no-evidence","exploring","developing"].includes(state.state)?0:1;
    const misconception=rows.slice(-36).some(r=>r.misconceptionRuleId&&p.primarySkillId===r.skillId&&!rows.some(later=>later.taskId===r.taskId&&later.occurredAt>r.occurredAt&&successful(later)))?0:1;
    const supported=rows.filter(r=>r.kind==="workspace"&&r.functional==="pass"&&r.concept==="pass"&&r.assistance==="code-revealing").at(-1);
    const relation=bundle.registry.transfers.find(t=>t.targetProblemId===p.id&&rows.some(r=>r.taskId===t.sourceProblemId&&r.functional==="pass"&&r.concept==="pass"));
    const assistance = supported && relation?.sourceProblemId === supported.taskId ? 0 : 1;
    const context=relation?0:rows.some(r=>r.contextId===p.contextId)?2:1;
    const lastForm=rows.map(r=>r.form).lastIndexOf(form);
    return {p,kind,priority:[weak,misconception,assistance,context,lastForm]};
  }).sort((a,b)=>{for(let i=0;i<a.priority.length;i++)if(a.priority[i]!==b.priority[i])return a.priority[i]-b.priority[i];return a.p.id.localeCompare(b.p.id);});
  for(const {p,kind,priority} of candidates) {
    const e={...eligibility,excludedIds:kind==="workspace"?bundle.problems.filter(other=>other.id!==p.id).map(other=>other.id):[],preferredTaskKeys:[`${kind}:${p.id}`]};
    const result=planSession(seed,13,e);
    if(result.kind!=="plan"||![...result.plan.tasks,...(result.plan.challenge?[result.plan.challenge]:[])].some(t=>t.kind===kind&&t.contentId===p.id))continue;
    return {policyVersion:RECOMMENDATION_POLICY,kind:"session",taskId:p.id,title:priority[1]===0?"Practise the final index":priority[2]===0?"Try the same idea in a new context":"Try another learning example",reason:priority[1]===0?"validated-boundary-practice":priority[2]===0?"assisted-success-new-context-rematch":"weak-skill-eligible-authored-path",plan:result.plan,focusSkillId:focus,limitation:priority[0]?"The ideal focused task was not eligible; this is the closest prerequisite-compatible authored session.":null};
  }
  const result=planSession(seed,13,eligibility);
  return result.kind==="plan"?{policyVersion:RECOMMENDATION_POLICY,kind:"session",taskId:null,title:"Practise another example",reason:"closest-valid-authored-path",plan:result.plan,focusSkillId:focus,limitation:"No ideal workspace fit the prerequisites and session constraints."}:null;
}
