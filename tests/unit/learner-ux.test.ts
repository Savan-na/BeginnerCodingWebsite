import { describe, expect, test } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { additionPresentation as presentation } from "../../content/variables/add-two-numbers-presentation";
import { validateLearnerPresentation } from "../../content/schema/learner-presentation";
import { addTwoNumbers as problem } from "../../content/variables/add-two-numbers";
import { additionAssessment } from "../../content/variables/add-two-numbers-assessment";
import { ASSESSMENT_POLICY, type AssessmentSnapshot } from "../../lib/contracts/assessment";
import type { RuntimeState, ExecutionResult } from "../../lib/contracts/runtime";
import { REPLAY_POLICY, type ReplayTrace } from "../../lib/contracts/trace-replay";
import { assessProblem } from "../../lib/assessment/assess";
import { RUNTIME_LIMITS } from "../../features/runtime/limits";
import { firstReplayLine, runtimeView, showRunAssessment } from "../../lib/presentation/runtime-view";
import { nextStepFeedback } from "../../lib/presentation/next-step-feedback";
import { HintPanel } from "../../features/hints/hint-panel";
import { TracePanel } from "../../features/debugger/trace-panel";
import { initialReplayState } from "../../lib/debugger/replay";
import { AssessmentResults } from "../../features/assessment/assessment-results";

const source = "a=5\nb=10\nresult=a+b\nprint(result)\n";
const snapshot: AssessmentSnapshot = { source, workspaceId: "visit", sourceRevision: 1, problemId: problem.id, contentVersion: 1, assessmentPolicyVersion: ASSESSMENT_POLICY };
const result: ExecutionResult = { source, runId: "run", mode: "run", status: "finished", stdout: "15\n", stderr: "", error: null, trace: [], traceTruncated: false };
const runtime: RuntimeState = { status: "finished", runId: "run", result, message: "Finished" };
const evidence = { snapshot, runId: "run", limits: RUNTIME_LIMITS, state: runtime };
const findings = assessProblem(snapshot, problem, additionAssessment, evidence);
const trace: ReplayTrace = { policyVersion: REPLAY_POLICY, runId: "trace", context: { source, attemptId: "attempt", problemId: problem.id, contentVersion: 1, revision: 1 }, truncated: false, outcome: "finished", events: [{ event: "call", line: 0, locals: {} }, { event: "line", line: 1, locals: {} }, { event: "line", line: 2, locals: { a: { kind: "int", display: "5" } } }] };

