import { expect, test, type Page } from "@playwright/test";
import { collectionWorkspaces } from "../../content/families/workspaces";
import { m12Programs } from "../fixtures/m12-programs";
import { learningEvidence, stepEvents } from "./learning-evidence";
import type { ExecutionResult } from "../../lib/contracts/runtime";
type Audit = { result: ExecutionResult | null; terminated: boolean };
type AuditWindow = typeof window & { m12Audit: Audit[] };
const next = (p: Page) => p.getByRole("button",{name:"Next Step",exact:true});
async function ready(p: Page) { await expect(p.getByTestId("editor-status")).toHaveAttribute("data-state","ready"); await expect(next(p)).toBeEnabled(); }
async function source(p: Page) { return p.evaluate(async () => { const url="/vendor/monaco/editor.js", m=await import(url) as typeof import("monaco-editor"); return m.editor.getEditors()[0].getModel()!.getValue(); }); }
async function fixture(p: Page,code: string) { await p.evaluate(async (code) => { const url="/vendor/monaco/editor.js", m=await import(url) as typeof import("monaco-editor"),e=m.editor.getEditors()[0]; e.getModel()!.setValue(code); e.setSelection(new m.Selection(1,1,1,1)); },code); expect(await source(p)).toBe(code); }
async function run(p: Page,status="finished") { await p.getByRole("button",{name:"Run",exact:true}).press("Enter"); await expect(p.getByTestId("runtime-state")).toHaveText(status,{timeout:70_000}); }
async function verdict(p: Page,f: string,c: string) { await expect.poll(async () => (await learningEvidence(p)).assessment?.functional.status).toBe(f); await expect.poll(async () => (await learningEvidence(p)).assessment?.concept.status).toBe(c); }
async function recorded(p: Page) { return p.evaluate(() => (window as AuditWindow).m12Audit.at(-1)!); }
async function moveTo(p: Page,index: number) { const now=Number(await p.getByTestId("debug-replay").getAttribute("data-index")); for(let i=now;i<index;i++) await p.getByRole("button",{name:"Next",exact:true}).press("Enter"); for(let i=now;i>index;i--) await p.getByRole("button",{name:"Previous",exact:true}).press("Enter"); await expect(p.getByTestId("debug-replay")).toHaveAttribute("data-index",String(index)); }
test.beforeEach(async ({context}) => {
  await context.addInitScript(() => {
    const NativeWorker=window.Worker; (window as AuditWindow).m12Audit=[];
    window.Worker=class extends NativeWorker {
      private record:Audit|null=null;
      constructor(url:string|URL,options?:WorkerOptions) {
        super(url,options);
        if(String(url).includes("python.worker.js")) { this.record={result:null,terminated:false}; (window as AuditWindow).m12Audit.push(this.record); this.addEventListener("message",(event) => {if(event.data.type==="result" && this.record)this.record.result=event.data.result;}); }
      }
      terminate() {if(this.record)this.record.terminated=true;super.terminate();}
    };
  });
});
for(const w of collectionWorkspaces) test.describe(w.problem.id,() => {
  const canonical=m12Programs[w.problem.id], path=`/problem/${w.problem.id.replaceAll("_","-")}`;
  test.beforeEach(async ({page}) => {await page.goto(path);await ready(page);});
  test("connected keyboard mappings, five immutable Hints, real independent execution",async ({page}) => {
    await fixture(page,canonical);
    for(const m of w.problem.mappings) {
      await page.getByTestId(m.id).press("Enter"); await expect(page.getByTestId(m.logicNodeIds[0])).toHaveAttribute("aria-pressed","true");
      await page.getByTestId(m.pseudocodeIds[0]).press("Enter"); await expect(page.getByTestId(m.id)).toHaveAttribute("aria-pressed","true");
    }
    await page.getByRole("button",{name:"Hint",exact:true}).press("Enter");
    for(const label of ["Python tools","Variables needed","Programming logic","Pseudocode","Code structure"]) {await page.getByRole("button",{name:label,exact:true}).press("Enter");expect(await source(page)).toBe(canonical);}
    await run(page); await verdict(page,"pass","pass"); await expect(page.getByTestId("stdout")).toHaveText(w.problem.functionalTests[0].expectedStdout);
    const evidence=await learningEvidence(page); expect(evidence.hints).toHaveLength(5); expect(evidence.classification?.status).toBe("independent"); expect((await recorded(page)).result?.source).toBe(canonical); expect((await recorded(page)).terminated).toBe(true);
    if(w.planning.kind==="average")await expect(page.getByText("SUM and COUNT independently use the same collection.",{exact:true})).toBeVisible();
  });
  test("hardcoded output, wrong data, exceptions and unknown valid Python keep assessments separate",async ({page}) => {
    const hardcoded=w.problem.functionalTests[0].expectedStdout.trimEnd().split("\n").map((value) => `print(${value})`).join("\n")+"\n";
    await fixture(page,hardcoded); await run(page); await verdict(page,"pass","fail");
    const wrong=canonical.replace(String(w.planning.values[0]),String(w.planning.values[0]+1)); await fixture(page,wrong); await run(page); await verdict(page,"fail","pass");
    await fixture(page,canonical+"print(missing)\n"); await run(page,"failed"); await verdict(page,"fail","pass"); await expect(page.getByTestId("python-error")).toContainText("NameError"); await expect(page.getByTestId("teaching-error")).toBeVisible();
    const unknown=`data=[${w.planning.values.join(",")} ]\nfor item in data:\n    if item > 0:\n        print(item)\n`; await fixture(page,unknown); await run(page); await expect.poll(async () => (await learningEvidence(page)).assessment?.concept.status).toBe("uncertain"); expect(await source(page)).toBe(unknown);
  });
  test("real trace, pre-line variable progression and reverse mappings preserve source and assistance",async ({page}) => {
    await fixture(page,canonical); await page.getByRole("button",{name:"Step Through",exact:true}).press("Enter"); await expect(page.getByTestId("debug-replay")).toHaveAttribute("data-state","ready",{timeout:70_000});
    const audit=await recorded(page),r=audit.result!; expect(r.mode).toBe("trace"); expect(r.stdout).toBe(w.problem.functionalTests[0].expectedStdout); expect(audit.terminated).toBe(true); expect(r.source).toBe(canonical);
    const events=r.trace;
    if(w.planning.kind==="iteration" || w.planning.kind==="accumulator" || w.planning.kind==="boundary") {
      const bodyLine=w.planning.kind==="accumulator" ? 4 : 3, body=events.filter((e) => e.event==="line" && e.line===bodyLine);
      expect(body).toHaveLength(3);
      const name=w.planning.names.item; expect(body.map((e) => e.locals[name].display)).toEqual((w.planning.kind==="boundary" ? [0,1,2] : w.planning.values).map(String));
      if(w.planning.kind==="accumulator") expect(body.map((e) => e.locals[w.planning.names.total].display)).toEqual([0,w.planning.values[0],w.planning.values[0]+w.planning.values[1]].map(String));
      const index=events.findIndex((e) => e===body[1]); await moveTo(page,index); await expect(page.getByTestId(`trace-variable-${name}`)).toContainText(body[1].locals[name].display);
      if(w.planning.kind==="accumulator") {await expect(page.getByTestId(`trace-variable-${w.planning.names.total}`)).toContainText(body[1].locals[w.planning.names.total].display);await expect(page.getByTestId("trace-position")).toContainText("Before this line executes");}
    } else {
      const index=events.findIndex((e) => e.event==="line" && e.line===5); expect(index).toBeGreaterThan(0); await moveTo(page,index); await expect(page.getByTestId(`trace-variable-${w.planning.names.average}`)).toContainText(w.problem.functionalTests[0].expectedStdout.trim());
    }
    await expect(page.getByTestId("trace-mapping")).not.toContainText("No confident"); await page.getByTestId("trace-mapping").getByRole("button").first().press("Enter"); expect(await source(page)).toBe(canonical); expect((await learningEvidence(page)).classification?.revealingRequestCount).toBe(0); await verdict(page,"unavailable","pass");
  });
  test("exact per-problem local restoration requires fresh Run and never restores trace authority",async ({page}) => {
    await fixture(page,canonical);await run(page);await verdict(page,"pass","pass");await page.getByRole("button",{name:"Step Through",exact:true}).press("Enter");await expect(page.getByTestId("debug-replay")).toHaveAttribute("data-state","ready",{timeout:70_000});
    await expect(page.getByTestId("local-save")).toHaveAttribute("data-state","saved"); await page.reload();await ready(page); expect(await source(page)).toBe(canonical);await verdict(page,"not-run","pass");await expect(page.getByTestId("debug-replay")).toHaveAttribute("data-state","idle");await run(page);await verdict(page,"pass","pass");
  });
  if(w.planning.kind!=="boundary") {
    test("each Next Step advances one action with exact CRLF/comment Undo and retained exposure",async ({page}) => {
      await fixture(page,"# 🌏 keep  \r\n\r\n");
      for(const step of w.problem.steps) {
        const before=await source(page);await next(page).press("Enter");await expect(next(page)).toBeEnabled();await expect(page.getByTestId("step-explanation")).toHaveAttribute("data-step-id",step.id);const after=await source(page);expect(after).toContain("# 🌏 keep  \r\n\r\n");expect(after.replaceAll("\r\n","")).not.toContain("\n");
        if(step.id===w.planning.roles.loop) {expect(after).toContain("    pass\r\n");await expect.poll(async () => (await learningEvidence(page)).assessment?.concept.status).toBe("fail");}
        await page.getByRole("button",{name:"Undo Next Step",exact:true}).press("Enter");await expect.poll(() => source(page)).toBe(before);await next(page).press("Enter");await expect.poll(() => source(page)).toBe(after);
      }
      await run(page);await verdict(page,"pass","pass");expect((await learningEvidence(page)).classification?.status).toBe("supported");await expect(page.getByTestId("local-save")).toHaveAttribute("data-state","saved");const count=(await stepEvents(page)).length;await page.reload();await ready(page);expect((await stepEvents(page)).length).toBe(count);await verdict(page,"not-run","pass");
    });
    test("infinite-loop Stop keeps real Monaco responsive and allows a clean current Run",async ({page}) => {
      await fixture(page,"while True:\n    pass\n");await page.getByRole("button",{name:"Run",exact:true}).press("Enter");await expect(page.getByTestId("runtime-state")).toHaveText("running",{timeout:70_000});await page.getByRole("textbox",{name:"Python source"}).focus();await page.keyboard.press("ControlOrMeta+A");await page.keyboard.insertText("# editor remains responsive");expect(await source(page)).toBe("# editor remains responsive");
      await page.getByRole("button",{name:"Stop",exact:true}).press("Enter");await expect(page.getByTestId("runtime-state")).toHaveText("stopped");expect((await recorded(page)).terminated).toBe(true);await fixture(page,canonical);await run(page);await verdict(page,"pass","pass");expect((await recorded(page)).result?.source).toBe(canonical);
    });
  }
  if(w.planning.kind==="iteration" || w.planning.kind==="accumulator") test("incomplete loop header requires consent; ambiguous header preserves exact source",async ({page}) => {
    const code=`data = [${w.planning.values.join(", ")}]\n${w.planning.kind==="accumulator" ? "acc = 0\n" : ""}for στοιχείο in data`;
    await fixture(page,code);await next(page).press("Enter");await expect(page.getByTestId("repair-code")).toContainText("pass");expect(await source(page)).toBe(code);await page.getByRole("button",{name:"Accept repair",exact:true}).press("Enter");await expect.poll(() => source(page)).toBe(code+":\n    pass\n");await page.getByRole("button",{name:"Undo Next Step",exact:true}).press("Enter");expect(await source(page)).toBe(code);
    await fixture(page,"data=[1,2,3]\nfor item in");await next(page).press("Enter");await expect(next(page)).toBeEnabled();expect(await source(page)).toBe("data=[1,2,3]\nfor item in");await expect(page.getByRole("button",{name:"Accept repair",exact:true})).toHaveCount(0);
  });
  if(w.planning.kind==="average") test("direct quotient misses storage, one insertion preserves print and learner names",async ({page}) => {
    const direct=`# keep\nδεδομένα=[${w.planning.values.join(",")}]\nσύνολο=sum(δεδομένα)\nπλήθος=len(δεδομένα)\nprint(σύνολο/πλήθος)\n`;
    await fixture(page,direct);await run(page);await verdict(page,"pass","fail");await next(page).press("Enter");await expect(next(page)).toBeEnabled();const after=await source(page);expect(after).toContain(`${w.planning.names.average} = σύνολο / πλήθος`);expect(after).toContain("print(σύνολο/πλήθος)\n");await verdict(page,"stale","fail");await page.getByRole("button",{name:"Undo Next Step",exact:true}).press("Enter");expect(await source(page)).toBe(direct);await verdict(page,"stale","fail");
  });
});
test.describe("evidence-backed boundary repair",() => {
  const w=collectionWorkspaces.find((w) => w.planning.kind==="boundary")!;
  test.beforeEach(async ({page}) => {await page.goto("/problem/collection-boundary-repair");await ready(page);});
  test("actual failing range has separate technical/pedagogical feedback and one accepted repair with exact Undo",async ({page}) => {
    const before=w.problem.execution.starterSource;expect(await source(page)).toBe(before);await run(page,"failed");await verdict(page,"fail","fail");await expect(page.getByTestId("python-error")).toContainText("IndexError: list index out of range");await expect(page.getByTestId("teaching-error")).toBeVisible();await expect(page.getByTestId("boundary-diagnosis")).toHaveAttribute("data-rule-id","off_by_one_boundary");await expect(page.getByTestId("boundary-diagnosis")).toContainText("index 3");
    await next(page).press("Enter");await expect(page.getByTestId("repair-code")).toContainText("range(len(pages))");expect(await source(page)).toBe(before);await page.getByRole("button",{name:"Accept repair",exact:true}).press("Enter");await expect.poll(() => source(page)).toBe(before.replace("len(pages) + 1","len(pages)"));await verdict(page,"stale","pass");await run(page);await verdict(page,"pass","pass");expect((await learningEvidence(page)).classification?.status).toBe("guided-independent");await page.getByRole("button",{name:"Undo Next Step",exact:true}).press("Enter");expect(await source(page)).toBe(before);await verdict(page,"stale","fail");await expect(page.getByTestId("boundary-diagnosis")).toHaveCount(0);
  });
  test("unrelated actual IndexError and unsupported overrun have no off-by-one diagnosis",async ({page}) => {
    for(const code of ["pages=[40,60,50]\nprint(pages[3])\n",w.problem.execution.starterSource.replace("+ 1","+ 2")]) {await fixture(page,code);await run(page,"failed");await expect(page.getByTestId("python-error")).toContainText("IndexError");await expect(page.getByTestId("boundary-diagnosis")).toHaveCount(0);await next(page).press("Enter");await expect(next(page)).toBeEnabled();expect(await source(page)).toBe(code);await expect(page.getByRole("button",{name:"Accept repair",exact:true})).toHaveCount(0);}
  });
  test("edit/Undo cannot revive diagnosis or a stale repair preview, fresh Run is required",async ({page}) => {
    const before=w.problem.execution.starterSource;await run(page,"failed");await expect(page.getByTestId("boundary-diagnosis")).toBeVisible();await next(page).press("Enter");await expect(page.getByTestId("repair-code")).toBeVisible();await fixture(page,before+"# edit\n");await expect(page.getByRole("button",{name:"Accept repair",exact:true})).toBeDisabled();expect(await source(page)).toBe(before+"# edit\n");await fixture(page,before);await verdict(page,"stale","fail");await expect(page.getByTestId("boundary-diagnosis")).toHaveCount(0);await next(page).press("Enter");await expect(next(page)).toBeEnabled();expect(await source(page)).toBe(before);await expect(page.getByRole("button",{name:"Accept repair",exact:true})).toHaveCount(0);await run(page,"failed");await expect(page.getByTestId("boundary-diagnosis")).toBeVisible();
  });
});
test("transfer pairs share pattern, differ in meaning, and isolate local assistance/source",async ({page}) => {
  for(const [from,to] of [["student_marks_total","cafe_sales_total"],["average_marks_builtin","average_temperatures_builtin"]]) {
    const a=collectionWorkspaces.find((w) => w.problem.id===from)!,b=collectionWorkspaces.find((w) => w.problem.id===to)!;expect(a.problem.contextId).not.toBe(b.problem.contextId);expect(a.problem.patternId).toBe(b.problem.patternId);expect(a.problem.prompt).not.toBe(b.problem.prompt);
    await page.goto(`/problem/${from.replaceAll("_","-")}`);await ready(page);await next(page).press("Enter");await expect(next(page)).toBeEnabled();const saved=await source(page);await expect(page.getByTestId("local-save")).toHaveAttribute("data-state","saved");
    await page.goto(`/problem/${to.replaceAll("_","-")}`);await ready(page);expect(await source(page)).toBe("");expect(await stepEvents(page)).toHaveLength(0);await expect(page.locator("main")).toHaveAttribute("data-transfer-source",from);await expect(page.locator("main")).toHaveAttribute("data-context-id",b.problem.contextId);
    await page.goto(`/problem/${from.replaceAll("_","-")}`);await ready(page);expect(await source(page)).toBe(saved);expect(await stepEvents(page,"next_step_applied")).toHaveLength(1);
  }
});
