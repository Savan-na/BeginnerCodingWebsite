import {test,expect} from "@playwright/test";

test("homepage explanations align with and fit beside their demos",async({page})=>{
  await page.goto("/");
  await expect(page.getByRole("heading",{name:"12 Ways to think"})).toBeVisible();
  const rows=page.locator(".quick-methods .feat-row, .features .feat-row");
  await expect(rows).toHaveCount(21);
  for(let i=0;i<21;i++){
    const row=rows.nth(i),stage=await row.locator(".demo-stage").boundingBox(),heading=await row.locator(".feat-text h3").boundingBox(),text=await row.locator(".feat-text").boundingBox();
    expect(stage&&heading&&text).toBeTruthy();
    expect(Math.abs(heading!.y-stage!.y)).toBeLessThanOrEqual(18);
    expect(text!.y+text!.height).toBeLessThanOrEqual(stage!.y+stage!.height+1);
  }
});

test("hero rotates three current screenshots and respects reduced motion",async({page,browser})=>{
  await page.goto("/");
  const images=page.getByTestId("quick-shot-carousel").locator("img");
  await expect(images).toHaveCount(3);
  await expect.poll(()=>images.first().evaluate(image=>(image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  await expect(page.getByTestId("quick-shot-carousel").locator("img[data-active]")).toHaveAttribute("src",/quick-bubbles/);
  await expect(page.getByTestId("quick-shot-carousel").locator("img[data-active]")).toHaveAttribute("src",/quick-order/,{timeout:7000});
  await expect.poll(()=>page.getByTestId("quick-shot-carousel").locator("img[data-active]").evaluate(image=>(image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  const context=await browser.newContext({reducedMotion:"reduce"});
  const reduced=await context.newPage();await reduced.goto("/");
  await expect(reduced.getByTestId("quick-shot-carousel").locator("img[data-active]")).toHaveAttribute("src",/quick-bubbles/);
  await reduced.waitForTimeout(4500);
  await expect(reduced.getByTestId("quick-shot-carousel").locator("img[data-active]")).toHaveAttribute("src",/quick-bubbles/);
  await context.close();
});
