import { expect, test, type Page } from "@playwright/test";
import { multiplicationWorkspaces } from "../../content/variables/multiplication-workspaces";
import { learningEvidence, stepEvents } from "./learning-evidence";
const next = (p: Page) => p.getByRole("button",{name:"Next Step",exact:true});
async function ready(p: Page) { await expect(p.getByTestId("editor-status")).toHaveAttribute("data-state","ready");await expect(next(p)).toBeEnabled(); }
async function source(p: Page) { return p.evaluate(async () => { const url="/vendor/monaco/editor.js",m=await import(url) as typeof import("monaco-editor");return m.editor.getEditors()[0].getModel()!.getValue(); }); }
async function fixture(p: Page,code: string) { await p.evaluate(async (code) => { const url="/vendor/monaco/editor.js",m=await import(url) as typeof import("monaco-editor"),e=m.editor.getEditors()[0];e.getModel()!.setValue(code);e.setSelection(new m.Selection(1,1,1,1)); },code); }
async function run(p: Page,status="finished") { await p.getByRole("button",{name:"Run",exact:true}).press("Enter");await expect(p.getByTestId("runtime-state")).toHaveText(status,{timeout:70_000}); }
async function verdict(p: Page,f: string,c: string) { await expect.poll(async () => (await learningEvidence(p)).assessment?.functional.status).toBe(f);await expect.poll(async () => (await learningEvidence(p)).assessment?.concept.status).toBe(c); }
for(const w of multiplicationWorkspaces) test.describe(w.problem.id,() => {
  const path=`/problem/${w.problem.id.replaceAll("_","-")}`, [a,b]=w.planning.inputs.map((i) => i.value), canonical=`x=${a}\ny=${b}\nanswer=x*y\nprint(answer)\n`;
  test.beforeEach(async ({page}) => { await page.goto(path);await ready(page); });
  test("connected mappings, all five immutable Hints and real independent Run",async ({page}) => {
    await fixture(page,canonical);await page.getByTestId(w.problem.mappings[2].id).press("Enter");await expect(page.getByTestId(w.presentation.flow[3].id)).toHaveAttribute("aria-pressed","true");
    await page.getByTestId(w.presentation.pseudocode[2].pseudocodeId).press("Enter");await expect(page.getByTestId(w.problem.mappings[2].id)).toHaveAttribute("aria-pressed","true");
    await page.getByRole("button",{name:"Hint",exact:true}).press("Enter");
    for(const label of ["Python tools","Variables needed","Programming logic","Pseudocode","Code structure"]) { await page.getByRole("button",{name:label,exact:true}).press("Enter");expect(await source(page)).toBe(canonical); }
    await run(page);await verdict(page,"pass","pass");await expect(page.getByTestId("stdout")).toHaveText(`${a*b}\n`);expect((await learningEvidence(page)).classification?.status).toBe("independent");expect((await learningEvidence(page)).hints).toHaveLength(5);
  });
  test("atomic Next Step, exact Undo and retained assistance through completion/reload",async ({page}) => {
    for(const step of w.problem.steps) {
      const previous=await source(page);await next(page).press("Enter");await expect(next(page)).toBeEnabled();await expect(page.getByTestId("step-explanation")).toHaveAttribute("data-step-id",step.id);
      const after=await source(page);expect(after.split("\n").length-previous.split("\n").length).toBe(1);
      await page.getByRole("button",{name:"Undo Next Step",exact:true}).press("Enter");await expect.poll(() => source(page)).toBe(previous);
      await next(page).press("Enter");await expect.poll(() => source(page)).toBe(after);
    }
    await run(page);await verdict(page,"pass","pass");expect((await learningEvidence(page)).classification?.status).toBe("supported");
    await expect(page.getByTestId("local-save")).toHaveAttribute("data-state","saved");const final=await source(page), history=(await stepEvents(page)).length;
    await page.reload();await ready(page);expect(await source(page)).toBe(final);expect((await stepEvents(page)).length).toBe(history);await verdict(page,"not-run","pass");
  });
  test("direct-print and hardcoded output preserve functional/concept separation",async ({page}) => {
    for(const code of [`x=${a}\ny=${b}\nprint(x*y)\n`,`print(${a*b})\n`]) { await fixture(page,code);await run(page);await verdict(page,"pass","fail");expect(await source(page)).toBe(code); }
    const direct=`# keep\nx=${a}\ny=${b}\nprint(x*y)\n`;await fixture(page,direct);await next(page).press("Enter");await expect(next(page)).toBeEnabled();expect(await source(page)).toContain("print(x*y)\n");expect(await source(page)).toContain(`${w.planning.resultName} = x * y`);
    await page.getByRole("button",{name:"Undo Next Step",exact:true}).press("Enter");expect(await source(page)).toBe(direct);
  });
  test("Unicode alternative, real exception and actual mapped Step Through",async ({page}) => {
    const code=`# 🌏 keep\nα=${a}\nβ=${b}\nanswer=α*β\nprint(answer)\n`;await fixture(page,code);await run(page);await verdict(page,"pass","pass");
    await page.getByRole("button",{name:"Step Through",exact:true}).press("Enter");await expect(page.getByTestId("debug-replay")).toHaveAttribute("data-state","ready",{timeout:70_000});
    for(let i=0;i<3;i++) await page.getByRole("button",{name:"Next",exact:true}).press("Enter");
    await expect(page.getByTestId("trace-variable-answer")).toContainText(String(a*b));await expect(page.getByTestId("trace-mapping")).not.toContainText("No confident");expect(await source(page)).toBe(code);
    await fixture(page,canonical+"print(missing)\n");await run(page,"failed");await verdict(page,"fail","pass");await expect(page.getByTestId("python-error")).toContainText("NameError");await expect(page.getByTestId("teaching-error")).toBeVisible();
  });
  test("constrained repair consent, stale Run after edit/Undo and fresh Run",async ({page}) => {
    const partial=`x=${a}\ny=${b}\nanswer=x*`;await fixture(page,partial);await next(page).press("Enter");await expect(page.getByTestId("repair-code")).toContainText("answer=x* y");expect(await source(page)).toBe(partial);
    await page.getByRole("button",{name:"Cancel",exact:true}).press("Enter");expect(await source(page)).toBe(partial);await next(page).press("Enter");await page.getByRole("button",{name:"Accept repair",exact:true}).press("Enter");await expect.poll(() => source(page)).toBe(partial+" y");
    await fixture(page,canonical);await run(page);await verdict(page,"pass","pass");
    await page.evaluate(async () => { const url="/vendor/monaco/editor.js",m=await import(url) as typeof import("monaco-editor"),e=m.editor.getEditors()[0];e.pushUndoStop();e.executeEdits("manual",[{range:new m.Range(1,1,1,1),text:"# changed\n"}]);e.pushUndoStop();e.focus(); });
    await verdict(page,"stale","pass");await page.getByRole("textbox",{name:"Python source"}).press("ControlOrMeta+Z");expect(await source(page)).toBe(canonical);await verdict(page,"stale","pass");await run(page);await verdict(page,"pass","pass");
  });
  test("infinite-loop Stop preserves responsive editor and clean subsequent real Run",async ({page}) => {
    await fixture(page,"while True:\n    pass\n");await page.getByRole("button",{name:"Run",exact:true}).press("Enter");await expect(page.getByTestId("runtime-state")).toHaveText("running",{timeout:70_000});
    await page.getByRole("textbox",{name:"Python source"}).focus();await page.keyboard.press("ControlOrMeta+A");await page.keyboard.insertText(canonical);expect(await source(page)).toBe(canonical);
    await page.getByRole("button",{name:"Stop",exact:true}).press("Enter");await expect(page.getByTestId("runtime-state")).toHaveText("stopped");await run(page);await verdict(page,"pass","pass");
  });
});
test("local source/assistance and transfer declaration remain problem-scoped",async ({page}) => {
  const transfer=multiplicationWorkspaces[1];expect(transfer.problem.patternId).toBe(multiplicationWorkspaces[0].problem.patternId);expect(transfer.problem.contextId).not.toBe(multiplicationWorkspaces[0].problem.contextId);
  await page.goto("/problem/shopping-subtotal");await ready(page);await fixture(page,"price=4\nquantity=3\n");await next(page).press("Enter");await expect(next(page)).toBeEnabled();await expect(page.getByTestId("local-save")).toHaveAttribute("data-state","saved");const shopping=await source(page);
  await page.goto("/problem/travel-distance");await ready(page);expect(await source(page)).toBe("");expect((await stepEvents(page))).toHaveLength(0);await fixture(page,"speed=12\ntime=2\n");await expect(page.getByTestId("local-save")).toHaveAttribute("data-state","saved");
  await expect(page.locator("main")).toHaveAttribute("data-transfer-source","shopping_subtotal");await expect(page.locator("main")).toHaveAttribute("data-pattern-id","combine_store_display");await expect(page.locator("main")).toHaveAttribute("data-context-id","travel_distance");
  await page.goto("/problem/shopping-subtotal");await ready(page);expect(await source(page)).toBe(shopping);expect((await stepEvents(page,"next_step_applied"))).toHaveLength(1);expect((await learningEvidence(page)).classification?.status).toBe("incomplete");
});
test("shopping annotations draft authored reasoning, preserve source and map back by keyboard",async ({page}) => {
  const problem=multiplicationWorkspaces[0].problem;
  await page.goto("/problem/shopping-subtotal");await ready(page);await fixture(page,"# learner source stays exact\n");
  await page.getByTestId("anatomy-annotation").locator("summary").press("Enter");await page.getByRole("button",{name:"Create draft plan",exact:true}).press("Enter");await expect(page.getByTestId("anatomy-draft")).toHaveAttribute("data-ready","false");
  for(const m of problem.mappings) await page.getByLabel(m.exactPhrase,{exact:true}).selectOption(m.role);
  await page.getByRole("button",{name:"Create draft plan",exact:true}).press("Enter");await expect(page.getByTestId("anatomy-draft")).toHaveAttribute("data-ready","true");await expect(page.getByTestId("anatomy-draft").getByRole("listitem")).toHaveCount(4);
  await page.getByTestId("anatomy-draft").getByRole("button",{name:problem.logicNodes[2].operation,exact:true}).press("Enter");await expect(page.getByTestId(problem.mappings[2].id)).toHaveAttribute("aria-pressed","true");expect(await source(page)).toBe("# learner source stays exact\n");
});
