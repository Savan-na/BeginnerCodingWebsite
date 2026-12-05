import { microCopy, microAnswer } from "../../lib/presentation/micro-copy";
import { choice } from "./choice";
import { expect, test } from "@playwright/test";
import { foundationVariableMicros } from "../../content/interactions/foundations-variables";
for(const item of foundationVariableMicros) test(`${item.id}: keyboard ${item.form}, real fixture where required, deterministic feedback`,async ({page}) => {
  await page.goto("/inspect/micro-interactions");await page.getByLabel("Authored item",{exact:true}).selectOption(item.id);await expect(page.getByTestId("micro-interaction")).toHaveAttribute("data-content-id",item.id);
  if(item.answer.kind==="order") {
    const original=item.fields.map((f) => f.id).reverse();
    for(let target=0;target<item.answer.cardIds.length;target++) { const id=item.answer.cardIds[target];let index=original.indexOf(id);while(index>target) { await page.getByRole("button",{name:`Move ${id} up`,exact:true}).press("Enter");[original[index-1],original[index]]=[original[index],original[index-1]];index--; } }
  } else {
    for(const f of item.fields) { const field=page.getByLabel(f.label,{exact:true});if(f.choices.length)await choice(page,f.label,item.answer.expected[f.id]);else await field.fill(item.answer.expected[f.id]); }
  }
  if(item.fixture?.requiredForCheck) {
    await expect(page.getByRole("button",{name:"Check answer",exact:true})).toBeDisabled();await page.getByRole("button",{name:"Inspect execution",exact:true}).press("Enter");
    await expect(page.getByTestId("micro-execution")).toHaveAttribute("data-current","true",{timeout:70_000});
    if(item.id==="micro_var_arithmetic_state")await expect(page.getByTestId("micro-locals")).toContainText('"5"');
    else await expect(page.getByTestId("micro-execution")).toContainText("NameError");
  }
  await page.getByRole("button",{name:"Check answer",exact:true}).press("Enter");await expect(page.getByTestId("micro-feedback")).toHaveAttribute("data-correct","true");await expect(page.getByTestId("feedback-verdict")).toHaveText("Correct");await expect(page.getByTestId("feedback-explanation")).toHaveText(microCopy(item)!.why);
  if(item.answer.kind==="order") { await page.getByRole("button",{name:`Move ${item.answer.cardIds.at(-1)} up`,exact:true}).press("Enter"); }
  else { const f=item.fields.find((f) => f.id!==item.fixture?.editableValue?.fieldId)!;const field=page.getByLabel(f.label,{exact:true});if(f.choices.length)await choice(page,f.label,f.choices.find((c) => item.answer.kind==="fields" && c!==item.answer.expected[f.id])!);else await field.fill("wrong"); }
  await page.getByRole("button",{name:"Check answer",exact:true}).press("Enter");await expect(page.getByTestId("micro-feedback")).toHaveAttribute("data-correct","false");await expect(page.getByTestId("feedback-verdict")).toHaveText("Not quite");await expect(page.getByTestId("feedback-explanation")).toHaveText(microCopy(item)!.why);await expect(page.getByTestId("feedback-answer")).toContainText(microAnswer(item));
});
