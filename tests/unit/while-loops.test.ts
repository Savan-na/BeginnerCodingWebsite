import {beforeAll,afterAll,describe,it,expect} from "vitest";
import {Parser,Language} from "web-tree-sitter";
import {resolve} from "node:path";
import {whileWorkspaces} from "../../content/families/while-workspaces";
import {validateM12Bundle} from "../../content/m12-bundle";
import {snapshotSyntax} from "../../lib/parser/syntax-snapshot";
import {recogniseProblem} from "../../lib/step-engine/recognise";
import {selectNextAction} from "../../lib/step-engine/select-next-action";
import {planSafeEdit,candidateSource} from "../../lib/step-engine/plan-safe-edit";
import {assessProblem} from "../../lib/assessment/assess";
import {RUNTIME_LIMITS} from "../../features/runtime/limits";
import type {AssessmentSnapshot} from "../../lib/contracts/assessment";

let parser:Parser;
beforeAll(async () => {await Parser.init();parser=new Parser();parser.setLanguage(await Language.load(resolve("node_modules/tree-sitter-python/tree-sitter-python.wasm")));});
afterAll(() => parser?.delete());
const parse=async (source:string) => {const tree=parser.parse(source)!;try{return snapshotSyntax(source,tree.rootNode);}finally{tree.delete();}};

const canonical="saved = 0\nweeks = 0\nwhile saved < 50:\n    saved += 15\n    weeks += 1\nprint(weeks)\n";

for(const w of whileWorkspaces)describe(w.problem.id,() => {
  const recognise=async (source:string) => recogniseProblem(await parse(source),w.problem);
  const plan=async (source:string) => {const recognition=await recognise(source);return planSafeEdit({source,problem:w.problem,recognition,proposal:selectNextAction(source,w.problem,recognition)},parse);};
  const assess=async (source:string,stdout=w.problem.functionalTests[0].expectedStdout) => {
    const snapshot:AssessmentSnapshot={source,sourceRevision:0,workspaceId:"current",problemId:w.problem.id,contentVersion:1,assessmentPolicyVersion:w.assessment.policyVersion};
    const result={runId:"current-run",source,mode:"run" as const,status:"finished" as const,stdout,stderr:"",error:null,trace:[],traceTruncated:false};
    const runtime={snapshot,runId:result.runId,limits:RUNTIME_LIMITS,state:{status:"finished" as const,runId:result.runId,message:"typed policy fixture, not runtime proof",result}};
    return assessProblem(snapshot,w.problem,w.assessment,runtime,{snapshot,recognition:await recognise(source)});
  };

  it("is registered in the validated bundle with a while skill and its own pattern",() => {
    const b=validateM12Bundle();expect(b.problems.some((p) => p.id===w.problem.id)).toBe(true);
    expect(b.registry.skills.find((s) => s.id==="construct_while_loop")?.patternIds).toContain("conditional_repetition");
  });
  it("the canonical program establishes every action and passes both checks",async () => {
    const r=await recognise(canonical);expect(r.issues).toEqual([]);expect(r.recognisedStepIds).toHaveLength(w.problem.steps.length);
    const a=await assess(canonical);expect(a.functional.status).toBe("pass");expect(a.concept.status).toBe("pass");expect((await plan(canonical)).kind).toBe("no-edit");
  });
  for(const [label,source] of [
    ["learner names and <=",canonical.replaceAll("saved","money").replaceAll("weeks","n").replace("< 50","<= 49")],
    ["reversed comparison and long-form update","saved = 0\nweeks = 0\nwhile 50 > saved:\n    weeks += 1\n    saved = saved + 15\nprint(weeks)\n"],
    ["counter declared first, comments and CRLF",("# plan\nweeks = 0\nsaved = 0\n\nwhile saved < 50:  # keep going\n    saved += 15\n    weeks += 1\nprint(weeks)\n").replaceAll("\n","\r\n")],
  ] as const)it(`accepts alternative valid code: ${label}`,async () => {const a=await assess(source);expect(a.concept.status).toBe("pass");});
  it("printing the answer directly passes output but not the concept",async () => {const a=await assess("print(4)\n");expect(a.functional.status).toBe("pass");expect(a.concept.status).toBe("fail");});
  it("a for loop over a fixed range does not demonstrate the while loop",async () => {const a=await assess("saved = 0\nweeks = 0\nfor i in range(4):\n    saved += 15\n    weeks += 1\nprint(weeks)\n");expect(a.concept.status).not.toBe("pass");});
  it("a body that never changes the tested total is not the progress step",async () => {const r=await recognise("saved = 0\nweeks = 0\nwhile saved < 50:\n    weeks += 1\nprint(weeks)\n");expect(r.recognisedStepIds).not.toContain(w.planning.roles.add);});
  it("printing inside the loop is not the after-loop result",async () => {const r=await recognise("saved = 0\nweeks = 0\nwhile saved < 50:\n    saved += 15\n    weeks += 1\n    print(weeks)\n");expect(r.recognisedStepIds).not.toContain(w.planning.roles.output);});
  it("printing the total, or printing inside the loop, is a clear 'not yet' rather than uncertainty",async () => {
    for(const source of [canonical.replace("print(weeks)","print(saved)"),canonical.replace("    weeks += 1\nprint(weeks)","    weeks += 1\n    print(weeks)")]){const a=await assess(source,"x\n");expect(a.concept.status).toBe("fail");}
  });
  it("from empty source each Next Step advances exactly one action and never the whole solution",async () => {
    let source="";
    for(const step of w.problem.steps){const p=await plan(source);expect(p.kind).toBe("candidate-edit");if(p.kind!=="candidate-edit")throw new Error(p.reason);expect(p.stepId).toBe(step.id);expect(p.validation.advancedStepIds).toEqual([step.id]);expect(p.edit.text.split("\n").filter((l) => l.trim()).length).toBeLessThanOrEqual(2);source=candidateSource(source,p.edit);}
    expect((await plan(source)).kind).toBe("no-edit");expect((await assess(source)).concept.status).toBe("pass");
  });
  it("Next Step keeps CRLF and unrelated bytes on every action",async () => {
    let source="# 🌏 learner  \r\n\r\n";
    for(const step of w.problem.steps){const p=await plan(source);if(p.kind!=="candidate-edit")throw new Error(p.reason);expect(p.stepId).toBe(step.id);const after=candidateSource(source,p.edit);expect(after.slice(0,p.edit.start)).toBe(source.slice(0,p.edit.start));expect(after.slice(p.edit.start+p.edit.text.length)).toBe(source.slice(p.edit.end));expect(after.replaceAll("\r\n","")).not.toContain("\n");source=after;}
  });
  it("Next Step reuses learner names and keeps tab indentation in the body",async () => {
    const source="money = 0\nn = 0\nwhile money < 50:\n\tmoney += 15\n";const p=await plan(source);
    if(p.kind!=="candidate-edit")throw new Error(p.reason);expect(p.edit.text).toBe("\tn += 1\n");
  });
  it("an unfinished header needs explicit acceptance",async () => {const p=await plan("saved = 0\nweeks = 0\nwhile saved < 50");expect(p.kind).toBe("repair-proposal");if(p.kind==="repair-proposal")expect(p.requiresAcceptance).toBe(true);});
  for(const unfamiliar of ["while True:\n    break\n","def helper():\n    pass\nhelper()\n","import math\n"])it(`unfamiliar valid Python stays uncertain: ${unfamiliar.split("\n")[0]}`,async () => {expect((await assess(unfamiliar)).concept.status).toBe("uncertain");expect((await plan(unfamiliar)).kind).toBe("hint-fallback");});
});
