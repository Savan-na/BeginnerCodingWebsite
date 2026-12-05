import { expect, test } from "@playwright/test";
import { FEEDBACK_URL } from "../../lib/presentation/site-links";

// Feedback goes to the owner's Google Form (PROMPTS 68): a plain link, opened in a new tab, nothing sent by the site.
for (const path of ["/", "/problem/add-two-numbers", "/data"]) {
  test(`footer on ${path} links to the feedback form safely`, async ({ page }) => {
    await page.goto(path);
    const link = page.getByTestId("feedback-link");
    await expect(link).toBeVisible();
    await expect(link).toHaveAccessibleName("Feedback (opens a Google Form in a new tab)");
    await expect(link).toHaveAttribute("href", FEEDBACK_URL);
    await expect(link).toHaveAttribute("target", "_blank");
    await expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });
}
