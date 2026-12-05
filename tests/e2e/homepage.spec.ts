import { expect, test } from "@playwright/test";

// Decision 0011 §3 (revised, PROMPTS 42–48): Quick Start, the staged-training carousel and the feature demos.

test("the whole Quick Start box opens Quick Practice", async ({ page }) => {
  await page.goto("/");
  const box = page.locator(".quick-box");
  await expect(box.getByRole("heading", { level: 1, name: "Learn Python by thinking in steps" })).toBeVisible();
  // Clicking the picture of the practice page, not only the button, starts a new practice.
  // The Start link is stretched over the box, so the picture itself is not the click target.
  const shot = (await box.locator(".quick-shot").boundingBox())!;
  await page.mouse.click(shot.x + shot.width / 2, shot.y + shot.height / 2);
  await expect(page).toHaveURL(/\/session\?/);
  await expect(page.getByTestId("session-progress")).toHaveText("Task 1 of 13");
});

test("the staged-training carousel pages with arrows, keys and tabs, and its main button opens the stage shown", async ({ page }) => {
  await page.goto("/");
  const carousel = page.getByTestId("stage-carousel");
  const tab = (name: string) => carousel.getByRole("button", { name, exact: true });
  await expect(tab("Basics")).toHaveAttribute("aria-pressed", "true");
  await carousel.getByRole("button", { name: "Next stage" }).click();
  await expect(tab("Combined")).toHaveAttribute("aria-pressed", "true");
  await carousel.getByRole("button", { name: "Next stage" }).press("ArrowRight");
  await expect(tab("Advanced")).toHaveAttribute("aria-pressed", "true");
  await carousel.getByRole("button", { name: "Next stage" }).click();
  await expect(tab("Basics")).toHaveAttribute("aria-pressed", "true");
  await tab("Combined").click();
  await expect(tab("Combined")).toHaveAttribute("aria-pressed", "true");
  await expect(carousel.getByRole("link", { name: /^Combined:/ })).toBeInViewport();
  // Like Quick Start, the main button opens the stage that is shown.
  const open = carousel.getByTestId("stage-open");
  await expect(open).toHaveText("Open Combined");
  await open.click();
  await expect(page).toHaveURL(/\/problem\/add-two-numbers\?from=path/);
});

test("each feature demo plays once in view, ends on its result and can be replayed", async ({ page }) => {
  await page.goto("/");
  const demos = page.getByTestId("feature-demos");
  await expect(demos.locator(".feat-head h2")).toHaveText(["Basics", "Combined", "Advanced"]);
  const think = demos.locator('[data-feature="think"]');
  await think.scrollIntoViewIfNeeded();
  await expect(think.locator(".d-ok")).toContainText("✓ Correct order", { timeout: 20_000 });
  await expect(think.locator(".d-pseudo")).toContainText("total ← total + price");
  const replay = think.getByRole("button", { name: /^Replay/ });
  await expect(replay).toBeEnabled();
  await replay.click();
  await expect(think.locator(".d-ok")).toHaveCount(0);
  await expect(think.locator(".d-lock")).toBeVisible();
});

test("with reduced motion every demo shows its final state with numbered steps", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const demos = page.getByTestId("feature-demos");
  await expect(demos.locator(".demo-pointer").first()).toBeHidden();
  await expect(demos.getByRole("button", { name: /^Replay/ })).toHaveCount(0);
  await expect(demos.locator('[data-feature="two-checks"] .d-checks')).toContainText("✓ Rule used");
  await expect(demos.locator('[data-feature="tests"]')).toContainText("Reference answer");
  await expect(demos.locator('[data-feature="hint-next"] .demo-mark').first()).toBeVisible();
});

test("the road gives plain facts: topic and problem counts, a legend and the next place to go", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const info = page.getByTestId("road-info");
  await expect(info).toContainText("13 Basics topics");
  await expect(info).toContainText("Nothing is locked");
  await expect(info).not.toContainText("%");
  await expect(page.getByTestId("road-next")).toHaveText("Start with Quick Practice");
  const functions = page.getByTestId("roadmap").locator(".road-stop").filter({ hasText: "Functions" });
  await expect(functions.locator(".stop-meta")).toHaveText("3 problems");
  await expect(functions.locator(".stop-stone")).toContainText("def");
});
