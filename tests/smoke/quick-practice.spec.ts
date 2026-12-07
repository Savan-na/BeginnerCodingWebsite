import {expect,test} from "@playwright/test";

test("current homepage previews and Quick Practice save work on the deployed site",async({page})=>{
  await page.goto("/");
  await expect(page.getByRole("heading",{name:"12 Ways to think"})).toBeVisible();
  const shots=page.getByTestId("quick-shot-carousel").locator("img");
  await expect(shots).toHaveCount(3);
  await expect.poll(()=>shots.first().evaluate(image=>(image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  await expect(page.getByTestId("quick-shot-carousel").locator("img[data-active]")).toHaveAttribute("src",/quick-order/,{timeout:8000});

  await page.getByRole("link",{name:"Start Quick Practice",exact:true}).click();
  await page.getByRole("button",{name:"Continue without a timer"}).click();
  await expect(page.getByTestId("session-progress")).toContainText("Question 1 of 12");
  await page.getByRole("button",{name:"score = 8",exact:true}).click();
  await expect(page.getByText("You Pass!")).toBeVisible();
  await expect(page.getByTestId("session-progress")).toContainText("Question 2 of 12",{timeout:6000});
  await expect(page.getByTestId("session-save")).toHaveText("Saved on this device.");
  if(process.env.SMOKE_REQUIRE_CLOUD==="1")await expect(page.getByTestId("cloud-save-status")).toHaveText("Saved to cloud for this identity.",{timeout:30000});
});
