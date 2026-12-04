import { expect, type Page } from "@playwright/test";

/** Workspace attempt actions live in the ⋯ menu (decision 0006, D1). Opens it, then returns the item. */
export const menuItems = ["Reset code", "Restore code from before reset", "Start this task again", "Download this task's data"];
export async function menuItem(page: Page, name: string) {
  const trigger = page.getByTestId("more-options");
  if (await trigger.getAttribute("aria-expanded") !== "true") {
    await trigger.press("Enter");
    // The menu moves focus to its first enabled item on the next frame; wait so a later key press is not redirected.
    await expect(page.locator(".more-menu-list :is(button:not(:disabled), a)").first()).toBeFocused();
  }
  const item = page.getByRole("button", { name, exact: true });
  await expect(item).toBeVisible();
  return item;
}
