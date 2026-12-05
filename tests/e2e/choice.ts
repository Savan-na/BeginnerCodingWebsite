import type { Page } from "@playwright/test";

/** Short-task answers are radio choice buttons grouped by the field label (decision 0011 §2). */
export function choice(page: Page, label: string, value: string) {
  return page.getByRole("group", { name: label, exact: true }).getByRole("radio", { name: value, exact: true }).check();
}
