import { learningEvidence, stepEvents } from "./learning-evidence";
import { expect, test, type Page } from "@playwright/test";
import { hintLabels } from "../../features/hints/evidence";

const canonical = "a=5\nb=10\nresult=a+b\nprint(result)\n";
const direct = "a=5\nb=10\nprint(a+b)\n";
const functional = (page: Page) => page.getByTestId("functional-result");
const concept = (page: Page) => page.getByTestId("concept-result");
async function source(page: Page) {
  return page.evaluate(async () => {
    const url = "/vendor/monaco/editor.js"; const monaco = await import(url) as typeof import("monaco-editor");
    return monaco.editor.getEditors()[0].getModel()!.getValue();
  });
}
async function fixture(page: Page, code: string) {
  await page.evaluate(async (code) => {
    const url = "/vendor/monaco/editor.js"; const monaco = await import(url) as typeof import("monaco-editor");
    const editor = monaco.editor.getEditors()[0]; editor.getModel()!.setValue(code);
    editor.setSelection(new monaco.Selection(1, 1, 1, 1));
  }, code);
}
async function run(page: Page, state = "finished") {
  await page.getByRole("button", { name: "Run", exact: true }).press("Enter");
  await expect(page.getByTestId("runtime-state")).toHaveText(state, { timeout: 70_000 });
}
async function findings(page: Page, f: string, c: string) {
  await expect.poll(async () => (await learningEvidence(page)).assessment?.functional.status).toBe(f);
  await expect.poll(async () => (await learningEvidence(page)).assessment?.concept.status).toBe(c);
  if (f === "pass" || f === "fail") {
    await expect(functional(page)).toHaveAttribute("data-status", f);
    await expect(concept(page)).toHaveAttribute("data-status", c);
  }
}
test.beforeEach(async ({ page }) => {
  await page.goto("/problem/add-two-numbers"); await expect(page.getByText("Python editor ready")).toBeVisible();
  await expect(page.getByRole("button", { name: "Next Step", exact: true })).toBeEnabled();
});

test("real Run and structure independently pass, with separate keyboard-readable live results", async ({ page }) => {
  await fixture(page, canonical); await findings(page, "not-run", "pass"); await run(page); await findings(page, "pass", "pass");
  expect(await source(page)).toBe(canonical); await expect(page.getByTestId("stdout")).toHaveText("15\n");
  const f = page.getByRole("region", { name: "Functional result", exact: true });
  const c = page.getByRole("region", { name: "Concept result", exact: true });
  await f.focus(); await expect(f).toBeFocused(); await page.keyboard.press("Tab");
  await expect(page.getByText("About this functional result", { exact: true })).toBeFocused();
  await page.keyboard.press("Enter"); await expect(f).toContainText("compares output exactly");
  await page.keyboard.press("Tab"); await expect(c).toBeFocused();
  for (const region of [f, c]) await expect(region.getByRole("status")).toHaveAttribute("aria-live", "polite");
  await page.screenshot({ path: "test-results/unit-7-both-pass.png", fullPage: true });
});

test("direct print passes functionally and explains the missing storage objective without editing", async ({ page }) => {
  await fixture(page, direct); await run(page); await findings(page, "pass", "fail");
  await expect(concept(page)).toContainText("printed directly"); expect(await source(page)).toBe(direct);
  await expect.poll(async () => (await stepEvents(page, "next_step_applied")).length).toBe(0);
});

test("hard-coded output cannot establish the concept", async ({ page }) => {
  await fixture(page, "print(15)"); await run(page); await findings(page, "pass", "fail"); expect(await source(page)).toBe("print(15)");
});

test("wrong fixed values retain demonstrated concept evidence; wrong literal fails both", async ({ page }) => {
  await fixture(page, canonical.replace("b=10", "b=11")); await run(page); await findings(page, "fail", "pass");
  await expect(page.getByTestId("stdout")).toHaveText("16\n");
  await fixture(page, "print(12)"); await run(page); await findings(page, "fail", "fail");
});

test("Python exceptions fail functionally while concept evidence is assessed independently", async ({ page }) => {
  await fixture(page, "a=5\nb=10\nresult=a+missing\nprint(result)"); await run(page, "failed"); await findings(page, "fail", "fail");
  await expect(functional(page)).toContainText("Python reported NameError"); await expect(page.getByTestId("python-error")).toContainText("NameError");
  await fixture(page, canonical + "print(missing)"); await run(page, "failed"); await findings(page, "fail", "pass");
  await expect(page.getByRole("button", { name: "Run", exact: true })).toBeEnabled();
});

