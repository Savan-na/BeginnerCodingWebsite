import { beforeAll, afterAll, describe, expect, it } from "vitest";
import { Parser, Language } from "web-tree-sitter";
import { resolve } from "node:path";
import { multiplicationWorkspaces } from "../../content/variables/multiplication-workspaces";
import { snapshotSyntax } from "../../lib/parser/syntax-snapshot";
import { recogniseProblem } from "../../lib/step-engine/recognise";
import { selectNextAction } from "../../lib/step-engine/select-next-action";
import { candidateSource, isPlanCurrent, planSafeEdit } from "../../lib/step-engine/plan-safe-edit";
import { assessConcept } from "../../lib/assessment/concept";
import type { AssessmentSnapshot } from "../../lib/contracts/assessment";
import { assessProblem } from "../../lib/assessment/assess";
import { RUNTIME_LIMITS } from "../../features/runtime/limits";
import { validateArithmeticAssessment, validateArithmeticPlanning } from "../../content/schema/arithmetic-profile";
import { validateLocalAttempt } from "../../lib/persistence/local-attempt-schema";
import { freshLocalAttempt, historicalFinding, emptyMetadata, endAttempt, validateHistory } from "../../lib/persistence/local-lifecycle-policy";
import { classifyAttempt } from "../../lib/evidence/classify-attempt";
let parser: Parser;
beforeAll(async () => { await Parser.init();parser=new Parser();parser.setLanguage(await Language.load(resolve("node_modules/tree-sitter-python/tree-sitter-python.wasm"))); });
afterAll(() => parser?.delete());
const parse = async (source: string) => { const tree=parser.parse(source)!;try { return snapshotSyntax(source,tree.rootNode); } finally { tree.delete(); } };
for(const w of multiplicationWorkspaces) describe(w.problem.id, () => {
  const [a,b]=w.planning.inputs.map((i) => i.value);
  const analyse = async (source: string) => recogniseProblem(await parse(source),w.problem);
  const plan = async (source: string) => { const recognition=await analyse(source);return planSafeEdit({source,problem:w.problem,recognition,proposal:selectNextAction(source,w.problem,recognition)},parse); };
  const concept = async (source: string) => { const snapshot: AssessmentSnapshot={source,sourceRevision:0,workspaceId:"test",problemId:w.problem.id,contentVersion:1,assessmentPolicyVersion:w.assessment.policyVersion}; return assessConcept(snapshot,w.problem,w.assessment,{snapshot,recognition:await analyse(source)}); };
  it("validates exact profiles and rejects incompatible fixed-output/step references", () => { expect(validateArithmeticAssessment(w.assessment,w.problem)).toEqual(w.assessment);expect(validateArithmeticPlanning(w.planning,w.problem)).toEqual(w.planning);expect(() => validateArithmeticPlanning({...w.planning,resultName:"other"},w.problem)).toThrow();const problem=structuredClone(w.problem);problem.functionalTests[0].expectedStdout="999\n";expect(() => validateArithmeticAssessment(w.assessment,problem)).toThrow(); });
  for(const [kind,code,stdout,f,c] of [
    ["both pass",`x=${a}\ny=${b}\nr=x*y\nprint(r)`,`${a*b}\n`,"pass","pass"],
    ["direct print",`x=${a}\ny=${b}\nprint(x*y)`,`${a*b}\n`,"pass","fail"],
    ["hardcode",`print(${a*b})`,`${a*b}\n`,"pass","fail"],
    ["different fixed values",`x=${a+1}\ny=${b}\nr=x*y\nprint(r)`,`${(a+1)*b}\n`,"fail","pass"],
    ["extra output",`x=${a}\ny=${b}\nr=x*y\nprint(r)`, `debug\n${a*b}\n`,"fail","pass"],
    ["missing newline",`x=${a}\ny=${b}\nr=x*y\nprint(r)`, `${a*b}`,"fail","pass"],
  ]) it(`separate functional/concept contracts: ${kind}`,async () => {
    const snapshot: AssessmentSnapshot={source:code,sourceRevision:0,workspaceId:"test",problemId:w.problem.id,contentVersion:1,assessmentPolicyVersion:w.assessment.policyVersion};
    const result={runId:"run",source:code,mode:"run" as const,status:"finished" as const,stdout,stderr:"",error:null,trace:[],traceTruncated:false};
    const runtime={snapshot,runId:"run",limits:RUNTIME_LIMITS,state:{status:"finished" as const,runId:"run",message:"fixture",result}};
    const recognition={snapshot,recognition:await analyse(code)}, value=assessProblem(snapshot,w.problem,w.assessment,runtime,recognition);
    expect(value.functional.status).toBe(f);expect(value.concept.status).toBe(c);
    expect(assessProblem({...snapshot,sourceRevision:1},w.problem,w.assessment,runtime,recognition).functional.status).toBe("stale");
    expect(assessProblem({...snapshot,sourceRevision:1},w.problem,w.assessment,runtime,recognition).concept.status).toBe("unavailable");
    const record=freshLocalAttempt(w.problem,"attempt","2026-10-07T00:00:00Z",[]);record.source=code;
    const classification=classifyAttempt({attemptId:record.attemptId,problemId:w.problem.id,contentVersion:1,snapshot,latestRunId:"run"},{attemptId:record.attemptId,problemId:w.problem.id,contentVersion:1,assessment:value},[],[]);
    const finding=historicalFinding(record,value,classification,"2026-10-07T00:01:00Z");expect(finding?.assessmentPolicyVersion).toBe("multiplication-assessment-v1");
    const history=endAttempt(record,emptyMetadata(record),finding,"2026-10-07T00:02:00Z",w.problem);expect(validateHistory(history,w.problem)).not.toBeNull();
    if(history.finding) { history.finding.assessmentPolicyVersion="addition-assessment-v1";expect(validateHistory(history,w.problem)).toBeNull(); }
    expect(validateLocalAttempt(record,multiplicationWorkspaces.find((other) => other!==w)!.problem).kind).not.toBe("compatible");
  });
  for(const [label,source] of Object.entries({ canonical:`a=${a}\nb=${b}\nresult=a*b\nprint(result)`, reversed:`y=${b}\nx=${a}\ntotal=y*x\nprint(total)`, unicode:`# 🌏 unchanged\nα=${a} # input\nβ=${b}\nanswer=(α * β)\nprint(answer)`, spaced:`x = ${a}; y = ${b}; result = x * y; print( result )` })) it(`recognises ${label} with real grammar and a coherent concept chain`, async () => { const r=await analyse(source);expect(r.recognisedStepIds).toHaveLength(4);expect(r.policyVersion).toBe("multiplication-structural-v1");expect((await concept(source)).status).toBe("pass");expect(r.source).toBe(source); });
  it("direct print and hardcoded output do not demonstrate the stored result", async () => { expect((await concept(`a=${a}\nb=${b}\nprint(a*b)`)).status).toBe("fail");expect((await concept(`print(${a*b})`)).status).toBe("fail"); });
  it("unfamiliar or wrong operator remains uncertain without overwriting", async () => { for(const source of [`a=${a}\nb=${b}\nr=a+b\nprint(r)`,`a,b=${a},${b}\nprint(a*b)`]) { expect((await concept(source)).status).toBe("uncertain"); expect((await plan(source)).kind).toBe("hint-fallback"); } });
  it("empty to complete advances exactly one semantic action per request", async () => { let source="";for(const step of w.problem.steps) { const p=await plan(source);expect(p.kind).toBe("candidate-edit");if(p.kind!=="candidate-edit")throw new Error(p.reason);expect(p.stepId).toBe(step.id);expect(p.validation.advancedStepIds).toEqual([step.id]);source=candidateSource(source,p.edit); }expect((await plan(source)).kind).toBe("no-edit"); });
  it("reuses learner names and preserves comments, whitespace and direct print byte-for-byte", async () => { const source=`# keep  \n\nα=${a} # price\nβ=${b}\nprint(α*β)\n`; const p=await plan(source);expect(p.kind).toBe("candidate-edit");if(p.kind!=="candidate-edit")throw new Error(p.reason);const after=candidateSource(source,p.edit);expect(after.slice(0,p.edit.start)).toBe(source.slice(0,p.edit.start));expect(after.slice(p.edit.start+p.edit.text.length)).toBe(source.slice(p.edit.end));expect(after).toContain(`= α * β`);expect(after).toContain("print(α*β)\n"); });
  it("uses deterministic safe result names on collisions", async () => { const source=`${w.planning.resultName}='note'\nx=${a}\ny=${b}\n`;const p=await plan(source);expect(p.kind).toBe("candidate-edit");if(p.kind==="candidate-edit")expect(p.edit.text).toContain(`${w.planning.resultName}_2 = x * y`); });
  it("only constrained incomplete multiplication repairs require consent", async () => { const source=`x=${a}\ny=${b}\nanswer=x*`;const p=await plan(source);expect(p.kind).toBe("repair-proposal");if(p.kind!=="repair-proposal")throw new Error(p.reason);expect(p.requiresAcceptance).toBe(true);expect(p.edit.text).toBe(" y");expect((await plan(`x=${a}\ny=`)).kind).toBe("hint-fallback"); });
  it("stale proposal, source, content and cross-problem plans are rejected", async () => { const source=`x=${a}\ny=${b}\n`, recognition=await analyse(source), proposal=selectNextAction(source,w.problem,recognition);const p=await plan(source);expect(isPlanCurrent(p,{source,problem:w.problem})).toBe(true);expect(isPlanCurrent(p,{source:source+"# changed",problem:w.problem})).toBe(false);expect(isPlanCurrent(p,{source,problem:{...w.problem,version:2}})).toBe(false);expect(isPlanCurrent(p,{source,problem:multiplicationWorkspaces.find((other) => other!==w)!.problem})).toBe(false);expect((await planSafeEdit({source:source+"# changed",problem:w.problem,recognition,proposal},parse)).kind).toBe("hint-fallback"); });
});
