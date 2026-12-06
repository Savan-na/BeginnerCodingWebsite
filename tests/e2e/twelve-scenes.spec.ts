import { test,expect,type Page } from "@playwright/test";
import { twelveScenes } from "../../content/interactions/twelve-scenes";

const scenes=twelveScenes("first-session-v1");
async function next(page:Page){await page.getByRole("button",{name:"Next task"}).click();}
async function order(page:Page,ids:readonly string[]){
  const list=page.locator(".scene-order-board ol");
  for(let target=0;target<ids.length;target++){
    const label=scenes[Number(await page.getByTestId("learning-session").getAttribute("data-task-index"))].pieces!.find(p=>p.id===ids[target])!.label;
    for(let position=await list.locator("li").filter({hasText:label}).evaluate(el=>Array.from(el.parentElement!.children).indexOf(el));position>target;position--)await list.getByRole("button",{name:`Move ${label} up`}).click();
  }
}
async function place(page:Page,id:string,group:string){
  const scene=scenes[Number(await page.getByTestId("learning-session").getAttribute("data-task-index"))],piece=scene.pieces!.find(p=>p.id===id)!;
  await page.getByRole("button",{name:new RegExp(piece.label.replace(/[.*+?^${}()|[\]\\]/g,"\\$&"))}).first().click();
  await page.getByRole("button",{name:group,exact:true}).click();
}
test("a new Quick Practice uses twelve distinct scenes, real execution trees, and two finish choices",async({page})=>{
  test.setTimeout(240000);
  await page.goto("/session?new=1");
  await expect(page.getByTestId("session-progress")).toContainText("Task 1 of 12");
  await expect(page.getByTestId("twelve-scene")).toHaveAttribute("data-method","bubbles");
  await page.getByRole("button",{name:"Start bubbles"}).click();
  await page.getByRole("button",{name:"score = 8",exact:true}).click();await next(page);
  await order(page,["b","a","c","d"]);await page.getByRole("button",{name:"Check order"}).click();await next(page);
  await place(page,"given","Given");await place(page,"work","Work out");await place(page,"show","Show");await next(page);
  await expect(page.getByText("Your prediction")).toBeVisible();await page.getByRole("textbox",{name:"Your prediction"}).fill("10");await page.getByRole("button",{name:"Check my prediction"}).click();await expect(page.getByText("Python actually printed")).toBeVisible({timeout:60000});await next(page);
  await page.getByRole("button",{name:/Line 3: for number/}).click();await next(page);
  await page.getByRole("slider",{name:"Loop bound"}).fill("5");await page.getByRole("button",{name:"It prints five lines."}).click();await page.getByRole("button",{name:"Run Python"}).click();await expect(page.getByText("Use the right chevron to continue.")).toBeVisible({timeout:60000});await next(page);
  for(const answer of ["True","Line 3 · print('Cool')","Line 6 · print('Done')"]){await page.getByRole("button",{name:answer,exact:true}).click();}await next(page);
  for(const answer of ["2","5","9"]){await page.getByRole("button",{name:answer,exact:true}).click();}await next(page);
  for(const [id,group] of [["count","Main flow"],["loop","Main flow"],["if","Inside loop"],["update","Inside if"],["print","Main flow"]])await place(page,id,group);await next(page);
  await expect(page.getByText("Checked against a real Python run.")).toBeVisible({timeout:60000});
  for(const step of scenes[9].steps!)await page.getByRole("button",{name:step.choices.find(c=>c.id===step.answer)!.label,exact:true}).last().click();
  await next(page);
  await expect(page.getByText("Checked against a real Python run.")).toBeVisible({timeout:60000});
  for(const step of scenes[10].steps!)await page.getByRole("button",{name:step.choices.find(c=>c.id===step.answer)!.label,exact:true}).last().click();
  await next(page);
  await page.getByRole("button",{name:"Leave out Replace the count with each day's loans"}).click();await order(page,["start","visit","compare","update","show"]);await page.getByRole("button",{name:"Check plan"}).click();await page.getByRole("button",{name:"Finish session"}).click();
  await expect(page.getByText("You finished all 12 tasks.")).toBeVisible();
  await expect(page.getByRole("link",{name:"Play another round"})).toBeVisible();
  await expect(page.getByRole("link",{name:"Enter staged training"})).toHaveAttribute("href","/practice-path");
});

