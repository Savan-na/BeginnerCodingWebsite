import { test,expect,type Page } from "@playwright/test";
import { twelveScenes,type SceneDefinition } from "../../content/interactions/twelve-scenes";
import { planTwelve } from "../../lib/session/planner";
import { startSession,beginRound,answerAndAdvance } from "../../lib/session/state";
import type { SessionRecord } from "../../lib/contracts/session";

// Decision 0021: the three new question packs run their programs in real Python inside the real round UI.
const at=new Date().toISOString();
function canonical(scene:SceneDefinition):Record<string,string>|string[]{
  if(scene.orderedIds)return [...scene.orderedIds];
  if(scene.steps)return Object.fromEntries(scene.steps.map(step=>[step.id,step.answer]));
  if(scene.pieces&&scene.groups)return Object.fromEntries(scene.pieces.map(piece=>[piece.id,piece.role??scene.groups![piece.depth??0]]));
  return {answer:scene.answer!};
}
function roundAt(seed:string,index:number):SessionRecord{
  const planned=planTwelve(seed);if(planned.kind!=="plan")throw Error(planned.message);
  const scenes=twelveScenes(seed,4);
  let record=beginRound(startSession(planned.plan,crypto.randomUUID(),at),"untimed",at);
  for(let i=0;i<index;i++)record=answerAndAdvance(record,{response:canonical(scenes[i]),correct:true},at);
  if(record.index!==index)throw Error("Could not reach the requested question");
  return record;
}
async function open(page:Page,record:SessionRecord){
  await page.goto("/");
  await page.evaluate(record=>new Promise<void>((resolve,reject)=>{
    const request=indexedDB.open("beginner-coding-local-v1",1);
    request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains("attempts"))request.result.createObjectStore("attempts");};
    request.onerror=()=>reject(request.error);
    request.onsuccess=()=>{const db=request.result,tx=db.transaction("attempts","readwrite");tx.objectStore("attempts").put(record,`session:${record.id}`);tx.oncomplete=()=>{db.close();resolve();};tx.onerror=()=>{db.close();reject(tx.error);};};
  }),record);
  await page.goto(`/session?id=${record.id}`);
}
const pass=(page:Page)=>expect(page.getByText("Pass!",{exact:true})).toBeVisible({timeout:60000});
const question=(page:Page,n:number)=>expect(page.getByTestId("session-progress")).toContainText(`Question ${n} of 12`,{timeout:15000});

for(const pack of [1,2,3]){
  const seed=`basic:r${pack}:e2e-pack`,scenes=twelveScenes(seed,4);
  test(`pack ${pack}: prediction and changed bound agree with real Python`,async({page})=>{
    test.setTimeout(180000);
    await open(page,roundAt(seed,3));
    await question(page,4);
    await page.getByRole("textbox",{name:"Your prediction"}).fill(scenes[3].answer!);
    await page.getByRole("button",{name:"Check my prediction"}).click();
    await expect(page.locator(".scene-console-result output")).toHaveText(scenes[3].answer!,{timeout:60000});
    await pass(page);
    await open(page,roundAt(seed,5));
    await question(page,6);
    const {from,to}=scenes[5].rangeChange!;
    await page.getByRole("button",{name:`Change range(${from}) to range(${to})`}).click({timeout:15000});
    await page.getByRole("button",{name:scenes[5].choices!.find(c=>c.id===scenes[5].answer)!.label,exact:true}).click();
    await page.getByRole("button",{name:"Run Python"}).click();
    await pass(page);
    await expect(page.locator(".scene-change-panel pre")).toContainText(String(to-1));
  });
  test(`pack ${pack}: both execution trees are checked against a real Python trace`,async({page})=>{
    test.setTimeout(180000);
    await open(page,roundAt(seed,9));
    for(const index of [9,10]){
      await question(page,index+1);
      await expect(page.getByText("Checked against a real Python run.")).toBeVisible({timeout:60000});
      for(const step of scenes[index].steps!)await page.locator(".scene-tree").getByRole("button",{name:step.choices.find(c=>c.id===step.answer)!.label,exact:true}).last().click();
      await pass(page);
    }
    await question(page,12);
  });
}

test("reopening Quick Practice on the same device shows the next question pack",async({page})=>{
  test.setTimeout(60000);
  const questions:string[]=[];
  for(let round=0;round<3;round++){
    await page.goto("/session?new=1");
    await page.getByRole("button",{name:"Continue without a timer"}).click();
    await question(page,1);
    questions.push(await page.locator(".scene-bubble-space p").first().innerText());
  }
  expect(questions[0]).toContain("in score?");
  expect(questions[1]).toContain("in price?");
  expect(questions[2]).toContain("in temperature?");
});
