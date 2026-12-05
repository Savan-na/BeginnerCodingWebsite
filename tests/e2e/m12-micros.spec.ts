import { microCopy, microAnswer } from "../../lib/presentation/micro-copy";
import { choice } from "./choice";
import { expect, test } from "@playwright/test";
import { loopMicros } from "../../content/interactions/loops";
for(const item of loopMicros) test(`${item.id}: keyboard renderer, authored feedback and actual fixture`,async ({page}) => {
  await page.goto("/inspect/micro-interactions");await page.getByLabel("Authored item",{exact:true}).selectOption(item.id);await expect(page.getByTestId("micro-interaction")).toHaveAttribute("data-content-id",item.id);
  if(item.answer.kind==="order") {
    const order=item.fields.map((f) => f.id).reverse();
    for(let target=0;target<item.answer.cardIds.length;target++) {const id=item.answer.cardIds[target];let index=order.indexOf(id);while(index>target) {await page.getByRole("button",{name:`Move ${id} up`,exact:true}).press("Enter");[order[index-1],order[index]]=[order[index],order[index-1]];index--;}}
  } else for(const f of item.fields) {const field=page.getByLabel(f.label,{exact:true});if(f.choices.length)await choice(page,f.label,item.answer.expected[f.id]);else await field.fill(item.answer.expected[f.id]);}
  if(item.fixture) {
    if(item.fixture.requiredForCheck)await expect(page.getByRole("button",{name:"Check answer",exact:true})).toBeDisabled();await page.getByRole("button",{name:"Inspect execution",exact:true}).press("Enter");await expect(page.getByTestId("micro-execution")).toHaveAttribute("data-current","true",{timeout:70_000});
    await page.getByText("Recorded execution events",{exact:true}).press("Enter");await expect(page.getByTestId("micro-trace")).toBeVisible();
    if(item.id==="micro_loop_iteration_state")await expect(page.getByTestId("micro-trace")).toContainText("reading: 21");
    if(item.id==="micro_loop_accumulator_trace")await expect(page.getByTestId("micro-trace")).toContainText("total: 27");
    if(item.id==="micro_loop_boundary_defect") {await expect(page.getByTestId("micro-execution")).toContainText("IndexError");await expect(page.getByTestId("micro-trace")).toContainText("index: 3");}
  }
  await page.getByRole("button",{name:"Check answer",exact:true}).press("Enter");await expect(page.getByTestId("micro-feedback")).toHaveAttribute("data-correct","true");await expect(page.getByTestId("feedback-verdict")).toHaveText("Correct");await expect(page.getByTestId("feedback-explanation")).toHaveText(microCopy(item)!.why);
  if(item.answer.kind==="order")await page.getByRole("button",{name:`Move ${item.answer.cardIds.at(-1)} up`,exact:true}).press("Enter");
  else {const f=item.fields.find((f) => f.id!==item.fixture?.editableValue?.fieldId)!,field=page.getByLabel(f.label,{exact:true});if(f.choices.length)await choice(page,f.label,f.choices.find((choice) => item.answer.kind==="fields" && choice!==item.answer.expected[f.id])!);else await field.fill("wrong");}
  await page.getByRole("button",{name:"Check answer",exact:true}).press("Enter");await expect(page.getByTestId("micro-feedback")).toHaveAttribute("data-correct","false");await expect(page.getByTestId("feedback-verdict")).toHaveText("Not quite");await expect(page.getByTestId("feedback-explanation")).toHaveText(microCopy(item)!.why);await expect(page.getByTestId("feedback-answer")).toContainText(microAnswer(item));
});
test("bounded manipulation executes stop 2, 3 and 4; stale fixture cannot enable checking",async ({page}) => {
  await page.goto("/inspect/micro-interactions");await page.getByLabel("Authored item",{exact:true}).selectOption("micro_loop_bound_consequence");
  for(const stop of ["2","3","4"]) {
    await choice(page,"Exclusive stop",stop);await expect(page.getByRole("button",{name:"Check answer",exact:true})).toBeDisabled();await page.getByRole("button",{name:"Inspect execution",exact:true}).press("Enter");await expect(page.getByTestId("micro-execution")).toHaveAttribute("data-current","true",{timeout:70_000});
    await expect(page.getByTestId("micro-execution").locator("pre").first()).toHaveText(stop==="2" ? "40\n60\n" : "40\n60\n50\n");
    if(stop==="4")await expect(page.getByTestId("micro-execution")).toContainText("IndexError");else await expect(page.getByTestId("micro-execution")).not.toContainText("IndexError");
  }
});
