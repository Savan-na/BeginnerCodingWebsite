import { expect, test, type Page } from "@playwright/test";

// Visual code zones (§8.7, AC-10, decision 0012): labels beside recognised lines, drawn by the editor, never in the source.
async function editor(page: Page, action: "get" | "set", code = "") {
  return page.evaluate(async ({ action, code }) => {
    const url = "/vendor/monaco/editor.js"; const monaco = await import(url) as typeof import("monaco-editor"), model = monaco.editor.getEditors()[0].getModel()!;
    if (action === "set") model.setValue(code); // Test fixture only.
    return model.getValue();
  }, { action, code });
}
const zones = (page: Page) => page.getByTestId("monaco-editor").locator(".code-zone");

test("recognised lines get role labels that never enter the source and clear on edit", async ({ page }) => {
  await page.goto("/problem/add-two-numbers"); await expect(page.getByText("Python editor ready")).toBeVisible();
  const code = "first = 5\nsecond = 10\n\n# add them\ntotal = first + second\nprint(total)\n";
  await editor(page, "set", code);
  await expect(zones(page)).toHaveCount(4);
  await expect(zones(page)).toHaveText(["◂ Input", "◂ Input", "◂ Process + Store", "◂ Output · Print the result"]);
  expect(await editor(page, "get")).toBe(code);

  // Any edit removes the labels at once; they return only when recognition matches the new source.
  await page.getByTestId("monaco-editor").click(); await page.keyboard.press("Control+End"); await page.keyboard.type("x");
  await expect(zones(page)).toHaveCount(0);
  await page.keyboard.press("Backspace");
  await expect(zones(page)).toHaveCount(4);
  expect(await editor(page, "get")).toBe(code);
});

test("broken syntax shows no zones rather than guessing", async ({ page }) => {
  await page.goto("/problem/add-two-numbers"); await expect(page.getByText("Python editor ready")).toBeVisible();
  await editor(page, "set", "first = 5\nsecond = (10\n");
  await page.waitForTimeout(600);
  await expect(zones(page)).toHaveCount(0);
});
