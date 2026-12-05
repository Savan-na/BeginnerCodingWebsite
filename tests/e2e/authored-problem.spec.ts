import { learningEvidence } from "./learning-evidence";
import { expect, test, type Page } from "@playwright/test";
import { addTwoNumbers } from "../../content/variables/add-two-numbers";
import { hintLabels } from "../../features/hints/evidence";
import { additionFixtures } from "../../content/fixtures/add-two-numbers";

async function readSource(page: Page) {
  return page.evaluate(async () => {
    const url = "/vendor/monaco/editor.js";
    const monaco = await import(url) as typeof import("monaco-editor");
    return monaco.editor.getModels()[0].getValue();
  });
}
async function loadSource(page: Page, source: string) {
  await page.evaluate(async (source) => {
    const url = "/vendor/monaco/editor.js";
    const monaco = await import(url) as typeof import("monaco-editor");
    monaco.editor.getModels()[0].setValue(source);
  }, source);
}
test.beforeEach(async ({ page }) => {
  await page.goto("/problem/add-two-numbers");
  await expect(page.getByText("Python editor ready")).toBeVisible();
});

test("visible contract and first structure precede the empty editor", async ({ page }) => {
  // R8: the anatomy states the execution contract (fixed data); the duplicate task details were removed.
  await expect(page.locator("dd").filter({ hasText: addTwoNumbers.anatomy.input[0] })).toBeVisible();
  await expect(page.getByTestId("execution-contract")).toHaveCount(0);
  await expect(page.getByRole("list", { name: "Programming logic" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Problem Anatomy" })).toBeVisible();
  for (const field of ["Input", "Process", "Output", "Constraints"]) await expect(page.locator("dt", { hasText: field })).toBeVisible();
  expect(await readSource(page)).toBe("");
  await expect(page.getByRole("button", { name: "Next Step", exact: true })).toHaveCount(1);
});
test("Focus keeps the authored current goal beside ordinary editable source and restores the full workspace",async({page})=>{
  const source="# learner comment\na = 5\n";
  await loadSource(page,source);
  await page.getByRole("button",{name:"Focus on a step"}).press("Enter");
  await expect(page.getByTestId("local-attempt")).toHaveAttribute("data-focus","true");
  await expect(page.getByRole("region",{name:"Focused reasoning step"})).toContainText(addTwoNumbers.steps[0].goal);
  expect(await readSource(page)).toBe(source);
  await page.getByRole("button",{name:"Show full workspace"}).press("Enter");
  await expect(page.getByTestId("local-attempt")).toHaveAttribute("data-focus","false");
  expect(await readSource(page)).toBe(source);
});

test("keyboard phrases map forward to meaning, logic, pseudocode and intention", async ({ page }) => {
  await page.getByTestId(addTwoNumbers.mappings[0].id).focus();
  for (const mapping of addTwoNumbers.mappings) {
    const phrase = page.getByTestId(mapping.id);
    await expect(phrase).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(phrase).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByTestId("mapping-meaning")).toContainText(mapping.meaning);
    await expect(page.getByTestId("mapping-meaning")).toContainText(mapping.codeIntention);
    for (const id of [...mapping.logicNodeIds, ...mapping.pseudocodeIds]) await expect(page.getByTestId(id)).toHaveAttribute("aria-pressed", "true");
    await page.keyboard.press("Tab");
  }
  expect(await readSource(page)).toBe("");
});

test("reverse mappings preserve all confident phrase links", async ({ page }) => {
  await page.getByTestId("add_logic_sum").focus(); await page.keyboard.press("Space");
  await expect(page.getByTestId("add_map_add")).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("add_map_store")).toHaveAttribute("aria-pressed", "true");
  await page.getByTestId("add_plan_output").focus(); await page.keyboard.press("Enter");
  await expect(page.getByTestId("add_map_output")).toHaveAttribute("aria-pressed", "true");
  // Decision 0006 R8: the separate code-intention list was removed; pseudocode still maps back to the phrase.
  await page.getByTestId("add_plan_first").focus(); await page.keyboard.press("Enter");
  await expect(page.getByTestId("add_map_inputs")).toHaveAttribute("aria-pressed", "true");
});

test("every Hint preserves exact learner source and logs repeated reveals", async ({ page }) => {
  const source = "# keep my spacing and unfinished thought\nx=5; y = 10\nresult = x +  \n";
  await loadSource(page, source);
  const entry = page.getByRole("button", { name: "Hint", exact: true });
  await expect(entry).toHaveCount(1);
  await entry.focus(); await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Python tools", exact: true })).toBeFocused();
  expect(await readSource(page)).toBe(source);
  for (const hint of addTwoNumbers.hints) {
    const category = page.getByRole("button", { name: hintLabels[hint.category], exact: true });
    await category.focus(); await page.keyboard.press("Enter");
    await expect(page.getByTestId("hint-content")).toContainText(hint.text);
    expect(await readSource(page)).toBe(source);
  }
  await page.getByRole("button", { name: "Code structure", exact: true }).press("Enter");
  const events = (await learningEvidence(page)).hints;
  expect(events).toHaveLength(6);
  for (let i = 0; i < 5; i++) {
    expect(events[i].category).toBe(addTwoNumbers.hints[i].category);
    expect(events[i].strength).toBe(i + 1);
    expect(events[i].band).toBe(addTwoNumbers.hints[i].band);
    expect(events[i].codeRevealing).toBe(false);
  }
  await page.getByRole("button", { name: "Code structure", exact: true }).press("Escape");
  await expect(entry).toBeFocused(); await expect(entry).toHaveAttribute("aria-expanded", "false");
  expect(await readSource(page)).toBe(source);
});

test("both authored fixtures produce real output without claiming a concept assessment", async ({ page }) => {
  for (const fixture of additionFixtures) {
    await loadSource(page, fixture.source);
    await page.getByRole("button", { name: "Run", exact: true }).click();
    await expect(page.getByTestId("runtime-state")).toHaveText("finished");
    await expect(page.getByTestId("stdout")).toHaveText(fixture.expectedStdout);
  }
  await page.screenshot({ path: "test-results/authored-problem.png", fullPage: true });
});
