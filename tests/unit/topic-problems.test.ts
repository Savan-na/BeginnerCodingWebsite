import {beforeAll,afterAll,describe,it,expect} from "vitest";
import {Parser,Language} from "web-tree-sitter";
import {resolve} from "node:path";
import {templateWorkspaces} from "../../content/families/template-workspaces";
import {validateM12Bundle} from "../../content/m12-bundle";
import {snapshotSyntax} from "../../lib/parser/syntax-snapshot";
import {recogniseProblem} from "../../lib/step-engine/recognise";
import {selectNextAction} from "../../lib/step-engine/select-next-action";
import {planSafeEdit,candidateSource} from "../../lib/step-engine/plan-safe-edit";
import {tokenise} from "../../lib/step-engine/recognise-template";
import {assessProblem} from "../../lib/assessment/assess";
import {RUNTIME_LIMITS} from "../../features/runtime/limits";
import type {AssessmentSnapshot} from "../../lib/contracts/assessment";
import {topicPrograms} from "../fixtures/topic-programs";

/** The program without its last line; an emptied block keeps a `pass` at that line's indentation. */
const withoutLast=(source:string) => {const lines=source.trimEnd().split("\n"),last=lines.pop()!,indent=/^[ \t]*/.exec(last)![0];return [...lines,...(indent ? [indent+"pass"] : [])].join("\n")+"\n";};
let parser:Parser;
beforeAll(async () => {await Parser.init();parser=new Parser();parser.setLanguage(await Language.load(resolve("node_modules/tree-sitter-python/tree-sitter-python.wasm")));});
afterAll(() => parser?.delete());
const parse=async (source:string) => {const tree=parser.parse(source)!;try{return snapshotSyntax(source,tree.rootNode);}finally{tree.delete();}};

describe("template tokeniser",() => {
  it("ignores spacing, comments and quote style, keeps f-string text and its names",() => {
    const a=tokenise('print( f"{size} {colour}" )  # x')!,b=tokenise("print(f'{size} {colour}')")!;
    expect(a.map((t) => [t.kind,t.value])).toEqual(b.map((t) => [t.kind,t.value]));
    expect(a.filter((t) => t.kind==="name").map((t) => t.value)).toEqual(["print","size","colour"]);
    expect(tokenise("x = 1_000")![2].value).toBe("i1000");
    expect(tokenise('s = "unterminated')).toBeNull();
  });
});

