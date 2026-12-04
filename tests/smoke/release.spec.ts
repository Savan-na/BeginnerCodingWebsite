import { expect, test, type Page } from "@playwright/test";

const source = "a=5\nb=10\nresult=a+b\nprint(result)\n";

async function setSource(page: Page, code: string) {
  await page.evaluate(async (value) => {
    const url = "/vendor/monaco/editor.js";
    const monaco = await import(url) as typeof import("monaco-editor");
    monaco.editor.getEditors()[0].getModel()!.setValue(value);
  }, code);
}

test("real Python Run, Stop and replay work in the release browsers", async ({ page }) => {
  const opening = Date.now();
  await page.goto("/problem/add-two-numbers");
  await expect(page.getByTestId("editor-status")).toHaveAttribute("data-state", "ready");
  const editorReadyMs = Date.now() - opening;
  await page.getByRole("button", { name: "Next Step", exact: true }).click();
  await expect(page.getByTestId("next-step-status")).toHaveText("Next step added");
  await setSource(page, source);
  const runStarted = Date.now();
  await page.getByRole("button", { name: "Run", exact: true }).click();
  await expect(page.getByTestId("runtime-state")).toHaveText("finished", { timeout: 70_000 });
  const firstRunMs = Date.now() - runStarted;
  console.log(JSON.stringify({ browser: test.info().project.name, editorReadyMs, firstRunMs }));
  await expect(page.getByTestId("stdout")).toHaveText("15\n");
  await expect(page.getByTestId("functional-result")).toHaveAttribute("data-status", "pass");

  await setSource(page, "while True:\n    pass\n");
  await page.getByRole("button", { name: "Run", exact: true }).click();
  await expect(page.getByRole("button", { name: "Stop", exact: true })).toBeEnabled();
  await page.getByRole("button", { name: "Stop", exact: true }).click();
  await setSource(page, source);
  await page.getByRole("button", { name: "Step Through", exact: true }).click();
  await expect(page.getByTestId("debug-replay")).toHaveAttribute("data-state", "ready", { timeout: 70_000 });
  await expect(page.getByTestId("trace-line")).toBeVisible();
});