test("unsupported valid code stays uncertain; incomplete syntax cannot gain a functional pass", async ({ page }) => {
  const unknown = "a,b=5,10\nresult=a+b\nprint(result)";
  await fixture(page, unknown); await findings(page, "not-run", "uncertain"); await run(page); await findings(page, "pass", "uncertain");
  expect(await source(page)).toBe(unknown);
  await fixture(page, "a=5\nb="); await run(page, "failed"); await findings(page, "fail", "fail");
  await expect(page.getByTestId("python-error")).toContainText("SyntaxError");
});

test("extra stdout and changed terminal newline fail the exact authored output contract", async ({ page }) => {
  for (const code of ['print("debug")\nprint(15)', 'print(15, end="")', 'print("15 ")', 'print("15\\n")']) {
    await fixture(page, code); await run(page); await expect(functional(page)).toHaveAttribute("data-status", "fail");
    expect(await source(page)).toBe(code);
  }
});

test("a manual edit and native Undo invalidate old success even when identical text returns", async ({ page }) => {
  await fixture(page, canonical); await run(page); await findings(page, "pass", "pass");
  await page.evaluate(async () => {
    const url = "/vendor/monaco/editor.js"; const monaco = await import(url) as typeof import("monaco-editor");
    monaco.editor.getEditors()[0].focus();
  });
  const textbox = page.getByRole("textbox", { name: "Python source" });
  // One typed character is one native undo action; Monaco can split multi-word typing into several.
  await textbox.press("ControlOrMeta+End"); await textbox.pressSequentially("#");
  await findings(page, "stale", "pass"); await textbox.press("ControlOrMeta+Z");
  await expect.poll(() => source(page)).toBe(canonical); await findings(page, "stale", "pass");
  await run(page); await findings(page, "pass", "pass");
});

test("Next Step and exact Undo refresh concepts but never revive historical functional success", async ({ page }) => {
  const before = "a=5\nb=10\nresult=a+b\nprint(15)\n";
  await fixture(page, before); await run(page); await findings(page, "pass", "fail");
  await page.getByRole("button", { name: "Next Step", exact: true }).press("Enter");
  await expect.poll(() => source(page)).toContain("print(result)"); await findings(page, "stale", "pass");
  await run(page); await findings(page, "fail", "pass"); // Two output lines remain visible; assessment never deletes one.
  await page.getByRole("button", { name: "Undo Next Step" }).press("Enter");
  await expect.poll(() => source(page)).toBe(before); await findings(page, "stale", "fail");
  await run(page); await findings(page, "pass", "fail");
});

test("all Hint categories preserve source and the same evidence verdicts", async ({ page }) => {
  await fixture(page, canonical); await run(page); await findings(page, "pass", "pass");
  const before = [await functional(page).innerText(), await concept(page).innerText()];
  await page.getByRole("button", { name: "Hint", exact: true }).press("Enter");
  for (const category of Object.values(hintLabels)) {
    await page.getByRole("button", { name: category, exact: true }).press("Enter");
    await findings(page, "pass", "pass"); expect(await source(page)).toBe(canonical);
    expect([await functional(page).innerText(), await concept(page).innerText()]).toEqual(before);
  }
});

test("code produced with assistance gets the same verdicts without an independence label", async ({ page }) => {
  for (let i = 0; i < 4; i++) {
    const next = page.getByRole("button", { name: "Next Step", exact: true });
    await next.press("Enter"); await expect(next).toBeEnabled();
  }
  await run(page); await findings(page, "pass", "pass");
  expect(await functional(page).innerText()).not.toMatch(/Independent|Supported|mastery/);
  expect(await concept(page).innerText()).not.toMatch(/Independent|Supported|mastery/);
  await expect.poll(async () => (await stepEvents(page, "next_step_applied")).length).toBe(4);
});

test("delayed old parser work cannot assess the edited source", async ({ page }) => {
  let release!: () => void, intercepted!: () => void;
  const gate = new Promise<void>((r) => { release = r; }), started = new Promise<void>((r) => { intercepted = r; });
  await page.route("**/vendor/parser/tree-sitter-python.wasm", async (route) => { intercepted(); await gate; await route.continue(); });
  await page.reload(); await expect(page.getByText("Python editor ready")).toBeVisible(); await started;
  await fixture(page, canonical); await page.waitForTimeout(250); // Let the old request await the real grammar.
  await fixture(page, direct); release(); await findings(page, "not-run", "fail");
  expect((await learningEvidence(page)).assessment?.concept.reason).toContain("printed directly"); expect(await source(page)).toBe(direct);
});
