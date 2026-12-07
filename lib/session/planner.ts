import { validateM12Bundle } from "../../content/m12-bundle";
import { validateCodeArrangeActivities } from "../../content/interactions/code-arrange";
import { validateCurriculum } from "../../content/schema/curriculum";
import { planSchema,eligibilitySchema,SESSION_BUNDLE,SESSION_POLICY,SESSION_POLICY_V1,SESSION_POLICY_V3,SESSION_POLICY_V4,type Eligibility,type SessionPlan,type SessionTask } from "../contracts/session";
import { warmUpItems,WARM_UP_SIZE } from "../../content/interactions/warm-up";
import { twelveScenes,validateTwelveScenes } from "../../content/interactions/twelve-scenes";

export type SessionRegistry=ReturnType<typeof validateM12Bundle>;
export const firstEligibility:Eligibility={topicIds:["python_foundations","variables_arithmetic"],orientedSkillIds:[],transferSourceIds:[],excludedIds:[]};
const safeOrder=["micro_py_assignment_role","micro_py_output_mapping","micro_py_print_value","micro_py_statement_order","micro_py_two_assignments","micro_var_stored_information","micro_var_assignment_before_use","micro_var_calculation_mapping","micro_var_input_process_output","shopping_subtotal","micro_var_reassigned_value","micro_var_arithmetic_state","micro_var_direct_print_storage"];
/** Instruction reviewed is orientation only: no claim of successful implementation or mastery. */
export function orientationFor(task:SessionTask,b:SessionRegistry):string[] {
  const m=b.micros.find(m=>m.id===task.contentId);
  if(task.kind==="workspace"||task.kind==="warmup")return [];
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
    if(!path.some(p=>p.kind!=="workspace"&&p.kind!=="warmup"&&pattern(p,b)===pattern(t,b)&&(["Quick Select","Sequence","Keyword Mapping"].includes(p.form)||(pattern(t,b)==="loop_boundary_debugging"&&p.form==="Bug Hunt"))))return false;
  }
  return true;
}
function rank(seed:string,id:string){let h=2166136261;for(const c of seed+":"+id){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;}
export function validateSessionPlan(input:unknown,b:SessionRegistry=validateM12Bundle()):SessionPlan {
  validateCurriculum(b.registry,b.problems,b.micros);
  const p=planSchema.parse(input),e=p.eligibility,pool=candidates(b),path:SessionTask[]=[];
  if(p.policyVersion===SESSION_POLICY_V3||p.policyVersion===SESSION_POLICY_V4){
    const sceneRevision=p.tasks[0]?.contentVersion;
    // v4 rounds pin revision 3 (one context) or revision 4 (four contexts per method, decision 0021).
    if(p.policyVersion===SESSION_POLICY_V4?sceneRevision!==3&&sceneRevision!==4:sceneRevision!==1&&sceneRevision!==2)throw Error("Unknown twelve-scene content revision");
    const scenes=twelveScenes(p.seed,sceneRevision);validateTwelveScenes(scenes);
    if(p.tasks.length!==12||p.tasks.some((task,i)=>task.kind!=="scene"||task.contentId!==scenes[i].id||task.form!==scenes[i].method||task.contentVersion!==sceneRevision||task.presentationVersion!==1||task.itemIds))throw Error("A twelve-scene practice has exactly twelve distinct scenes in prerequisite order");
    const challenge=p.challenge;
    if(!challenge||challenge.kind!=="workspace"||challenge.contentId!=="add_two_numbers"||challenge.form!=="Problem Workspace"||challenge.contentVersion!==1||challenge.presentationVersion!==1||challenge.itemIds)throw Error("A v3 practice offers its authored program challenge");
    return p;
  }
  if(e.preferredTaskKeys?.some(key=>!pool.some(t=>`${t.kind}:${t.contentId}`===key)||![...p.tasks,...(p.challenge?[p.challenge]:[])].some(t=>`${t.kind}:${t.contentId}`===key)))throw Error("Unavailable preferred authored task");
  if(e.topicIds.some(id=>!b.references.topicIds.includes(id))||e.orientedSkillIds.some(id=>!b.registry.skills.some(s=>s.id===id))||e.transferSourceIds.some(id=>!b.registry.transfers.some(t=>t.sourceProblemId===id)))throw Error("Invalid session eligibility references");
  const known=(t:SessionTask)=>pool.some(c=>c.contentId===t.contentId&&c.kind===t.kind&&c.form===t.form&&c.contentVersion===t.contentVersion&&c.presentationVersion===t.presentationVersion&&!t.itemIds);
  if(p.policyVersion===SESSION_POLICY_V1) {
    // Stored v1 practices: one workspace among the tasks, no Warm-up and no challenge.
    if(p.challenge!==undefined||p.tasks.some(t=>t.kind==="warmup"))throw Error("v1 practices have no Warm-up or challenge");
    for(const t of p.tasks){if(!known(t)||!eligible(t,path,b,e))throw Error("Session violates content, prerequisites, identity, form or workspace constraints");path.push(t);}
    if(path.filter(t=>t.kind==="workspace").length!==1||!path.some(t=>t.form==="Prediction"||t.kind==="code-arrange"))throw Error("Session needs exactly one workspace and prediction/execution orientation");
    return p;
  }
  // v2 (decision 0013): a Warm-up first, then short tasks only; the workspace is the challenge after them.
  const [first,...rest]=p.tasks;
  if(first.kind!=="warmup"||first.form!=="Warm-up"||first.contentId!=="warm_up"||first.contentVersion!==1||first.presentationVersion!==1||!sameItems(first.itemIds,warmUpFor(p.seed,e)))throw Error("A v2 practice starts with its seeded Warm-up");
  path.push(first);
  for(const t of rest){if(t.kind==="workspace"||t.kind==="warmup"||!known(t)||!eligible(t,path,b,e))throw Error("Session violates content, prerequisites, identity, form or Warm-up constraints");path.push(t);}
  if(!path.some(t=>t.form==="Prediction"||t.kind==="code-arrange"))throw Error("Session needs prediction/execution orientation");
  const c=p.challenge;
  if(!c||c.kind!=="workspace"||!known(c)||!eligible(c,path,b,e)||e.preferredTaskKeys?.some(key=>key.startsWith("workspace:")&&key!==`workspace:${c.contentId}`))throw Error("A v2 practice offers one eligible challenge workspace");
  return p;
}
/** New Quick Practice policy: a stable twelve-method route, with authored values selected by the seed. */
export function planTwelve(seed:string,eligibility:Eligibility=firstEligibility):{kind:"plan";plan:SessionPlan}|{kind:"invalid-content";message:string}{
  try{
    if(!seed||seed.length>100)throw Error("Invalid seed");
    const scenes=twelveScenes(seed,4);validateTwelveScenes(scenes);
    const tasks:SessionTask[]=scenes.map(scene=>({contentId:scene.id,contentVersion:4,presentationVersion:1,kind:"scene",form:scene.method}));
    const challenge:SessionTask={contentId:"add_two_numbers",contentVersion:1,presentationVersion:1,kind:"workspace",form:"Problem Workspace"};
    return {kind:"plan",plan:validateSessionPlan({schemaVersion:1,policyVersion:SESSION_POLICY_V4,bundleVersion:SESSION_BUNDLE,seed,eligibility,tasks,challenge})};
  }catch{return {kind:"invalid-content",message:"The twelve-scene Quick Practice content is invalid. No practice was generated."};}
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
    const warm=warmUpFor(seed,eligibility);
    if(warm.length<WARM_UP_SIZE)return {kind:"content-shortage",message:"Not enough beginner-safe Warm-up questions for this scope."};
    if(new Set(pool.filter(t=>t.kind!=="workspace").map(t=>t.contentId)).size+1<length)return {kind:"content-shortage",message:"This content scope cannot provide that many distinct tasks. Choose a broader authored scope; no tasks were cloned."};
    pool.sort((a,c)=>seed==="first-session-v1"?(safeOrder.indexOf(a.contentId)<0?999:safeOrder.indexOf(a.contentId))-(safeOrder.indexOf(c.contentId)<0?999:safeOrder.indexOf(c.contentId)):rank(seed,a.kind+a.contentId)-rank(seed,c.kind+c.contentId)||a.contentId.localeCompare(c.contentId));
    if(eligibility.preferredTaskKeys?.length)pool.sort((a,c)=>Number(eligibility.preferredTaskKeys!.includes(`${c.kind}:${c.contentId}`))-Number(eligibility.preferredTaskKeys!.includes(`${a.kind}:${a.contentId}`)));
    const short=pool.filter(t=>t.kind!=="workspace"),workspaces=pool.filter(t=>t.kind==="workspace");
    const wanted=eligibility.preferredTaskKeys??[],wantedWorkspace=wanted.find(key=>key.startsWith("workspace:"));
    // A wanted challenge needs, somewhere in the practice, a short task of its pattern in an orienting form,
    // and its prerequisites must be reachable from the pool; otherwise fail fast instead of searching.
    const target=wantedWorkspace?workspaces.find(t=>`workspace:${t.contentId}`===wantedWorkspace):undefined;
    const unlocks=(t:SessionTask)=>!!target&&pattern(t,b)===pattern(target,b)&&(["Quick Select","Sequence","Keyword Mapping"].includes(t.form)||(pattern(target,b)==="loop_boundary_debugging"&&t.form==="Bug Hunt"));
    if(target) {
      const reachable=new Set([...eligibility.orientedSkillIds,...short.flatMap(t=>orientationFor(t,b))]);
      if(!short.some(unlocks)||requirements(target,b).some(s=>!reachable.has(s)))return {kind:"content-shortage",message:"The recommended program cannot be reached from this practice's tasks."};
      short.sort((a,c)=>Number(unlocks(c))-Number(unlocks(a)));
    }
    const warmUp:SessionTask={contentId:"warm_up",contentVersion:1,presentationVersion:1,kind:"warmup",form:"Warm-up",itemIds:warm};
    let visits=0,challenge:SessionTask|null=null;const memo=new Set<string>();
    const search=(path:SessionTask[]):SessionTask[]|null=>{
      if(++visits>100000)return null;
      if(path.length===length) {
        if(!path.some(t=>t.form==="Prediction"||t.kind==="code-arrange")||!wanted.every(key=>key.startsWith("workspace:")||path.some(t=>`${t.kind}:${t.contentId}`===key)))return null;
        challenge=workspaces.find(t=>(!wantedWorkspace||`workspace:${t.contentId}`===wantedWorkspace)&&eligible(t,path,b,eligibility))??null;
        return challenge?path:null;
      }
      const key=path.map(t=>t.kind+":"+t.contentId).sort().join("|");if(memo.has(key))return null;memo.add(key);
      for(const t of short){if(eligible(t,path,b,eligibility)){const found=search([...path,t]);if(found)return found;}}return null;
    };
    const tasks=search([warmUp]);if(!tasks)return {kind:"content-shortage",message:"No prerequisite-compatible 10–15 task plan fits this pool and form cap. No repeated prompts were added."};
    return {kind:"plan",plan:validateSessionPlan({schemaVersion:1,policyVersion:SESSION_POLICY,bundleVersion:SESSION_BUNDLE,seed,eligibility,tasks,challenge},b)};
  } catch {return {kind:"invalid-content",message:"The content or session eligibility contract is invalid. No session was generated."};}
}
/** The practice's five Warm-up questions: in scope, oriented, drawn by the seed (authored order for the first practice). */
export function warmUpFor(seed:string,e:Eligibility):string[] {
  const oriented=new Set(e.orientedSkillIds),pool=warmUpItems.filter(i=>e.topicIds.includes(i.topicId)&&i.requires.every(s=>oriented.has(s)));
  const ordered=seed==="first-session-v1"?pool:[...pool].sort((a,c)=>rank(seed,a.id)-rank(seed,c.id)||a.id.localeCompare(c.id));
  return ordered.slice(0,WARM_UP_SIZE).map(i=>i.id);
}
function sameItems(a:readonly string[]|undefined,b:readonly string[]){return !!a&&a.length===b.length&&a.every((x,i)=>x===b[i]);}
