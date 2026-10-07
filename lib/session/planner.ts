import { validateM12Bundle } from "../../content/m12-bundle";
import { validateCodeArrangeActivities } from "../../content/interactions/code-arrange";
import { validateCurriculum } from "../../content/schema/curriculum";
import { planSchema,eligibilitySchema,SESSION_BUNDLE,SESSION_POLICY,type Eligibility,type SessionPlan,type SessionTask } from "../contracts/session";

export type SessionRegistry=ReturnType<typeof validateM12Bundle>;
export const firstEligibility:Eligibility={topicIds:["python_foundations","variables_arithmetic"],orientedSkillIds:[],transferSourceIds:[],excludedIds:[]};
const safeOrder=["micro_py_assignment_role","micro_py_output_mapping","micro_py_print_value","micro_py_statement_order","micro_py_two_assignments","micro_var_stored_information","micro_var_assignment_before_use","micro_var_calculation_mapping","micro_var_input_process_output","shopping_subtotal","micro_var_reassigned_value","micro_var_arithmetic_state","micro_var_direct_print_storage"];
/** Instruction reviewed is orientation only: no claim of successful implementation or mastery. */
export function orientationFor(task:SessionTask,b:SessionRegistry):string[] {
  const m=b.micros.find(m=>m.id===task.contentId);
  if(task.kind==="workspace")return [];
  if(m)return [m.primarySkillId,...(m.id==="micro_var_input_process_output"?["print_result"]:[])];
  return []; // B/C supplied-code observations do not grant construction prerequisites.
}
export function candidates(b:SessionRegistry):SessionTask[] {
  const labs=validateCodeArrangeActivities();
  return [...b.micros.map(m=>({contentId:m.id,contentVersion:1 as const,presentationVersion:1 as const,kind:labs.some(d=>d.contentId===m.id)?"code-arrange" as const:"micro" as const,form:m.form})),...b.problems.flatMap(p=>[{contentId:p.id,contentVersion:1 as const,presentationVersion:1 as const,kind:"workspace" as const,form:"Problem Workspace"},...(labs.some(d=>d.contentId===p.id)?[{contentId:p.id,contentVersion:1 as const,presentationVersion:1 as const,kind:"code-arrange" as const,form:"Sequence"}]:[])])];
}
function requirements(t:SessionTask,b:SessionRegistry) {
  const m=b.micros.find(m=>m.id===t.contentId);if(m)return m.prerequisiteIds;
  const p=b.problems.find(p=>p.id===t.contentId)!;
  const primary=b.registry.skills.find(s=>s.id===p.primarySkillId)!;
  return [...new Set([...primary.prerequisiteIds,"python_read_output","python_predict_execution"])];
}
function topic(t:SessionTask,b:SessionRegistry){return (b.micros.find(m=>m.id===t.contentId)??b.problems.find(p=>p.id===t.contentId))!.topicId;}
function pattern(t:SessionTask,b:SessionRegistry){return (b.micros.find(m=>m.id===t.contentId)??b.problems.find(p=>p.id===t.contentId))!.patternId;}
function eligible(t:SessionTask,path:SessionTask[],b:SessionRegistry,e:Eligibility) {
  if(!e.topicIds.includes(topic(t,b))||e.excludedIds.includes(t.contentId)||path.some(p=>p.contentId===t.contentId)||path.filter(p=>p.form===t.form).length>=3)return false;
  const oriented=new Set([...e.orientedSkillIds,...path.flatMap(p=>orientationFor(p,b))]);
  if(requirements(t,b).some(s=>!oriented.has(s)))return false;
  const transfer=b.registry.transfers.find(r=>r.targetProblemId===t.contentId);
  if(transfer&&!e.transferSourceIds.includes(transfer.sourceProblemId))return false;
  if(t.kind==="workspace") {
    if(path.some(p=>p.kind==="workspace")||path.length<3)return false;
    if(!path.some(p=>p.kind!=="workspace"&&pattern(p,b)===pattern(t,b)&&(["Quick Select","Sequence","Keyword Mapping"].includes(p.form)||(pattern(t,b)==="loop_boundary_debugging"&&p.form==="Bug Hunt"))))return false;
  }
  return true;
}
function rank(seed:string,id:string){let h=2166136261;for(const c of seed+":"+id){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;}
export function validateSessionPlan(input:unknown,b:SessionRegistry=validateM12Bundle()):SessionPlan {
  validateCurriculum(b.registry,b.problems,b.micros);
  const p=planSchema.parse(input),e=p.eligibility,pool=candidates(b),path:SessionTask[]=[];
  if(e.preferredTaskKeys?.some(key=>!pool.some(t=>`${t.kind}:${t.contentId}`===key)||!p.tasks.some(t=>`${t.kind}:${t.contentId}`===key)))throw Error("Unavailable preferred authored task");
  if(e.topicIds.some(id=>!b.references.topicIds.includes(id))||e.orientedSkillIds.some(id=>!b.registry.skills.some(s=>s.id===id))||e.transferSourceIds.some(id=>!b.registry.transfers.some(t=>t.sourceProblemId===id)))throw Error("Invalid session eligibility references");
  for(const t of p.tasks){if(!pool.some(c=>c.contentId===t.contentId&&c.kind===t.kind&&c.form===t.form&&c.contentVersion===t.contentVersion&&c.presentationVersion===t.presentationVersion)||!eligible(t,path,b,e))throw Error("Session violates content, prerequisites, identity, form or workspace constraints");path.push(t);}
  if(path.filter(t=>t.kind==="workspace").length!==1||!path.some(t=>t.form==="Prediction"||t.kind==="code-arrange"))throw Error("Session needs exactly one workspace and prediction/execution orientation");
  return p;
}
export function planSession(seed:string,length=13,eligibility:Eligibility=firstEligibility,b:SessionRegistry=validateM12Bundle()):{kind:"plan";plan:SessionPlan}|{kind:"content-shortage"|"invalid-content";message:string} {
  try {
    validateCurriculum(b.registry,b.problems,b.micros);
    const raw=eligibilitySchema.parse(eligibility);eligibility={topicIds:[...new Set(raw.topicIds)].sort(),orientedSkillIds:[...new Set(raw.orientedSkillIds)].sort(),transferSourceIds:[...new Set(raw.transferSourceIds)].sort(),excludedIds:[...new Set(raw.excludedIds)].sort()};
    if(raw.preferredTaskKeys)eligibility.preferredTaskKeys=[...new Set(raw.preferredTaskKeys)].sort();
    if(eligibility.topicIds.some(id=>!b.references.topicIds.includes(id))||eligibility.orientedSkillIds.some(id=>!b.registry.skills.some(s=>s.id===id))||eligibility.transferSourceIds.some(id=>!b.registry.transfers.some(t=>t.sourceProblemId===id)))throw Error("Invalid eligibility");
    if(!Number.isInteger(length)||length<10||length>15||!seed||seed.length>100)throw Error("Session length must be 10–15 with a bounded seed");
    const pool=candidates(b).filter(t=>eligibility.topicIds.includes(topic(t,b))&&!eligibility.excludedIds.includes(t.contentId));
    if(eligibility.preferredTaskKeys?.some(key=>!pool.some(t=>`${t.kind}:${t.contentId}`===key)))throw Error("Unavailable preferred authored task");
    if(new Set(pool.filter(t=>t.kind!=="workspace").map(t=>t.contentId)).size+1<length)return {kind:"content-shortage",message:"This content scope cannot provide that many distinct tasks. Choose a broader authored scope; no tasks were cloned."};
    pool.sort((a,c)=>seed==="first-session-v1"?(safeOrder.indexOf(a.contentId)<0?999:safeOrder.indexOf(a.contentId))-(safeOrder.indexOf(c.contentId)<0?999:safeOrder.indexOf(c.contentId)):rank(seed,a.kind+a.contentId)-rank(seed,c.kind+c.contentId)||a.contentId.localeCompare(c.contentId));
    if(eligibility.preferredTaskKeys?.length)pool.sort((a,c)=>Number(eligibility.preferredTaskKeys!.includes(`${c.kind}:${c.contentId}`))-Number(eligibility.preferredTaskKeys!.includes(`${a.kind}:${a.contentId}`)));
    let visits=0;const memo=new Set<string>();
    const search=(path:SessionTask[]):SessionTask[]|null=>{
      if(++visits>100000)return null;
      if(path.length===length)return path.filter(t=>t.kind==="workspace").length===1&&path.some(t=>t.form==="Prediction"||t.kind==="code-arrange")&&(!eligibility.preferredTaskKeys||eligibility.preferredTaskKeys.every(key=>path.some(t=>`${t.kind}:${t.contentId}`===key)))?path:null;
      const key=path.map(t=>t.kind+":"+t.contentId).sort().join("|");if(memo.has(key))return null;memo.add(key);
      for(const t of pool){if(eligible(t,path,b,eligibility)){const found=search([...path,t]);if(found)return found;}}return null;
    };
    const tasks=search([]);if(!tasks)return {kind:"content-shortage",message:"No prerequisite-compatible 10–15 task plan fits this pool and form cap. No repeated prompts were added."};
    return {kind:"plan",plan:validateSessionPlan({schemaVersion:1,policyVersion:SESSION_POLICY,bundleVersion:SESSION_BUNDLE,seed,eligibility,tasks},b)};
  } catch {return {kind:"invalid-content",message:"The content or session eligibility contract is invalid. No session was generated."};}
}
