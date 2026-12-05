import type { ProblemDefinition } from "../../content/schema/problem";
import { collectionWorkspace, isTemplateWorkspace, isWhileWorkspace } from "../../content/families/workspaces";
import { analyseTemplate } from "./recognise-template";
import { analyseWhile } from "./recognise-while";
import type { ActionRecognition, SemanticEvidence, SemanticRecognition, SyntaxNode, SyntaxSnapshot } from "../contracts/semantic";

export const named = (n: SyntaxNode) => n.children.filter((c) => c.named && c.type!=="comment");
export const field = (n: SyntaxNode,key:string) => n.children.find((c) => c.field===key);
const unwrap = (n: SyntaxNode): SyntaxNode => n.type==="parenthesized_expression" && named(n).length===1 ? unwrap(named(n)[0]) : n;
type Binding = {kind:"collection"|"number"|"sum"|"count"|"average"|"other";node:SyntaxNode;name:string;value?:number;values?:number[];dependencies?:SemanticEvidence[]};
export interface CollectionAnalysis { recognition:SemanticRecognition; names:Record<string,string>; nodes:Record<string,SyntaxNode>; values:number[] }

/** Exact frozen subset. Unknown Python remains usable, with explicit structural uncertainty. */
export function analyseCollections(snapshot:SyntaxSnapshot,problem:ProblemDefinition): CollectionAnalysis {
  const w=collectionWorkspace(problem);
  if(!w) throw new Error("No collection recognition profile");
  if(isWhileWorkspace(w)) return analyseWhile(snapshot,problem,w);
  if(isTemplateWorkspace(w)) return {recognition:analyseTemplate(snapshot,problem,w).recognition,names:{},nodes:{},values:[...w.planning.values]};
  const {source,root}=snapshot, kind=w.planning.kind;
  const names:Record<string,string>={},nodes:Record<string,SyntaxNode>={},found:Record<string,SemanticEvidence>={},bindings=new Map<string,Binding>();
  const issues:SemanticRecognition["issues"]=[];
  let values:number[]=[],loops=0,collections=0;
  let boundary:SemanticRecognition["boundaryEvidence"];
  const raw=(n:SyntaxNode) => source.slice(n.range.start,n.range.end);
  const identifier=(n:SyntaxNode|undefined) => n && unwrap(n).type==="identifier" ? raw(unwrap(n)).normalize("NFKC") : null;
  const issue=(kind:SemanticRecognition["issues"][number]["kind"],reason:string,n:SyntaxNode) => issues.push({kind,reason,range:{...n.range}});
  const ev=(n:SyntaxNode,dependencies:SemanticEvidence[]=[],reason="Supported authored structural relationship."):SemanticEvidence => ({id:`syntax:${n.range.start}:${n.range.end}:${n.type}`,nodeType:n.type,range:{...n.range},dependencyIds:dependencies.map((e) => e.id),reason});
  const keep=(role:string,n:SyntaxNode,name?:string,deps:string[]=[]) => { if(found[role]) {issue("ambiguous",`Multiple competing ${role} actions.`,n);return;}nodes[role]=n;if(name)names[role]=name;found[role]=ev(n,deps.map((r) => found[r]).filter(Boolean)); };
  const number=(n:SyntaxNode):number|null => {n=unwrap(n);if(["integer","float"].includes(n.type)) { const v=Number(raw(n).replaceAll("_",""));return Number.isFinite(v) ? v : null; } if(n.type==="unary_operator" && /^[+-]\s*\d+(?:\.\d+)?$/.test(raw(n))) return Number(raw(n).replaceAll(" ",""));return null;};
  const call=(n:SyntaxNode,name:string):SyntaxNode[]|null => {n=unwrap(n);return n.type==="call" && identifier(field(n,"function"))===name && !bindings.has(name) ? named(field(n,"arguments")!) : null;};
  const outputArg=(n:SyntaxNode) => {const args=call(n,"print");return args?.length===1 ? unwrap(args[0]) : null;};
  const expression=(node:SyntaxNode):Omit<Binding,"node"|"name"> => {
    const n=unwrap(node),v=number(n);if(v!==null)return {kind:"number",value:v};
    if(n.type==="string" || n.type==="concatenated_string") return {kind:"other"};
    if(n.type==="identifier") {const b=bindings.get(identifier(n)!);if(!b)issue("dependency","A value is used before a verified definition.",n);return b ?? {kind:"other"};}
    if(n.type==="list") {const list=named(n).map(number);if(list.every((v) => v!==null))return {kind:"collection",values:list as number[]};issue("unsupported","Only a literal numeric collection is supported here.",n);return {kind:"other"};}
    for(const tool of ["sum","len"] as const) {const args=call(n,tool);if(args) {const a=args.length===1 ? bindings.get(identifier(args[0]) ?? "") : null;if(a?.kind==="collection" && a.name===names.collection)return {kind:tool==="sum" ? "sum" : "count",dependencies:[found.collection]};issue("unsupported",`${tool} must read the verified collection without a shadowed tool or alias.`,n);return {kind:"other"};}}
    if(n.type==="binary_operator") {const a=field(n,"left")!,b=field(n,"right")!,op=raw(field(n,"operator")!);const left=bindings.get(identifier(a) ?? ""),right=bindings.get(identifier(b) ?? "");if(op==="/" && left?.kind==="sum" && right?.kind==="count" && found.sum && found.count)return {kind:"average",dependencies:[found.sum,found.count]};issue("unsupported","This expression is outside the proved named SUM/COUNT division relationship.",n);return {kind:"other"};}
    issue("unsupported",`Unsupported expression: ${n.type}. This does not mean the Python is wrong.`,n);return {kind:"other"};
  };
  const statements=(n:SyntaxNode) => named(n).flatMap((c) => c.type==="expression_statement" ? named(c) : [c]);
  function topAssignment(n:SyntaxNode) {
    const left=field(n,"left"),right=field(n,"right");const name=identifier(left);
    if(!name || !right || n.hasError || field(n,"type")) {if(!n.hasError)issue("unsupported","Only ordinary one-name assignments are supported.",n);return;}
    if(bindings.has(name)) {issue("ambiguous","A previously bound role is reassigned outside its supported accumulator body.",n);return;}
    const value=expression(right);bindings.set(name,{...value,node:n,name});
    if(value.kind==="collection") {if(++collections>1)issue("ambiguous","More than one collection could supply the objective.",n);else if(value.values!.length) {values=value.values!;keep("collection",n,name);} }
    else if(kind==="average" && value.kind==="sum") keep("sum",n,name,["collection"]);
    else if(kind==="average" && value.kind==="count") keep("count",n,name,["collection"]);
    else if(kind==="average" && value.kind==="average" && name!==names.collection && name!==names.sum && name!==names.count) keep("average",n,name,["sum","count"]);
    else if(kind==="accumulator" && value.kind==="number" && value.value===0 && loops===0) keep("initial",n,name);
    if(["print","range","len","sum"].includes(name)) issue("unsupported","A required Python tool is shadowed by a binding.",n);
    if(unwrap(right).type==="identifier") issue("unsupported","Copying a role through an alias needs provenance beyond this subset.",n);
  }
  function forLoop(n:SyntaxNode) {
    if(++loops>1) {issue("unsupported","Multiple or nested loops are outside this authored subset.",n);return;}
    if(kind==="average") {issue("unsupported","This objective requires builtin SUM/COUNT, separately from loop construction.",n);return;}
    const target=field(n,"left"),iterable=field(n,"right"),body=field(n,"body"),name=identifier(target);
    if(!name || !iterable || !body || n.children.some((c) => c.type==="else_clause") || name===names.collection || name===names.initial || ["print","range","len","sum"].includes(name)) {issue("unsupported","Loop target, body or role provenance is not supported.",n);return;}
    let stop:SyntaxNode|undefined,extra=false;
    if(kind==="boundary") {
      const rangeArgs=call(iterable,"range");if(!rangeArgs || ![1,2].includes(rangeArgs.length) || rangeArgs.length===2 && number(rangeArgs[0])!==0) {issue("unsupported","Only a proved zero-start indexed range is supported.",n);return;}
      stop=unwrap(rangeArgs.at(-1)!);let lenNode=stop;
      if(stop.type==="binary_operator" && raw(field(stop,"operator")!)==="+" && number(field(stop,"right")!)===1) {extra=true;lenNode=unwrap(field(stop,"left")!);}
      const args=call(lenNode,"len");if(!args || args.length!==1 || identifier(args[0])!==names.collection || !found.collection) {issue("unsupported","The stop is not tied to this collection's length or length plus one.",n);return;}
    } else if(identifier(iterable)!==names.collection || !found.collection) {issue("dependency","The loop iterable is not the verified collection at this source position.",n);return;}
    const colon=n.children.find((c) => c.type===":");if(!colon)return;
    nodes.loop=n;names.item=raw(target!);names.loop=name;
    // Header-only evidence maps one loop action, without presenting its body as complete.
    const header={...n,type:"for_header",range:{...n.range,end:colon.range.end}};
    found.loop=ev(header,[found.collection,...(kind==="accumulator" && found.initial ? [found.initial] : [])]);
    const actions=statements(body);let reset=false;let bodyOutput:SyntaxNode|undefined;
    for(const action of actions) {
      if(action.type==="pass_statement" || action.type==="ERROR" || action.hasError) continue;
      if(action.type==="for_statement" || !["assignment","augmented_assignment","call"].includes(action.type)) {issue("unsupported",`Unsupported body statement: ${action.type}.`,action);continue;}
      if(action.type==="call") {
        const arg=outputArg(action);if(!arg) {issue("unsupported","The body call is not an unshadowed one-argument print.",action);continue;}
        if(kind==="iteration" && identifier(arg)===name) {keep("body",action,undefined,["loop"]);bodyOutput=action;}
        else if(kind==="boundary" && arg.type==="subscript" && identifier(field(arg,"value"))===names.collection && identifier(field(arg,"subscript"))===name) {keep("body",action,undefined,["loop"]);bodyOutput=action;}
        else if(!["identifier","integer","float","string"].includes(arg.type))issue("unsupported","This body output has an unverified relationship.",action);
      } else {
        const left=identifier(field(action,"left")),rhs=field(action,"right")!;
        if(left && ["print","range","len","sum"].includes(left)) {issue("unsupported","A body assignment shadows a required Python tool.",action);continue;}
        if(left===names.collection || left===name) {issue("unsupported","Mutating collection or loop target is outside the frozen subset.",action);continue;}
        if(kind!=="accumulator") {issue("unsupported","Additional body state is outside this iteration objective.",action);continue;}
        if(left===names.initial) {
          const right=unwrap(rhs);
          const augmented=action.type==="augmented_assignment" && action.children.some((c) => c.type==="+=") && identifier(right)===name;
          const addition=action.type==="assignment" && right.type==="binary_operator" && raw(field(right,"operator")!)==="+" && ((identifier(field(right,"left"))===names.initial && identifier(field(right,"right"))===name) || (identifier(field(right,"right"))===names.initial && identifier(field(right,"left"))===name));
          if((augmented || addition) && found.initial) keep("update",action,names.initial,["initial","loop"]);
          else reset=true;
        } else if(action.type!=="assignment" || number(rhs)===null)issue("unsupported","The accumulator body's extra assignment is not a proved harmless scalar.",action);
      }
    }
    if(reset) {delete found.update;delete nodes.update;delete names.update;}
    if(kind==="boundary" && stop && bodyOutput && actions.length===1) {
      boundary={kind:extra ? "extra" : "safe",collectionName:names.collection,indexName:name,values:[...values],stopRange:{...stop.range},bodyRange:{...bodyOutput.range},loopRange:{...n.range},expectedPrefix:values.map(String).join("\n")+"\n"};
      if(!extra)keep("boundary",stop,undefined,["loop","body"]);
    }
  }
  for(const n of statements(root)) {
    if(n.type==="ERROR" || n.hasError && n.type!=="for_statement") continue;
    if(n.type==="assignment")topAssignment(n);
    else if(n.type==="for_statement")forLoop(n);
    else if(n.type==="call") {const arg=outputArg(n);if(!arg) {issue("unsupported","Unsupported top-level call.",n);continue;}const name=identifier(arg);if(kind==="average" && name===names.average && found.average)keep("output",n,undefined,["average"]);else if(kind==="accumulator" && name===names.initial && found.update && nodes.loop && n.range.start>nodes.loop.range.end)keep("output",n,undefined,["update"]);else if(!["identifier","integer","float","string"].includes(arg.type))expression(arg);}
    else if(n.type!=="pass_statement")issue("unsupported",`Unsupported top-level statement: ${n.type}.`,n);
  }
  if(root.hasError)issues.unshift({kind:"syntax",reason:"Incomplete or malformed Python; earlier supported structure remains inspectable."});
  const uncertain=issues.some((i) => i.kind==="unsupported" || i.kind==="ambiguous");
  const action=(role:string):ActionRecognition => ({status:uncertain ? "uncertain" : found[role] ? "completed" : root.hasError ? "incomplete" : "absent",confidence:uncertain ? "low" : "high",reason:uncertain ? "Unsupported structure prevents a confident authored role." : found[role] ? found[role].reason : `The required ${role} action is not yet demonstrated.`,evidence:found[role] ? [found[role]] : []});
  const steps=problem.steps.map((s) => {const role=Object.keys(w.planning.roles).find((r) => w.planning.roles[r]===s.id)!;return {...action(role),stepId:s.id,recogniserId:s.recogniserId,prerequisiteIds:[...s.prerequisiteIds],prerequisitesSatisfied:false};});
  for(const s of steps)s.prerequisitesSatisfied=s.prerequisiteIds.every((id) => steps.some((p) => p.stepId===id && p.status==="completed"));
  const recognition:SemanticRecognition={schemaVersion:1,policyVersion:w.assessment.recognitionPolicyVersion,source,problemId:problem.id,contentVersion:problem.version,syntaxBlocked:root.hasError,issues,steps,recognisedStepIds:steps.filter((s) => s.status==="completed").map((s) => s.stepId),actions:{calculation:action(kind==="average" ? "average" : kind==="accumulator" ? "update" : "loop"),storage:action(kind==="average" ? "average" : kind==="accumulator" ? "initial" : "collection"),output:action(kind==="average" || kind==="accumulator" ? "output" : "body")},...(boundary && !uncertain && !root.hasError ? {boundaryEvidence:boundary} : {})};
  return {recognition,names,nodes,values};
}
