import { expect, test } from "@playwright/test";
import { addTwoNumbers as problem } from "../../content/variables/add-two-numbers";

test.beforeEach(async ({ page }) => { await page.goto("/problem/add-two-numbers"); await expect(page.getByText("Monaco ready · Python")).toBeVisible(); });

test("production planner validates one action without applying it to Monaco", async ({ page }) => {
  const samples = ["", "first_number=5", "x=5\ny=10\n", "a=5\nb=10\nprint(a+b)\n", "x=5\ny=10\nanswer=x+y\n", 'result="notes"\nα=5\nβ=10\n', "a=5\nb=10\nr=a+b\nprint(r)"];
  const rows = await page.evaluate(async ({ problem, samples }) => {
    const semanticUrl = "/vendor/analysis/semantic.js", selectorUrl = "/vendor/analysis/next-action.js", plannerUrl = "/vendor/analysis/planner.js", editorUrl = "/vendor/monaco/editor.js";
    const semantic = await import(semanticUrl) as typeof import("../../lib/step-engine/browser");
    const selector = await import(selectorUrl) as typeof import("../../lib/step-engine/next-action-browser");
    const planner = await import(plannerUrl) as typeof import("../../lib/step-engine/planner-browser");
    const monaco = await import(editorUrl) as typeof import("monaco-editor");
    const model = monaco.editor.getModels()[0], rows = [];
    for (const source of samples) {
      model.setValue(source); // Fixture setup only. Candidate source is never put in Monaco.
      const recognition = await semantic.analyseProblem(source, problem), proposal = await selector.proposeNextAction(source, problem);
      const input = { source, problem, recognition, proposal };
      const plan = await planner.planProblemEdit(input);
      let candidate = null, afterRecognition = null;
      if (plan.kind === "candidate-edit" || plan.kind === "repair-proposal") {
        candidate = source.slice(0, plan.edit.start) + plan.edit.text + source.slice(plan.edit.end);
        afterRecognition = await semantic.analyseProblem(candidate, problem);
      }
      rows.push({ plan, candidate, afterRecognition, editorSource: model.getValue(), current: planner.isPlanCurrent(plan, input) });
    }
    return rows;
  }, { problem, samples });
  expect(rows.map(({ plan }) => plan.kind === "candidate-edit" ? plan.stepId : plan.kind)).toEqual(["add_step_first", "add_step_second", "add_step_sum", "add_step_sum", "add_step_output", "add_step_sum", "no-edit"]);
  for (const [index, row] of rows.entries()) {
    expect(row.editorSource).toBe(samples[index]); expect(row.current).toBe(true);
    if (row.plan.kind === "candidate-edit" || row.plan.kind === "repair-proposal") {
      expect(row.plan.validation.advancedStepIds).toEqual([row.plan.stepId]);
      expect(row.afterRecognition?.syntaxBlocked).toBe(false);
      expect(row.afterRecognition?.recognisedStepIds).toContain(row.plan.stepId);
      expect(row.candidate?.slice(0, row.plan.edit.start)).toBe(samples[index].slice(0, row.plan.edit.start));
      expect(row.candidate?.slice(row.plan.edit.start + row.plan.edit.text.length)).toBe(samples[index].slice(row.plan.edit.end));
    }
  }
  expect(rows[2].candidate).toBe("x=5\ny=10\nresult = x + y\n");
  expect(rows[3].candidate).toBe("a=5\nb=10\nresult = a + b\nprint(a+b)\n");
  expect(rows[5].candidate).toBe('result="notes"\nα=5\nβ=10\nresult_2 = α + β\n');
  await expect(page.getByRole("button", { name: "Next Step", exact: true })).toHaveCount(0);
});