test("a wrong bubble can be retried and the countdown can be turned off",async({page})=>{
  await page.goto("/session?new=1");
  await page.getByRole("button",{name:"Start bubbles"}).click();
  await page.getByRole("button",{name:"Continue without a timer"}).click();
  await page.getByRole("button",{name:"print(8)",exact:true}).click();
  await expect(page.getByText("This displays a value but does not store it.")).toBeVisible();
  await expect(page.getByRole("button",{name:"Next task"})).toBeDisabled();
  await page.getByRole("button",{name:"score = 8",exact:true}).click();
  await expect(page.getByRole("button",{name:"Next task"})).toBeEnabled();
  await next(page);
  await expect(page.getByTestId("session-progress")).toContainText("Task 2 of 12");
});

test("Task 4 makes the prediction field obvious and requires an explicit check after correction",async({page})=>{
  await page.goto("/session?new=1");
  await page.getByRole("button",{name:"Start bubbles"}).click();
  await page.getByRole("button",{name:"score = 8",exact:true}).click();await next(page);
  await order(page,["b","a","c","d"]);await page.getByRole("button",{name:"Check order"}).click();await next(page);
  await place(page,"given","Given");await place(page,"work","Work out");await place(page,"show","Show");await next(page);
  await expect(page.getByRole("heading",{name:"What will Python print?"})).toBeVisible();
  await expect(page.getByRole("heading",{name:"1 Read the program"})).toBeVisible();
  await expect(page.getByRole("heading",{name:"2 Predict what appears"})).toBeVisible();
  const input=page.getByRole("textbox",{name:"Your prediction"});
  await expect(input).toHaveAttribute("placeholder","Type your answer here");
  expect((await input.boundingBox())!.width).toBeGreaterThan(250);
  const check=page.getByRole("button",{name:"Check my prediction"});
  await expect(check).toBeDisabled();
  await input.fill("9");await check.click();
  await expect(page.getByText("Python actually printed")).toBeVisible({timeout:60000});
  await expect(page.getByRole("button",{name:"Next task"})).toBeDisabled();
  await input.fill("10");
  await expect(page.getByRole("button",{name:"Next task"})).toBeDisabled();
  await check.click();
  await expect(page.getByRole("button",{name:"Next task"})).toBeEnabled({timeout:60000});
});

test("Task 2 highlights a hovered line and supports dragging, keyboard order and both valid assignments",async({page})=>{
  await page.goto("/session?new=1");
  await page.getByRole("button",{name:"Start bubbles"}).click();
  await page.getByRole("button",{name:"score = 8",exact:true}).click();
  await next(page);
  const list=page.locator(".scene-order-board ol");
  await expect(page.getByText("60 seconds after the first move")).toBeVisible();
  await list.locator("li").first().hover();
  await expect(list.locator("li").first()).toHaveCSS("background-color","rgb(41, 76, 92)");
  await list.locator("li").last().dragTo(list.locator("li").first());
  await expect(list.locator("li").first()).toContainText("first = 8");
  await expect(page.getByText(/\ds remaining/)).toBeVisible();
  await page.getByRole("button",{name:"Continue without a timer"}).click();
  await page.getByRole("button",{name:"Check order"}).click();
  await expect(page.getByText("The two assignments can swap. Both must come before total = first + bonus, and print(total) must come after.")).toBeVisible();
  await expect(page.getByRole("button",{name:"Next task"})).toBeDisabled();
  await order(page,["b","a","c","d"]);
  await page.getByRole("button",{name:"Check order"}).click();
  await expect(page.getByRole("button",{name:"Next task"})).toBeEnabled();
});

test("Task 2 timeout keeps the arranged lines and offers an untimed continuation",async({page})=>{
  await page.clock.install();
  await page.goto("/session?new=1");
  await page.getByRole("button",{name:"Start bubbles"}).click();
  await page.getByRole("button",{name:"score = 8",exact:true}).click();
  await next(page);
  await page.getByRole("button",{name:"Move first = 8 up"}).click();
  const arranged=await page.locator(".scene-order-board ol li code").allTextContents();
  await page.clock.runFor(61_000);
  await expect(page.getByText("Time is up for this try.")).toBeVisible();
  await expect(page.getByRole("button",{name:"Check order"})).toBeDisabled();
  await page.getByRole("button",{name:"Try again"}).click();
  await expect(page.getByText("60s remaining")).toBeVisible();
  await expect(page.locator(".scene-order-board ol li code")).toHaveText(arranged);
  await page.clock.runFor(61_000);
  await expect(page.getByText("Time is up for this try.")).toBeVisible();
  await page.getByRole("button",{name:"Continue without a timer"}).last().click();
  await expect(page.locator(".scene-order-board ol li code")).toHaveText(arranged);
  await expect(page.getByRole("button",{name:"Check order"})).toBeEnabled();
});
