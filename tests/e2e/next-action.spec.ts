import { expect, test } from "@playwright/test";
import { addTwoNumbers as problem } from "../../content/variables/add-two-numbers";

test.beforeEach(async ({ page }) => { await page.goto("/problem/add-two-numbers"); await expect(page.getByText("Monaco ready · Python")).toBeVisible(); });
test("real browser selector is atomic and source-preserving across required examples", async ({ page }) => {
  const samples = ["", "first_number=5", "a=5\nb=10", "a=5\nb=10\nprint(a+b)", "x=5\ny=10\nanswer=x+y", "x=5\ny=10\nanswer=x+y\nprint(answer)", "a=5\nb=", "result=a+", "print(", "a,b=5,10"];
  const rows = await page.evaluate(async ({ problem, samples }) => {
    const url = "/vendor/analysis/next-action.js", editorUrl = "/vendor/monaco/editor.js";
    const api = await import(url) as typeof import("../../lib/step-engine/next-action-browser");
    const monaco = await import(editorUrl) as typeof import("monaco-editor");
    const model = monaco.editor.getModels()[0];
    const results = [];
    for (const source of samples) {
      model.setValue(source);
      const proposal = await api.proposeNextAction(model.getValue(), problem);
      results.push({ proposal, after: model.getValue() });
    }
    return results;
  }, { problem, samples });
  expect(rows.map(({ proposal }) => proposal.kind === "semantic" ? proposal.stepId : proposal.kind)).toEqual(["add_step_first", "add_step_second", "add_step_sum", "add_step_sum", "add_step_output", "none", "syntax-recovery", "syntax-recovery", "syntax-recovery", "hint"]);
  rows.forEach((row, i) => { expect(row.after).toBe(samples[i]); expect(row.proposal).not.toHaveProperty("edits"); });
});

test("actual worker NameError informs recovery only for matching source", async ({ page }) => {
  const result = await page.evaluate(async (problem) => {
    const source = "print(missing)";
    const runtime = await new Promise<import("../../lib/contracts/runtime").ExecutionResult>((resolve, reject) => {
      const worker = new Worker("/workers/python.worker.js", { type: "module" });
      const timer = setTimeout(() => { worker.terminate(); reject(new Error("Worker timeout")); }, 20000);
      worker.onmessage = ({ data }) => {
        if (data.type === "ready") worker.postMessage({ v: 1, type: "execute", requestId: "selector-proof", runId: "selector-run", source, mode: "run", limits: { timeoutMs: 5000, outputBytes: 65536, sourceBytes: 51200, traceEvents: 10000, valueDepth: 2 } });
        else { clearTimeout(timer); worker.terminate(); if (data.type === "result") resolve(data.result); else reject(new Error("Runtime initialization failed")); }
      };
      worker.postMessage({ v: 1, type: "initialise", requestId: "selector-proof" });
    });
    const url = "/vendor/analysis/next-action.js";
    const api = await import(url) as typeof import("../../lib/step-engine/next-action-browser");
    const latest = { problemId: problem.id, contentVersion: problem.version, result: runtime };
    const proposal = await api.proposeNextAction(source, problem, latest);
    return { error: runtime.error?.type, proposal, stale: api.isProposalCurrent(proposal, "a=5", problem, latest), afterEdit: await api.proposeNextAction("a=5", problem, latest) };
  }, problem);
  expect(result.error).toBe("NameError"); expect(result.proposal.kind).toBe("runtime-recovery");
  expect(result.stale).toBe(false); expect(result.afterEdit).toMatchObject({ kind: "semantic", stepId: "add_step_second" });
});

test("edits while selecting invalidate the read-only proposal", async ({ page }) => {
  const result = await page.evaluate(async (problem) => {
    const url = "/vendor/analysis/next-action.js", editorUrl = "/vendor/monaco/editor.js";
    const api = await import(url) as typeof import("../../lib/step-engine/next-action-browser");
    const monaco = await import(editorUrl) as typeof import("monaco-editor");
    const model = monaco.editor.getModels()[0]; model.setValue("a=5");
    const pending = api.proposeNextAction(model.getValue(), problem);
    model.setValue("a=5\nb=10"); const proposal = await pending;
    return { current: api.isProposalCurrent(proposal, model.getValue(), problem), source: model.getValue() };
  }, problem);
  expect(result).toEqual({ current: false, source: "a=5\nb=10" });
  await expect(page.getByRole("button", { name: "Next Step", exact: true })).toHaveCount(0);
});