test("real grammar constrains repair and preserves unfinished learner source", async ({ page }) => {
  const samples = ["x=5\ny=10\nanswer=x+ # keep\n", "a=5\nb=", "result=a+", "print(", "a=5; b=10; print(a+b)"];
  const rows = await page.evaluate(async ({ problem, samples }) => {
    const s = "/vendor/analysis/semantic.js", n = "/vendor/analysis/next-action.js", p = "/vendor/analysis/planner.js", e = "/vendor/monaco/editor.js";
    const semantic = await import(s) as typeof import("../../lib/step-engine/browser");
    const selector = await import(n) as typeof import("../../lib/step-engine/next-action-browser");
    const planner = await import(p) as typeof import("../../lib/step-engine/planner-browser");
    const monaco = await import(e) as typeof import("monaco-editor");
    const model = monaco.editor.getModels()[0], rows = [];
    for (const source of samples) {
      model.setValue(source);
      const plan = await planner.planProblemEdit({ source, problem, recognition: await semantic.analyseProblem(source, problem), proposal: await selector.proposeNextAction(source, problem) });
      rows.push({ plan, after: model.getValue() });
    }
    return rows;
  }, { problem, samples });
  expect(rows[0].plan).toMatchObject({ kind: "repair-proposal", stepId: "add_step_sum", requiresAcceptance: true, edit: { text: " y" } });
  expect(rows.slice(1).map((row) => row.plan.kind)).toEqual(["hint-fallback", "hint-fallback", "hint-fallback", "hint-fallback"]);
  rows.forEach((row, index) => expect(row.after).toBe(samples[index]));
});

test("manual source edits invalidate both proposal input and existing plan", async ({ page }) => {
  const result = await page.evaluate(async (problem) => {
    const s = "/vendor/analysis/semantic.js", n = "/vendor/analysis/next-action.js", p = "/vendor/analysis/planner.js", e = "/vendor/monaco/editor.js";
    const semantic = await import(s) as typeof import("../../lib/step-engine/browser");
    const selector = await import(n) as typeof import("../../lib/step-engine/next-action-browser");
    const planner = await import(p) as typeof import("../../lib/step-engine/planner-browser");
    const monaco = await import(e) as typeof import("monaco-editor");
    const model = monaco.editor.getModels()[0], source = "a=5"; model.setValue(source);
    const input = { source, problem, recognition: await semantic.analyseProblem(source, problem), proposal: await selector.proposeNextAction(source, problem) };
    const plan = await planner.planProblemEdit(input);
    model.setValue("a=5\nb=10");
    return { stale: planner.isPlanCurrent(plan, { ...input, source: model.getValue() }), result: await planner.planProblemEdit({ ...input, source: model.getValue() }), source: model.getValue() };
  }, problem);
  expect(result.stale).toBe(false); expect(result.result.kind).toBe("hint-fallback"); expect(result.source).toBe("a=5\nb=10");
});

test("actual NameError remains authored help rather than a guessed repair", async ({ page }) => {
  const result = await page.evaluate(async (problem) => {
    const source = "x=5\ny=10\nr=x+missing";
    const runtime = await new Promise<import("../../lib/contracts/runtime").ExecutionResult>((resolve, reject) => {
      const worker = new Worker("/workers/python.worker.js", { type: "module" });
      const timer = setTimeout(() => { worker.terminate(); reject(new Error("Worker timeout")); }, 20000);
      worker.onmessage = ({ data }) => {
        if (data.type === "ready") worker.postMessage({ v: 1, type: "execute", requestId: "planner-proof", runId: "planner-run", source, mode: "run", limits: { timeoutMs: 5000, outputBytes: 65536, sourceBytes: 51200, traceEvents: 10000, valueDepth: 2 } });
        else { clearTimeout(timer); worker.terminate(); if (data.type === "result") resolve(data.result); else reject(new Error("Runtime initialization failed")); }
      };
      worker.postMessage({ v: 1, type: "initialise", requestId: "planner-proof" });
    });
    const s = "/vendor/analysis/semantic.js", n = "/vendor/analysis/next-action.js", p = "/vendor/analysis/planner.js";
    const semantic = await import(s) as typeof import("../../lib/step-engine/browser");
    const selector = await import(n) as typeof import("../../lib/step-engine/next-action-browser");
    const planner = await import(p) as typeof import("../../lib/step-engine/planner-browser");
    const latestRuntime = { problemId: problem.id, contentVersion: problem.version, result: runtime };
    const plan = await planner.planProblemEdit({ source, problem, latestRuntime, recognition: await semantic.analyseProblem(source, problem), proposal: await selector.proposeNextAction(source, problem, latestRuntime) });
    return { error: runtime.error?.type, plan };
  }, problem);
  expect(result.error).toBe("NameError"); expect(result.plan).toMatchObject({ kind: "hint-fallback", category: "variables", latestRunId: "planner-run" });
});
