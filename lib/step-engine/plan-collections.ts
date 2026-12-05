import { collectionWorkspace, isTemplateWorkspace, isWhileWorkspace } from "../../content/families/workspaces";
import { planWhileEdit } from "./plan-while";
import { planTemplateEdit } from "./plan-template";
import { validateCollectionProfiles } from "../../content/schema/collection-profile";
import type { CandidateOperation, EditPlan, PlanningInput, StructuralParser } from "../contracts/edit-plan";
import type { SyntaxNode } from "../contracts/semantic";
import { analyseCollections, named, field } from "./recognise-collections";
import { selectNextAction, isProposalCurrent } from "./select-next-action";
import { diagnoseBoundary } from "./boundary-diagnosis";

const same=(a:unknown,b:unknown) => JSON.stringify(a)===JSON.stringify(b);
/** Pure one-operation plans. All candidates are reparsed on an in-memory string only. */
export async function planCollectionEdit(input:PlanningInput,parse:StructuralParser):Promise<EditPlan> {
  const found=collectionWorkspace(input.problem)!;
  if(isWhileWorkspace(found)) return planWhileEdit(input,parse,found);
  if(isTemplateWorkspace(found)) return planTemplateEdit(input,parse,found);
  const {source,problem,recognition,proposal,selection,latestRuntime}=input,w=found;
  const selected=selectNextAction(source,problem,recognition,latestRuntime);
  const base={schemaVersion:1 as const,plannerPolicyVersion:"safe-edit-planner-v1" as const,authoringPolicyVersion:w.planning.policyVersion,recognitionPolicyVersion:w.assessment.recognitionPolicyVersion,selectorPolicyVersion:"read-only-next-action-v1" as const,source,problemId:problem.id,contentVersion:problem.version,latestRunId:selected.latestRunId,selection:selection ? {...selection} : null,proposal:selected};
  const fallback=(reason:string,category:"logic"|"structure"|"variables"="logic"):EditPlan => {const h=problem.hints.find((h) => h.category===category);return {...base,kind:"hint-fallback",reason,hintId:h?.id ?? null,category:h?.category ?? null};};
  if(!isProposalCurrent(proposal,source,problem,latestRuntime) || !same(proposal,selected) || recognition.source!==source || recognition.problemId!==problem.id || recognition.contentVersion!==problem.version) return fallback("The proposal or recognition is stale. Reanalyse before planning.");
  if(selection && (selection.source!==source || !Number.isSafeInteger(selection.start) || !Number.isSafeInteger(selection.end) || selection.start<0 || selection.end<selection.start || selection.end>source.length))return fallback("The selection is stale or invalid.");
  if(selected.kind==="hint")return fallback(selected.explanation,selected.category==="structure" ? "structure" : "logic");
  try {
    validateCollectionProfiles(problem,w.planning,w.assessment);
    const snapshot=await parse(source);if(snapshot.source!==source)return fallback("Parser source correlation failed.");
    const a=analyseCollections(snapshot,problem);if(!same(a.recognition,recognition))return fallback("A fresh parse did not reproduce this recognition.");
    if(selected.kind==="none")return {...base,kind:"no-edit",reason:"All required structural actions are present; Run and separate assessment remain necessary."};
    const all:SyntaxNode[]=[];const pending=[snapshot.root];while(pending.length) {const n=pending.pop()!;all.push(n);pending.push(...n.children);}
    const raw=(n:SyntaxNode) => source.slice(n.range.start,n.range.end);
    const occupied=new Set(all.filter((n) => n.type==="identifier").map((n) => raw(n).normalize("NFKC")));
    const freshName=(preferred:string) => {let name=preferred;for(let i=2;occupied.has(name.normalize("NFKC"));i++)name=`${preferred}_${i}`;return name;};
    const learnerName=(role:string) => {const n=a.nodes[role];const left=n && field(n,"left");return left ? raw(left) : a.names[role];};
    const crlf=source.includes("\r\n");if(source.includes("\r") && (!crlf || source.replaceAll("\r\n","").includes("\r")) || crlf && source.replaceAll("\r\n","").includes("\n"))return fallback("Mixed line endings make this edit unsafe.","structure");
    const eol=crlf ? "\r\n" : "\n";
    let stepId:string,edit:CandidateOperation,requiresAcceptance=false,reason=selected.explanation;
    if(selected.kind==="runtime-recovery") {
      const diagnosis=diagnoseBoundary(source,problem,a.recognition,latestRuntime);
      if(selected.recoveryReason!=="supported-boundary-overrun" || !diagnosis)return fallback("No unambiguous source-correlated runtime repair is proved.","variables");
      stepId=w.planning.roles.boundary;edit={start:diagnosis.stopRange.start,end:diagnosis.stopRange.end,text:`len(${learnerName("collection")})`};requiresAcceptance=true;reason=diagnosis.explanation;
    } else if(selected.kind==="syntax-recovery") {
      const lines=source.split(/\r\n|\n/),tail=[...lines].reverse().find((line) => line.trim());
      const start=tail===undefined ? -1 : source.lastIndexOf(tail);
      const header=tail?.match(/^for ([\p{L}_][\p{L}\p{N}_]*) in ([\p{L}_][\p{L}\p{N}_]*)\s*$/u);
      if(header && a.nodes.collection && header[2].normalize("NFKC")===a.names.collection && w.planning.kind!=="average" && w.planning.kind!=="boundary" && (!w.planning.roles.initial || a.nodes.initial) && header[1].normalize("NFKC")!==a.names.collection && header[1].normalize("NFKC")!==a.names.initial) {
        stepId=w.planning.roles.loop;const end=start+tail!.trimEnd().length;edit={start:end,end,text:`:${eol}    pass${source.slice(end).includes("\n") ? "" : eol}`};
      } else if(w.planning.kind==="average" && a.nodes.sum && a.nodes.count && tail) {
        const expression=tail.match(/^([\p{L}_][\p{L}\p{N}_]*)\s*=\s*([\p{L}_][\p{L}\p{N}_]*)\s*\/\s*$/u);
        if(!expression || expression[2].normalize("NFKC")!==a.names.sum || [a.names.collection,a.names.sum,a.names.count].includes(expression[1].normalize("NFKC")))return fallback("The unfinished average expression is ambiguous.");
        stepId=w.planning.roles.average;const end=start+tail.trimEnd().length;edit={start:end,end,text:` ${learnerName("count")}`};
      } else if(w.planning.kind==="accumulator" && a.nodes.initial && a.nodes.loop && tail) {
        const expression=tail.match(/^[ \t]+([\p{L}_][\p{L}\p{N}_]*)\s*\+=\s*$/u);
        if(!expression || expression[1].normalize("NFKC")!==a.names.initial)return fallback("The unfinished loop body is ambiguous.");
        stepId=w.planning.roles.update;const end=start+tail.trimEnd().length;edit={start:end,end,text:` ${learnerName("loop")}`};
      } else return fallback("Incomplete syntax is not uniquely constrained by current authored roles. Keep the source and use help.");
      requiresAcceptance=true;reason="Complete only this uniquely constrained current action. Review and explicitly accept the repair.";
    } else {
      stepId=selected.stepId;const role=Object.keys(w.planning.roles).find((r) => w.planning.roles[r]===stepId);
      let text:string,anchor:SyntaxNode|undefined;
      if(role==="collection")text=`${freshName(w.planning.names.collection)} = [${w.planning.values.join(", ")}]`;
      else if(role==="initial") {text=`${freshName(w.planning.names.total)} = 0`;anchor=a.nodes.collection;}
      else if(role==="loop") {text=`for ${freshName(w.planning.names.item)} in ${learnerName("collection")}:${eol}    pass`;anchor=[a.nodes.collection,a.nodes.initial].filter(Boolean).sort((x,y) => y.range.end-x.range.end)[0];}
      else if(role==="sum" || role==="count") {text=`${freshName(role==="sum" ? w.planning.names.total : w.planning.names.count)} = ${role==="sum" ? "sum" : "len"}(${learnerName("collection")})`;anchor=a.nodes.collection;}
      else if(role==="average") {text=`${freshName(w.planning.names.average)} = ${learnerName("sum")} / ${learnerName("count")}`;anchor=[a.nodes.sum,a.nodes.count].sort((x,y) => y.range.end-x.range.end)[0];}
      else if(role==="output") {text=`print(${learnerName(w.planning.kind==="average" ? "average" : "initial")})`;anchor=w.planning.kind==="average" ? a.nodes.average : a.nodes.loop;}
      else if(role==="body" || role==="update") {
        const body=a.nodes.loop && field(a.nodes.loop,"body"),actions=body ? named(body) : [];
        if(actions.length!==1 || actions[0].type!=="pass_statement")return fallback("The body contains learner-authored work. Its intended modification is not uniquely constrained.","structure");
        const placeholder=actions[0],prefix=source.slice(source.lastIndexOf("\n",placeholder.range.start-1)+1,placeholder.range.start);
        if(!/^(?: +|\t+)$/.test(prefix))return fallback("Body indentation is not a uniform supported prefix.","structure");
        text=role==="update" ? `${learnerName("initial")} += ${learnerName("loop")}` : `print(${learnerName("loop")})`;
        edit={start:placeholder.range.start,end:placeholder.range.end,text};
        return await validate(stepId,edit,false,reason);
      } else return fallback("No authored safe operation exists for this role.");
      let position=source.length,prefix=source && !source.endsWith("\n") ? eol : "";
      if(anchor) {
        const start=source.lastIndexOf("\n",anchor.range.start-1)+1,newline=source.indexOf("\n",anchor.range.end),end=newline<0 ? source.length : newline-(source[newline-1]==="\r" ? 1 : 0);
        if(source.slice(start,anchor.range.start).trim() || !/^[ \t]*(?:#[^\r\n]*)?$/.test(source.slice(anchor.range.end,end)))return fallback("The dependency shares a statement line or has ambiguous placement.","structure");
        position=newline<0 ? source.length : newline+1;prefix=newline<0 ? eol : "";
      }
      edit={start:position,end:position,text:`${prefix}${text}${eol}`};
    }
    return await validate(stepId,edit,requiresAcceptance,reason);
    async function validate(stepId:string,edit:CandidateOperation,requiresAcceptance:boolean,reason:string):Promise<EditPlan> {
      if(!Number.isSafeInteger(edit.start) || !Number.isSafeInteger(edit.end) || edit.start<0 || edit.end<edit.start || edit.end>source.length)return fallback("Candidate range validation failed.");
      const after=source.slice(0,edit.start)+edit.text+source.slice(edit.end),candidate=await parse(after);
      if(candidate.source!==after || candidate.root.hasError)return fallback("The candidate did not establish current valid Python syntax.");
      const result=analyseCollections(candidate,problem).recognition,before=recognition.steps.filter((s) => s.status==="completed").map((s) => s.stepId),afterIds=result.steps.filter((s) => s.status==="completed").map((s) => s.stepId),advanced=afterIds.filter((id) => !before.includes(id));
      if(result.issues.some((i) => i.kind==="unsupported" || i.kind==="ambiguous" || i.kind==="dependency") || before.some((id) => !afterIds.includes(id)) || advanced.length!==1 || advanced[0]!==stepId || after.slice(0,edit.start)!==source.slice(0,edit.start) || after.slice(edit.start+edit.text.length)!==source.slice(edit.end))return fallback("Reanalysis did not advance exactly the intended action while preserving prior evidence and unrelated source.");
      const step=problem.steps.find((s) => s.id===stepId)!;
      if(!step || !step.prerequisiteIds.every((id) => before.includes(id)))return fallback("Candidate prerequisites are not verified.");
      return {...base,kind:requiresAcceptance ? "repair-proposal" : "candidate-edit",stepId,edit,reason,requiresAcceptance,prerequisiteIds:[...step.prerequisiteIds],evidenceIds:[...new Set([...selected.evidenceIds,...step.prerequisiteIds.flatMap((id) => recognition.steps.find((s) => s.stepId===id)!.evidence.map((e) => e.id))])],expectedEffect:"complete-selected-semantic-step",validation:{syntax:"parseable",advancedStepIds:[stepId],preservedStepIds:before}};
    }
  } catch {return fallback("Parsing or validation is unavailable. Keep learner source and use authored help.");}
}