describe("authored compact presentation", () => {
  test("references every original logic and pseudocode node without changing the graph", () => {
    const before = structuredClone(problem);
    expect(validateLearnerPresentation(presentation, problem)).toEqual(presentation);
    expect(presentation.flow.map((node) => node.role)).toEqual(["input", "input", "process", "store", "output"]);
    expect(presentation.flow[2].logicNodeId).toBe(presentation.flow[3].logicNodeId);
    expect(problem).toEqual(before);
  });
  test.each(["problemId", "problemVersion"])("rejects mismatched %s", (field) => expect(() => validateLearnerPresentation({ ...presentation, [field]: field === "problemId" ? "different" : 2 }, problem)).toThrow());
  test("rejects invented node links and duplicate visual IDs", () => {
    expect(() => validateLearnerPresentation({ ...presentation, flow: [{ ...presentation.flow[0], logicNodeId: "unknown" }] }, problem)).toThrow();
    expect(() => validateLearnerPresentation({ ...presentation, flow: [...presentation.flow, presentation.flow[0]] }, problem)).toThrow();
  });
  test("rejects missing or duplicated pseudocode references", () => {
    expect(() => validateLearnerPresentation({ ...presentation, pseudocode: presentation.pseudocode.slice(1) }, problem)).toThrow();
    expect(() => validateLearnerPresentation({ ...presentation, pseudocode: presentation.pseudocode.map(() => presentation.pseudocode[0]) }, problem)).toThrow();
  });
  test("pseudocode omits the full executable Python answer", () => {
    expect(presentation.pseudocode.map((line) => line.text)).toEqual(["SET first_number", "SET second_number", "result ← first_number + second_number", "PRINT result"]);
    expect(presentation.pseudocode.map((line) => line.text).join("\n")).not.toMatch(/= 5|= 10|print\(/);
  });
});
describe("Run-driven presentation independent of assessment policy", () => {
  test("no explicit action remains quiet even with internally available findings", () => {
    expect(runtimeView(null, findings)).toBe("idle");
    expect(runtimeView(null, null)).toBe("idle");
  });
  test("normal Run and trace remain separate modes", () => {
    expect(runtimeView("run", findings)).toBe("run"); expect(runtimeView("trace", findings)).toBe("trace");
    expect(showRunAssessment(findings, runtime)).toBe(true);
    expect(showRunAssessment(findings, { ...runtime, result: { ...result, mode: "trace" } })).toBe(false);
  });
  test.each(["sourceRevision", "workspaceId", "source", "contentVersion", "problemId"] as const)("changed %s hides old results", (key) => {
    const changed = { ...snapshot, [key]: typeof snapshot[key] === "number" ? Number(snapshot[key]) + 1 : "different" };
    const current = assessProblem(changed, problem, additionAssessment, evidence);
    // Invalid problem/content contracts have no current result at all.
    if (current.functional.evidenceSnapshot) expect(runtimeView("run", current)).toBe("changed");
    expect(showRunAssessment(current, runtime)).toBe(false);
  });
  test("Undo returning identical source does not revive a prior Run", () => {
    const current = assessProblem({ ...snapshot, sourceRevision: 3 }, problem, additionAssessment, evidence);
    expect(runtimeView("run", current)).toBe("changed"); expect(showRunAssessment(current, runtime)).toBe(false);
  });
  test("missing, different-run or different-source runtime cannot show current grades", () => {
    expect(showRunAssessment(null, runtime)).toBe(false);
    expect(showRunAssessment(findings, { ...runtime, result: null })).toBe(false);
    expect(showRunAssessment(findings, { ...runtime, result: { ...result, runId: "old" } })).toBe(false);
    expect(showRunAssessment(findings, { ...runtime, result: { ...result, source: "print(15)" } })).toBe(false);
  });
  test("presentation never changes findings/runtime evidence", () => {
    const before = structuredClone({ findings, runtime }); runtimeView("run", findings); showRunAssessment(findings, runtime);
    expect({ findings, runtime }).toEqual(before);
  });
});
describe("real-event replay presentation", () => {
  test("first real source line is selected while retaining the prefix", () => { expect(firstReplayLine(trace)).toBe(1); expect(trace.events[0].event).toBe("call"); expect(trace.events).toHaveLength(3); });
  test("no line mapping does not fabricate a line", () => { expect(firstReplayLine({ ...trace, events: trace.events.slice(0, 1) })).toBe(0); });
  test("scannable real values distinguish missing from None", () => {
    const value: ReplayTrace = { ...trace, events: [{ event: "line", line: 1, locals: {} }, { event: "line", line: 2, locals: { value: { kind: "NoneType", display: "None" } } }] };
    const render = (index: number) => renderToStaticMarkup(createElement(TracePanel, { state: { ...initialReplayState, status: "ready", trace: value, index }, problem, stepIds: [], onAction: () => {} }));
    expect(render(0)).toContain("<table"); expect(render(0)).toContain("Not created yet"); expect(render(1)).toContain("<code>None</code>");
    expect(render(1)).toContain("Pause pauses replay only"); expect(render(1)).not.toContain("Debug replay");
  });
  test("idle replay is absent from the visible workspace", () => {
    expect(renderToStaticMarkup(createElement(TracePanel, { state: initialReplayState, problem, stepIds: [], onAction: () => {} }))).toContain('hidden=""');
  });
});
describe("teaching presentation without internal diagnostics", () => {
  test("Hint text remains authored but history/strength counters are not rendered", () => {
    const html = renderToStaticMarkup(createElement(HintPanel, { hints: problem.hints, selected: problem.hints[0], evidence: [], onReveal: () => {} }));
    expect(html).toContain(problem.hints[0].text); expect(html).not.toMatch(/hint-evidence|Help used in this visit|Strength .* of 5/);
  });
  test("output comparison precedes separate functional and concept results", () => {
    const html = renderToStaticMarkup(createElement(AssessmentResults, { value: findings }));
    expect(html.indexOf("Expected vs Observed")).toBeLessThan(html.indexOf("Functional result"));
    expect(html.indexOf("Functional result")).toBeLessThan(html.indexOf("Concept result")); expect(html).toContain("including the final newline");
  });
  test.each([
    ["One programming action added. You can undo it or continue writing.", "Next step added"],
    ["No further structural step is needed. Run and separate assessment are still needed.", "No further structural step. Run to check."],
    ["A code step cannot be chosen safely from this source.", "A step cannot be chosen safely. See Hint."],
    ["Repair cancelled. Your code is unchanged.", "Repair cancelled. Your code is unchanged."],
    ["Undo rollback failed: inspect your source.", "Undo rollback failed: inspect your source."],
  ])("concise feedback preserves outcome and safety: %s", (message, expected) => {
    expect(nextStepFeedback({ busy: false, message, canUndo: false, repair: null, why: null, highlight: null })).toBe(expected);
  });
});