for(const w of templateWorkspaces)describe(w.problem.id,() => {
  const programs=topicPrograms[w.problem.id];
  const recognise=async (source:string) => recogniseProblem(await parse(source),w.problem);
  const plan=async (source:string) => {const recognition=await recognise(source);return planSafeEdit({source,problem:w.problem,recognition,proposal:selectNextAction(source,w.problem,recognition)},parse);};
  const assess=async (source:string,stdout=w.problem.functionalTests[0].expectedStdout) => {
    const snapshot:AssessmentSnapshot={source,sourceRevision:0,workspaceId:"current",problemId:w.problem.id,contentVersion:1,assessmentPolicyVersion:w.assessment.policyVersion};
    const result={runId:"current-run",source,mode:"run" as const,status:"finished" as const,stdout,stderr:"",error:null,trace:[],traceTruncated:false};
    const runtime={snapshot,runId:result.runId,limits:RUNTIME_LIMITS,state:{status:"finished" as const,runId:result.runId,message:"typed policy fixture, not runtime proof",result}};
    return assessProblem(snapshot,w.problem,w.assessment,runtime,{snapshot,recognition:await recognise(source)});
  };

  it("is in the validated bundle, with its skill, pattern and context",() => {
    const b=validateM12Bundle();expect(b.problems.some((p) => p.id===w.problem.id)).toBe(true);
    expect(b.registry.skills.find((s) => s.id===w.problem.primarySkillId)?.patternIds).toContain(w.problem.patternId);
    expect(b.registry.contexts.some((c) => c.id===w.problem.contextId)).toBe(true);
  });
  it("every authored form tokenises, and every phrase is in the prompt",() => {
    for(const t of w.planning.templates)for(const c of [...t.code,t.insert])expect(tokenise(c),c).not.toBeNull();
    for(const m of w.problem.mappings)expect(w.problem.prompt).toContain(m.exactPhrase);
  });
  it("the canonical program establishes every step and passes both checks",async () => {
    const r=await recognise(programs.canonical);expect(r.issues).toEqual([]);expect(r.recognisedStepIds).toHaveLength(w.problem.steps.length);
    const a=await assess(programs.canonical);expect(a.functional.status).toBe("pass");expect(a.concept.status).toBe("pass");
    expect((await plan(programs.canonical)).kind).toBe("no-edit");
  });
  for(const [i,source] of programs.alternatives.entries())it(`accepts alternative valid code ${i+1}: own names, comments, other accepted forms`,async () => {
    const r=await recognise(source);expect(r.issues).toEqual([]);expect((await assess(source)).concept.status).toBe("pass");
  });
  it("CRLF line endings are accepted",async () => {expect((await assess(programs.canonical.replaceAll("\n","\r\n"))).concept.status).toBe("pass");});
  it("printing the expected output directly passes the output but not the concept",async () => {const a=await assess(programs.direct);expect(a.functional.status).toBe("pass");expect(a.concept.status).toBe("fail");});
  it("a missing last step is a clear 'not yet', and Next Step adds exactly it",async () => {
    const source=withoutLast(programs.canonical);
    const a=await assess(source,"x\n");expect(a.concept.status).toBe("fail");
    const p=await plan(source);if(p.kind!=="candidate-edit")throw new Error(p.reason);expect(p.stepId).toBe(w.problem.steps.at(-1)!.id);
  });
  it("from empty source each Next Step adds one statement, never the solution, and ends with a passing program",async () => {
    let source="";
    for(const step of w.problem.steps){const p=await plan(source);if(p.kind!=="candidate-edit")throw new Error(`${step.id}: ${p.reason}`);expect(p.stepId).toBe(step.id);expect(p.validation.advancedStepIds).toEqual([step.id]);source=candidateSource(source,p.edit);}
    expect((await plan(source)).kind).toBe("no-edit");expect((await assess(source)).concept.status).toBe("pass");
    expect(source).toBe(programs.canonical.replaceAll("\n\n","\n"));
  });
  it("Next Step keeps CRLF, comments and the learner's names",async () => {
    let source="# 🌏 learner  \r\n\r\n";
    for(const step of w.problem.steps){const p=await plan(source);if(p.kind!=="candidate-edit")throw new Error(`${step.id}: ${p.reason}`);const after=candidateSource(source,p.edit);expect(after.slice(0,p.edit.start)).toBe(source.slice(0,p.edit.start));expect(after.slice(p.edit.start+p.edit.text.length)).toBe(source.slice(p.edit.end));expect(after.replaceAll("\r\n","")).not.toContain("\n");source=after;}
    expect(source.startsWith("# 🌏 learner  \r\n\r\n")).toBe(true);
    const partial=withoutLast(programs.alternatives[0]);
    const p=await plan(partial);if(p.kind!=="candidate-edit")throw new Error(p.reason);
    const done=candidateSource(partial,p.edit);expect((await assess(done)).concept.status).toBe("pass");
  });
  for(const unfamiliar of ["while True:\n    break\n","import os\n","x = [n for n in range(3)]\n"])it(`unfamiliar valid Python stays uncertain: ${unfamiliar.split("\n")[0]}`,async () => {expect((await assess(unfamiliar)).concept.status).toBe("uncertain");expect((await plan(unfamiliar)).kind).toBe("hint-fallback");});
  it("Hints never contain code-revealing flags and cover the five categories",() => {expect(w.problem.hints.map((h) => h.category)).toEqual(["tools","variables","logic","pseudocode","structure"]);expect(w.problem.hints.every((h) => !h.codeRevealing)).toBe(true);});
});
