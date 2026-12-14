import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce", storageState: { cookies: [], origins: [] } });

test("layout preview does not select or remount actual execution", async ({ page }) => {
  await page.goto("/problem/student-marks-total");
  const change = page.getByRole("button", { name: "Change layout" });
  await change.click();
  const chooser = page.getByRole("group", { name: "Workspace layout" });
  const two = chooser.getByRole("button", { name: "Two columns" });
  const one = chooser.getByRole("button", { name: "Single column" });
  const side = chooser.getByRole("button", { name: "Results sidebar" });
  await expect(two).toHaveAttribute("aria-pressed", "true");
  await one.hover();
  await expect(one).toHaveAttribute("aria-pressed", "false");
  await expect(one.locator(".layout-mini")).toHaveCSS("transform", "matrix(1.2, 0, 0, 1.2, 0, 0)");
  await expect(two).toHaveAttribute("aria-pressed", "true");
  await one.press("Enter");
  await expect(chooser).toBeHidden();
  await expect(change).toBeFocused();
  const workspace = page.getByTestId("local-attempt");
  const brief = workspace.getByRole("complementary", { name: "Problem and meaning" });
  const editor = workspace.getByRole("region", { name: "Code", exact: true });
  await expect(page.getByText("Python editor ready")).toBeVisible();
  expect((await brief.boundingBox())!.y).toBeLessThan((await editor.boundingBox())!.y);
  const source = "marks = [12, 15, 18]\ntotal = 0\nfor mark in marks:\n    total += mark\nprint(total)\n";
  await page.evaluate(async (value) => {
    const url = "/vendor/monaco/editor.js";
    const { editor } = await import(url) as typeof import("monaco-editor");
    editor.getEditors()[0].getModel()!.setValue(value);
  }, source);
  await page.getByRole("button", { name: "Step Through", exact: true }).click();
  const replay = page.getByTestId("debug-replay");
  await expect(replay).toHaveAttribute("data-state", "ready", { timeout: 70_000 });
  for (let steps = 0; steps < 8; steps++) {
    if ((await replay.getByTestId("trace-variable-total").innerText()).includes("Previous snapshot: 12")) break;
    await replay.getByRole("button", { name: "Next", exact: true }).press("Enter");
  }
  await expect(replay.getByTestId("trace-position")).toContainText("line 3: Before this line executes");
  await expect(replay.getByTestId("trace-variable-total")).toContainText("27");
  await expect(replay.getByTestId("trace-variable-total")).toContainText("Previous snapshot: 12");
  await expect(replay.getByTestId("trace-printed")).toHaveText("Nothing printed yet.");
  const index = await replay.getAttribute("data-index");
  const runId = await replay.getAttribute("data-run-id");
  await change.click();
  await expect(one).toBeFocused();
  await side.click();
  await expect(chooser).toBeHidden();
  expect((await page.getByTestId("context-pane").boundingBox())!.x).toBeGreaterThan((await editor.boundingBox())!.x);
  await expect(replay).toHaveAttribute("data-index", index!);
  await expect(replay).toHaveAttribute("data-run-id", runId!);
  await change.click();
  await two.click();
  await expect(replay).toHaveAttribute("data-index", index!);
  expect(await page.evaluate(async () => {
    const url = "/vendor/monaco/editor.js";
    const { editor } = await import(url) as typeof import("monaco-editor");
    return editor.getEditors()[0].getModel()!.getValue();
  })).toBe(source);
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});

for (const url of ["/practice-path", "/practice-path/advanced"]) {
  test(`layout choices are available on ${url}`, async ({ page }) => {
    await page.goto(url);
    const picker = page.getByRole("group", { name: "Workspace layout" });
    const run = page.getByRole("button", { name: "Run", exact: true });
    await expect(run).toBeHidden();
    await page.setViewportSize({ width: 390, height: 844 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
    await page.setViewportSize({ width: 1440, height: 900 });
    await expect(picker.getByRole("button", { name: "Two columns" })).toHaveAttribute("aria-pressed", "true");
    await picker.getByRole("button", { name: "Single column" }).click();
    await expect(picker).toBeHidden();
    await expect(run).toBeVisible();
    await page.reload();
    await expect(picker).toBeHidden();
    await expect(run).toBeVisible();
    await page.getByRole("button", { name: "Change layout" }).click();
    await expect(picker.getByRole("button", { name: "Single column" })).toHaveAttribute("aria-pressed", "true");
  });
}
