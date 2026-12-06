import {test,expect} from "@playwright/test";
import {warmUpItems} from "../../content/interactions/warm-up";
import {validateM12Bundle} from "../../content/m12-bundle";
import {planSession} from "../../lib/session/planner";
import {startSession,submitTask,finishTask,navigateTask} from "../../lib/session/state";
test("guest entry remains keyboard accessible with honest unconfigured cloud fallback",async({page})=>{
  await page.goto("/");await expect(page.getByTestId("cloud-save-status")).toContainText("Cloud saving is unavailable");
  await expect(page.getByRole("button",{name:"Save across devices",exact:true})).toHaveCount(0);
  await expect(page.getByRole("button",{name:"Delete linked account",exact:true})).toHaveCount(0);
  await page.getByRole("link",{name:"Start Quick Practice",exact:true}).press("Enter");await expect(page.getByTestId("learning-session")).toBeVisible();
  await page.getByRole("button",{name:"Continue without a timer"}).click();
  await page.getByRole("button",{name:"score = 8",exact:true}).click();
  await expect(page.getByTestId("session-progress")).toContainText("Question 2 of 12");
  await expect(page.getByTestId("session-save")).toHaveText("Saved on this device.");
});
test("reload retains the same local session and actual answer without cloud configuration",async({page})=>{
  await page.goto("/session?start=1");await expect(page.getByTestId("session-save")).toHaveText("Saved on this device.");const id=await page.getByTestId("learning-session").getAttribute("data-session-id");
  await page.getByRole("button",{name:"Continue without a timer"}).click();await page.getByRole("button",{name:"score = 8",exact:true}).click();
  await expect(page.getByTestId("session-progress")).toContainText("Question 2 of 12");await expect(page.getByTestId("session-save")).toHaveText("Saved on this device.");
  await page.reload();await expect(page.getByTestId("learning-session")).toHaveAttribute("data-session-id",id!);await expect(page.getByTestId("twelve-scene")).toHaveAttribute("data-method","code-order");await expect(page.getByTestId("cloud-save-status")).toContainText(/this device|local learning is kept/);
});
test("loaded learner interaction remains usable with offline cloud/network and readable privacy copy",async({page,context})=>{
  await page.goto("/session?start=1");await expect(page.getByTestId("learning-session")).toBeVisible();await page.getByRole("button",{name:"Continue without a timer"}).click();await context.setOffline(true);
  await page.getByRole("button",{name:"score = 8",exact:true}).click();await expect(page.getByTestId("session-progress")).toContainText("Question 2 of 12");await expect(page.getByTestId("session-save")).toHaveText("Saved on this device.");
  await expect(page.getByTestId("cloud-save-status")).toContainText("Learning continues on this device");await expect(page.getByTestId("cloud-save-status")).toHaveAttribute("role","status");await context.setOffline(false);
});
test("fixed-seed final Lab remains reviewable until explicit Finish session",async({page})=>{
  const b=validateM12Bundle(),eligibility={topicIds:b.references.topicIds,orientedSkillIds:b.registry.skills.map(s=>s.id),transferSourceIds:b.registry.transfers.map(t=>t.sourceProblemId),excludedIds:[]};
  let plan:ReturnType<typeof planSession>|null=null;
  for(let i=0;i<200;i++){const candidate=planSession(`final-lab:${i}`,13,eligibility);if(candidate.kind==="plan"&&candidate.plan.tasks.at(-1)?.kind==="code-arrange"){plan=candidate;break;}}
  if(plan?.kind!=="plan")throw Error("No authored final-Lab fixture");
  const at=new Date().toISOString();let s=startSession(plan.plan,crypto.randomUUID(),at);
  // Explicit saved-history fixture; this test proves final-task UI, not prior learning success.
  while(s.index<12){const task=s.plan.tasks[s.index];if(task.kind==="micro"){const m=b.micros.find(m=>m.id===task.contentId)!;s=submitTask(s,{correct:false,response:m.answer.kind==="fields"?m.answer.expected:m.answer.cardIds},at);}if(task.kind==="warmup")s=submitTask(s,{correct:true,response:Object.fromEntries(task.itemIds!.map(id=>[id,warmUpItems.find(w=>w.id===id)!.answer]))},at);s=finishTask(s,at,task.kind==="code-arrange"?{orderPass:false,indentationPass:false,syntaxRecall:"not-assessed-syntax-supplied",elapsedMs:0}:undefined);s=navigateTask(s,s.index+1,at);}
  await page.goto("/");await page.evaluate(s=>new Promise<void>((resolve,reject)=>{const q=indexedDB.open("beginner-coding-local-v1",1);q.onupgradeneeded=()=>q.result.createObjectStore("attempts");q.onsuccess=()=>{const db=q.result,t=db.transaction("attempts","readwrite"),store=t.objectStore("attempts");store.put(s,`session:${s.id}`);store.put({id:s.id},"session:active");t.oncomplete=()=>{db.close();resolve();};t.onerror=()=>reject(t.error);};}),s);
  await page.goto(`/session?id=${s.id}`);await expect(page.getByTestId("lab-activity")).toBeVisible();await page.getByRole("button",{name:"Finish task",exact:true}).press("Enter");await expect(page.getByTestId("lab-activity")).toHaveAttribute("data-finished","true");
  await page.getByRole("button",{name:"Finish session",exact:true}).press("Enter");await expect(page.getByRole("heading",{name:"Practice finished",exact:true})).toBeVisible();
});
