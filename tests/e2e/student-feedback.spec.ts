import { test,expect } from "@playwright/test";
import { twelveScenes } from "../../content/interactions/twelve-scenes";
const authored=twelveScenes("first-session-v1",3);
async function question(page:import("@playwright/test").Page,index:number){await expect(page.getByTestId("session-progress")).toContainText(`Question ${index} of 12`,{timeout:15000});}
async function place(page:import("@playwright/test").Page,label:string,group:string){await page.locator(".scene-phrases button").filter({hasText:label}).click();await page.getByRole("button",{name:group,exact:true}).click();}
async function order(page:import("@playwright/test").Page,ids:readonly string[],sceneIndex:number){const list=page.locator(".scene-order-board ol");for(let target=0;target<ids.length;target++){const label=authored[sceneIndex].pieces!.find(piece=>piece.id===ids[target])!.label;let position=await list.locator("li").filter({hasText:label}).evaluate(element=>Array.from(element.parentElement!.children).indexOf(element));while(position-->target)await list.getByRole("button",{name:`Move ${label} up`}).click();}}

test("correct answer celebrates for two seconds before advancing",async({page})=>{
  await page.goto("/session?new=1");
  await page.getByRole("button",{name:"Continue without a timer"}).click();
  await expect(page.getByTestId("session-progress")).toContainText("Question 1 of 12");
  await page.getByRole("button",{name:"score = 8",exact:true}).click();
  await expect(page.getByText("Pass!",{exact:true})).toBeVisible();
  await expect(page.getByTestId("session-progress")).toContainText("Question 1 of 12");
  await expect(page.getByTestId("session-progress")).toContainText("Question 2 of 12",{timeout:6000});
});

test("three wrong answers reveal a hint and five allow a truthful skip",async({page})=>{
  await page.goto("/session?new=1");
  await page.getByRole("button",{name:"Continue without a timer"}).click();
  for(let i=0;i<3;i++)await page.getByRole("button",{name:"print(8)",exact:true}).click();
  await expect(page.getByText(/Look for a single =/)).toBeVisible();
  for(let i=0;i<2;i++)await page.getByRole("button",{name:"print(8)",exact:true}).click();
  await page.getByRole("button",{name:"Skip this question"}).click();
  await expect(page.getByText("We’ll think about this later.")).toBeVisible();
  await page.getByRole("button",{name:"Continue",exact:true}).click();
  await expect(page.getByTestId("session-progress")).toContainText("Question 2 of 12");
});

test("homepage previews all methods and replay levels change authored numbers",async({page})=>{
  await page.goto("/");
  await expect(page.getByTestId("quick-scene-demos").locator(".qmd-row")).toHaveCount(12);
  await expect(page.getByTestId("quick-scene-demos")).toContainText("Watch the print line run on three loop passes");
  await page.goto("/session?new=1&difficulty=hard");
  await page.getByRole("button",{name:"Continue without a timer"}).click();
  await expect(page.getByTestId("twelve-scene")).toContainText(/score = (27|38)/);
});

test("question nine blocks undo in place and both execution trees scroll beside visible code",async({page})=>{
  test.setTimeout(120000);
  await page.goto("/session?new=1");await page.getByRole("button",{name:"Continue without a timer"}).click();
  await page.getByRole("button",{name:"score = 8",exact:true}).click();await question(page,2);
  await order(page,["a","b","c","d"],1);await page.getByRole("button",{name:"Check order"}).click();await question(page,3);
  for(const piece of authored[2].pieces!)await place(page,piece.label,piece.role!);await question(page,4);
  await page.getByRole("textbox",{name:"Your prediction"}).fill("10");await page.getByRole("button",{name:"Check my prediction"}).click();await question(page,5);
  await page.getByRole("button",{name:/Line 3: for number/}).click();await question(page,6);
  await page.getByRole("button",{name:"Change range(3) to range(5)"}).click();await page.getByRole("button",{name:"It prints five lines."}).click();await page.getByRole("button",{name:"Run Python"}).click();await question(page,7);
  for(const step of authored[6].steps!)await page.getByRole("button",{name:step.choices.find(choice=>choice.id===step.answer)!.label,exact:true}).last().click();await question(page,8);
  for(const answer of ["2","5","9"])await page.getByRole("button",{name:answer,exact:true}).click();await question(page,9);
  await place(page,"count = 0","Main flow");
  await expect(page.locator(".scene-zones li")).toHaveCount(1);
  await page.getByRole("button",{name:"Undo count = 0"}).click();
  await expect(page.locator(".scene-zones li")).toHaveCount(0);
  await expect(page.locator(".scene-phrases")).toContainText("count = 0");
  for(const piece of authored[8].pieces!)await place(page,piece.label,authored[8].groups![piece.depth!]);await question(page,10);
  for(const step of authored[9].steps!)await page.locator(".scene-tree").getByRole("button",{name:step.choices.find(choice=>choice.id===step.answer)!.label,exact:true}).last().click();
  await question(page,11);
  const tree=page.locator(".scene-tree");
  for(const step of authored[10].steps!.slice(0,-1))await tree.getByRole("button",{name:step.choices.find(choice=>choice.id===step.answer)!.label,exact:true}).last().click();
  await expect.poll(()=>tree.evaluate(element=>element.scrollTop)).toBeGreaterThan(0);
  await expect(page.locator(".scene-tree-layout .scene-code")).toBeVisible();
  const finalValueStep=authored[10].steps!.at(-1)!;
  await tree.getByRole("button",{name:finalValueStep.choices.find(choice=>choice.id===finalValueStep.answer)!.label,exact:true}).last().click();await question(page,12);
  await page.getByRole("button",{name:"Leave out Replace the count with each day's loans"}).click();
  await order(page,["start","visit","compare","update","show"],11);
  await page.getByRole("button",{name:"Check plan"}).click();
  await expect(page.getByRole("heading",{name:"Round complete"})).toBeVisible({timeout:15000});
  for(const level of ["Basic","Intermediate","Hard"])await expect(page.getByRole("button",{name:level,exact:true})).toBeVisible();
  await page.getByRole("button",{name:"Intermediate",exact:true}).click();
  await expect(page.getByRole("link",{name:"Start intermediate round"})).toHaveAttribute("href","/session?new=1&difficulty=intermediate");
  await expect(page.getByRole("link",{name:"Open Python challenge"})).toBeVisible();
});
