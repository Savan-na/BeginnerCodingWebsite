// Capture homepage images from the current real pages.
// Start the app, then: node scripts/capture-home-shots.mjs [base-url]
// Quick Practice frames are taken from one fresh untimed session in authored order.
import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { URL } from "node:url";

const base=process.argv[2]??"http://127.0.0.1:3200";
mkdirSync("public/home",{recursive:true});
const browser=await chromium.launch();
const context=await browser.newContext({viewport:{width:1200,height:900},reducedMotion:"reduce",colorScheme:"dark"});
const page=await context.newPage();
await page.goto(`${base}/session?new=1`,{waitUntil:"networkidle"});
await page.getByRole("button",{name:"Continue without a timer"}).click();
await page.addStyleTag({content:"nextjs-portal { display:none!important; }"});

async function captureQuick(name,index){
  await page.getByTestId("session-progress").getByText(`Question ${index} of 12`,{exact:false}).waitFor();
  const box=await page.getByTestId("round-question").boundingBox();
  if(!box)throw Error(`No Quick Practice scene for ${name}`);
  const x=Math.max(0,Math.round(box.x));
  const y=Math.max(0,Math.round(box.y));
  await page.screenshot({path:`public/home/quick-${name}.jpg`,type:"jpeg",quality:86,clip:{x,y,width:760,height:580}});
  console.log("saved",`quick-${name}`);
}
await captureQuick("bubbles",1);
await page.getByRole("button",{name:"score = 8",exact:true}).click();
await captureQuick("order",2);
const order=["first = 8","bonus = 2","total = first + bonus","print(total)"];
const list=page.locator(".scene-order-board ol");
for(let target=0;target<order.length;target++){
  const label=order[target];
  let position=await list.locator("li").filter({hasText:label}).evaluate(element=>Array.from(element.parentElement.children).indexOf(element));
  while(position-->target)await list.getByRole("button",{name:`Move ${label} up`}).click();
}
await page.getByRole("button",{name:"Check order"}).click();
await captureQuick("map",3);
await context.close();
await browser.close();

for(const shot of [
  {name:"basics",path:"/practice-path",ready:"main"},
  {name:"combined",path:"/problem/add-two-numbers?from=path",ready:".monaco-editor"},
  {name:"advanced",path:"/practice-path/advanced",ready:"main"},
]){
  const stageBrowser=await chromium.launch();
  const stageContext=await stageBrowser.newContext({viewport:{width:1440,height:900},reducedMotion:"reduce",colorScheme:"dark",
    storageState:{cookies:[],origins:[{origin:new URL(base).origin,localStorage:[{name:"beginner-python-workspace-view",value:"two"}]}]}});
  const stagePage=await stageContext.newPage();
  await stagePage.goto(base+shot.path,{waitUntil:"domcontentloaded"});
  await stagePage.locator(shot.ready).first().waitFor({timeout:90000});
  await stagePage.waitForTimeout(700);
  await stagePage.addStyleTag({content:"nextjs-portal { display:none!important; }"});
  await stagePage.screenshot({path:`public/home/${shot.name}.jpg`,type:"jpeg",quality:86});
  await stageContext.close();
  await stageBrowser.close();
  console.log("saved",shot.name);
}
