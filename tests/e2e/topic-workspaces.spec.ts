import { expect, test, type Page } from "@playwright/test";
import { whileWorkspaces } from "../../content/families/while-workspaces";
import { templateWorkspaces } from "../../content/families/template-workspaces";
import { topicPrograms } from "../fixtures/topic-programs";
import { learningEvidence, stepEvents } from "./learning-evidence";

// Combined problems for the broader topics (decision 0008 stage 5): the same workspace contract as the for-loop problems.
const next = (p: Page) => p.getByRole("button", { name: "Next Step", exact: true });
async function ready(p: Page) { await expect(p.getByTestId("editor-status")).toHaveAttribute("data-state", "ready", { timeout: 30_000 }); await expect(next(p)).toBeEnabled(); }
async function source(p: Page) { return p.evaluate(async () => { const url = "/vendor/monaco/editor.js", m = await import(url) as typeof import("monaco-editor"); return m.editor.getEditors()[0].getModel()!.getValue(); }); }
async function fixture(p: Page, code: string) { await p.evaluate(async (code) => { const url = "/vendor/monaco/editor.js", m = await import(url) as typeof import("monaco-editor"), e = m.editor.getEditors()[0]; e.getModel()!.setValue(code); e.setSelection(new m.Selection(1, 1, 1, 1)); }, code); expect(await source(p)).toBe(code); }
async function run(p: Page, status = "finished") { await p.getByRole("button", { name: "Run", exact: true }).press("Enter"); await expect(p.getByTestId("runtime-state")).toHaveText(status, { timeout: 70_000 }); }
async function verdict(p: Page, f: string, c: string) { await expect.poll(async () => (await learningEvidence(p)).assessment?.functional.status).toBe(f); await expect.poll(async () => (await learningEvidence(p)).assessment?.concept.status).toBe(c); }

const programs: Record<string, { canonical: string; direct: string }> = {
  ...topicPrograms,
  weekly_savings_goal: { canonical: "saved = 0\nweeks = 0\nwhile saved < 50:\n    saved += 15\n    weeks += 1\nprint(weeks)\n", direct: "print(4)\n" },
};

for (const w of [...whileWorkspaces, ...templateWorkspaces]) test.describe(w.problem.id, () => {
  const path = `/problem/${w.problem.id.replaceAll("_", "-")}`, { canonical, direct } = programs[w.problem.id];
  test.beforeEach(async ({ page }) => { await page.goto(path); await ready(page); });

  test("mappings connect both ways, Hints never touch code, and a real Run passes both checks", async ({ page }) => {
    await expect(page.locator(".workspace-bar h1")).toHaveText(w.problem.title);
    await fixture(page, canonical);
    for (const m of w.problem.mappings) {
      await page.getByTestId(m.id).press("Enter"); await expect(page.getByTestId(m.logicNodeIds[0])).toHaveAttribute("aria-pressed", "true");
      await page.getByTestId(m.pseudocodeIds[0]).press("Enter"); await expect(page.getByTestId(m.id)).toHaveAttribute("aria-pressed", "true");
    }
    await page.getByRole("button", { name: "Hint", exact: true }).press("Enter");
    for (const label of ["Python tools", "Variables needed", "Programming logic", "Pseudocode", "Code structure"]) { await page.getByRole("button", { name: label, exact: true }).press("Enter"); expect(await source(page)).toBe(canonical); }
    await run(page); await verdict(page, "pass", "pass");
    await expect(page.getByTestId("stdout")).toHaveText(w.problem.functionalTests[0].expectedStdout);
  });

  test("printing the expected output directly passes the output but not the concept", async ({ page }) => {
    await fixture(page, direct); await run(page); await verdict(page, "pass", "fail");
  });

  test("Next Step builds the program one action per press, then stops", async ({ page }) => {
    for (let i = 0; i < w.problem.steps.length; i++) {
      await next(page).press("Enter"); await expect(next(page)).toBeEnabled();
      await expect.poll(async () => (await stepEvents(page, "next_step_applied")).length).toBe(i + 1);
      await expect(page.getByTestId("step-explanation")).toHaveAttribute("data-step-id", w.problem.steps[i].id);
    }
    expect(await source(page)).toBe(canonical.replaceAll("\n\n", "\n"));
    await next(page).press("Enter"); await expect(page.getByTestId("next-step-status")).toContainText("No further structural step");
    await run(page); await verdict(page, "pass", "pass");
    expect((await learningEvidence(page)).classification?.status).not.toBe("independent");
  });
});

test("the Combined picker lists the new topics and opens them", async ({ page }) => {
  await page.goto("/problem/add-two-numbers?from=path"); await ready(page);
  await page.getByTestId("practice-path-bar").getByRole("button", { name: "Choose problem ▾" }).click();
  for (const title of ["Weeks to reach a savings goal", ...templateWorkspaces.map((w) => w.problem.title)]) await expect(page.getByRole("link", { name: new RegExp(title) })).toBeVisible();
  await page.getByRole("link", { name: /A bank account class/ }).click();
  await expect(page).toHaveURL(/\/problem\/bank-account\?from=path$/);
});
