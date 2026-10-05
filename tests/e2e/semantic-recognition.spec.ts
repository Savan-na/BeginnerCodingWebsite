import { expect, test, type Page } from "@playwright/test";
import { addTwoNumbers } from "../../content/variables/add-two-numbers";

async function analyse(page: Page, source: string) {
  return page.evaluate(async ({ source, problem }) => {
    const editorUrl = "/vendor/monaco/editor.js";
    const monaco = await import(editorUrl) as typeof import("monaco-editor");
    const model = monaco.editor.getModels()[0]; model.setValue(source);
    const url = "/vendor/analysis/semantic.js";
    const api = await import(url) as typeof import("../../lib/step-engine/browser");
    const before = model.getValue();
    const result = await api.analyseProblem(before, problem);
    return { result, before, after: model.getValue(), current: api.isRecognitionCurrent(result, model.getValue(), problem) };
  }, { source, problem: addTwoNumbers });
}
test.beforeEach(async ({ page }) => {
  await page.goto("/problem/add-two-numbers");
  await expect(page.getByText("Monaco ready · Python")).toBeVisible();
});

test("production browser recognises alternative source with actual Wasm and exact Unicode ranges", async ({ page }) => {
  const source = "# 🌏\nsecond=10\nfirst=5\nanswer=first+second\nprint(answer)";
  const { result, before, after, current } = await analyse(page, source);
  expect(before).toBe(source); expect(after).toBe(source); expect(current).toBe(true);
  expect(result.recognisedStepIds).toEqual(addTwoNumbers.steps.map((step) => step.id));
  const range = result.actions.storage.evidence[0].range;
  expect(source.slice(range.start, range.end)).toBe("answer=first+second");
  await expect(page.getByRole("button", { name: "Next Step", exact: true })).toHaveCount(0);
});

test("direct print has calculation/output evidence but no stored-result completion", async ({ page }) => {
  const { result, before, after } = await analyse(page, "a=5\nb=10\nprint(a+b)");
  expect(result.actions.calculation.status).toBe("completed");
  expect(result.actions.output.status).toBe("completed");
  expect(result.actions.storage.status).toBe("incomplete");
  expect(result.recognisedStepIds).not.toContain("add_step_sum");
  expect(after).toBe(before);
  await page.getByRole("button", { name: "Run", exact: true }).click();
  await expect(page.getByTestId("runtime-state")).toHaveText("finished");
  await expect(page.getByTestId("stdout")).toHaveText("15\n");
});

test("partial syntax and valid unfamiliar Python remain safe and unchanged", async ({ page }) => {
  for (const source of ["a=5\nb=", "result=a+", "print("]) {
    const { result, before, after } = await analyse(page, source);
    expect(result.syntaxBlocked).toBe(true);
    expect(result.recognisedStepIds).not.toContain("add_step_sum");
    expect(after).toBe(before);
  }
  const { result, before, after } = await analyse(page, "a,b=5,10\nresult=sum([a,b])\nprint(result)");
  expect(result.steps.every((step) => step.status === "uncertain")).toBe(true);
  expect(after).toBe(before);
  await page.getByRole("button", { name: "Run", exact: true }).click();
  await expect(page.getByTestId("runtime-state")).toHaveText("finished");
  await expect(page.getByTestId("stdout")).toHaveText("15\n");
});

test("source edits invalidate an earlier semantic result", async ({ page }) => {
  const evidence = await page.evaluate(async (problem) => {
    const editorUrl = "/vendor/monaco/editor.js";
    const monaco = await import(editorUrl) as typeof import("monaco-editor");
    const model = monaco.editor.getModels()[0]; model.setValue("a=5");
    const url = "/vendor/analysis/semantic.js";
    const api = await import(url) as typeof import("../../lib/step-engine/browser");
    const pending = api.analyseProblem(model.getValue(), problem);
    model.setValue("a=5\nb=10");
    const result = await pending;
    return { source: model.getValue(), current: api.isRecognitionCurrent(result, model.getValue(), problem), analysed: result.source };
  }, addTwoNumbers);
  expect(evidence).toEqual({ source: "a=5\nb=10", current: false, analysed: "a=5" });
});

test("analysis bounds return uncertainty without affecting editing or Run", async ({ page }) => {
  const source = "#" + "x".repeat(51 * 1024);
  const { result, after } = await analyse(page, source);
  expect(result.steps.every((step) => step.status === "uncertain")).toBe(true);
  expect(after).toBe(source);
  await analyse(page, 'print("still available")');
  await page.getByRole("button", { name: "Run", exact: true }).click();
  await expect(page.getByTestId("runtime-state")).toHaveText("finished");
  await expect(page.getByTestId("stdout")).toHaveText("still available\n");
});
