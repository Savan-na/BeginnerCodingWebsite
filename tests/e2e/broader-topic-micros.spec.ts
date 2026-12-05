import { expect, test } from "@playwright/test";
import { broaderTopicMicros } from "../../content/interactions/broader-topics";
import { microAnswer, microCopy } from "../../lib/presentation/micro-copy";
import { choice } from "./choice";

// Decision 0011 stage 4: each new short task works by keyboard, and its real run agrees with its answer.
const REAL_OUTPUT: Record<string, string[]> = {
  micro_while_count_repeats: ["4"],
  micro_while_one_too_many: ["5"],
  micro_nested_count: ["red S", "blue L"],
  micro_text_upper_result: ["ana ANA"],
  micro_func_return_value: ["22"],
  micro_func_print_not_return: ["TypeError"],
  micro_dict_lookup_update: ["2 3"],
  micro_try_bad_entry: ["8", "skip x", "12"],
  micro_class_balance: ["15", "4"],
  micro_module_use: ["7.0"],
};

for (const item of broaderTopicMicros) test(`${item.id}: keyboard, real run and authored feedback`, async ({ page }) => {
  await page.goto("/inspect/micro-interactions");
  await page.getByLabel("Authored item", { exact: true }).selectOption(item.id);
  await expect(page.getByTestId("micro-interaction")).toHaveAttribute("data-content-id", item.id);
  if (item.answer.kind === "order") {
    const order = item.fields.map((f) => f.id).reverse();
    for (let target = 0; target < item.answer.cardIds.length; target++) {
      const id = item.answer.cardIds[target]; let index = order.indexOf(id);
      while (index > target) { await page.getByRole("button", { name: `Move ${id} up`, exact: true }).press("Enter"); [order[index - 1], order[index]] = [order[index], order[index - 1]]; index--; }
    }
  } else for (const f of item.fields) {
    if (f.choices.length) await choice(page, f.label, item.answer.expected[f.id]);
    else await page.getByLabel(f.label, { exact: true }).fill(item.answer.expected[f.id]);
  }
  if (item.fixture) {
    if (item.fixture.requiredForCheck) await expect(page.getByRole("button", { name: "Check answer", exact: true })).toBeDisabled();
    await page.getByRole("button", { name: "Inspect execution", exact: true }).press("Enter");
    await expect(page.getByTestId("micro-execution")).toHaveAttribute("data-current", "true", { timeout: 70_000 });
    for (const text of REAL_OUTPUT[item.id] ?? []) await expect(page.getByTestId("micro-execution")).toContainText(text);
  }
  await page.getByRole("button", { name: "Check answer", exact: true }).press("Enter");
  await expect(page.getByTestId("micro-feedback")).toHaveAttribute("data-correct", "true");
  await expect(page.getByTestId("feedback-explanation")).toHaveText(microCopy(item)!.why);
  if (item.answer.kind === "order") await page.getByRole("button", { name: `Move ${item.answer.cardIds.at(-1)} up`, exact: true }).press("Enter");
  else {
    const f = item.fields.find((x) => x.id !== item.fixture?.editableValue?.fieldId)!;
    if (f.choices.length) await choice(page, f.label, f.choices.find((c) => item.answer.kind === "fields" && c !== item.answer.expected[f.id])!);
    else await page.getByLabel(f.label, { exact: true }).fill("99");
  }
  await page.getByRole("button", { name: "Check answer", exact: true }).press("Enter");
  await expect(page.getByTestId("micro-feedback")).toHaveAttribute("data-correct", "false");
  await expect(page.getByTestId("feedback-answer")).toContainText(microAnswer(item));
});

test("the slicing task runs stops 2, 3 and 4 for real", async ({ page }) => {
  await page.goto("/inspect/micro-interactions");
  await page.getByLabel("Authored item", { exact: true }).selectOption("micro_text_slice_stop");
  const item = broaderTopicMicros.find((m) => m.id === "micro_text_slice_stop")!;
  const stopLabel = item.fields.find((f) => f.id === item.fixture!.editableValue!.fieldId)!.label;
  for (const [stop, shown] of [["2", "Na"], ["3", "Nat"], ["4", "Nata"]] as const) {
    await choice(page, stopLabel, stop);
    await page.getByRole("button", { name: "Inspect execution", exact: true }).press("Enter");
    await expect(page.getByTestId("micro-execution")).toHaveAttribute("data-current", "true", { timeout: 70_000 });
    await expect(page.getByTestId("micro-execution").locator("pre").first()).toHaveText(`${shown}\n`);
  }
});
