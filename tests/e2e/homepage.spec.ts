import { expect, test } from "@playwright/test";
import { openItems } from "../../lib/presentation/open-items";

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
  await page.getByRole("button", { name: "Continue without a timer" }).click();
  await expect(page.getByTestId("session-progress")).toContainText("Question 1 of 12 · Catch the line that stores a value");
});

test("the staged-training carousel pages with chevrons, keys and tabs, and its main button opens the stage shown", async ({ page }) => {
  await page.goto("/");
  const carousel = page.getByTestId("stage-carousel");
  const tab = (name: string) => carousel.getByRole("button", { name, exact: true });
  await expect(carousel.locator(".stages-arrow .chevron-icon")).toHaveCount(2);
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

test("functional sections reveal once on scroll and remain readable with reduced motion", async ({ page }) => {
  await page.goto("/");
  const home = page.locator(".home-page"), road = page.locator(".road-section");
  await expect(home).toHaveAttribute("data-home-motion", "ready");
  await expect(road).toHaveAttribute("data-home-reveal", "pending");
  await road.scrollIntoViewIfNeeded();
  await expect(road).toHaveAttribute("data-home-reveal", "shown");
  await expect(road).toHaveCSS("opacity", "1");
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(road).toHaveAttribute("data-home-reveal", "shown");

  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  await expect(home).not.toHaveAttribute("data-home-motion", "ready");
  await expect(road).toHaveCSS("opacity", "1");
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

// Decision 0016: the homepage ends with the unfinished work, in plain words, with no progress figures.
test("the homepage ends with every open item and its timing", async ({ page }) => {
  await page.goto("/");
  const section = page.getByTestId("open-items");
  await section.scrollIntoViewIfNeeded();
  await expect(section.getByRole("heading", { level: 2, name: "Not finished yet" })).toBeVisible();
  await expect(section.locator("li")).toHaveCount(openItems.length);
  for (const item of openItems) {
    const row = section.locator(`li[data-item="${item.id}"]`);
    await expect(row.getByRole("heading", { level: 3 })).toHaveText(item.title);
    await expect(row).toContainText(item.timing);
  }
  await expect(section).not.toContainText("%");
  // It is the last section of the page.
  expect(await page.locator(".home-inner > *").last().getAttribute("data-testid")).toBe("open-items");
  for (const width of [1280, 600]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  }
});

test("the Combined workspace supports a keyboard run without changing source", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Choose a stage" }).click();
  await page.getByTestId("stage-carousel").getByRole("button", { name: "Combined", exact: true }).click();
  await page.getByTestId("stage-open").click();
  await expect(page.getByTestId("editor-status")).toHaveAttribute("data-state", "ready");
  await page.locator(".monaco-editor .view-lines").first().click();
  await page.keyboard.type("print(314)");
  await page.keyboard.press("Shift+Enter");
  await expect(page.getByTestId("runtime-state")).toHaveText("finished", { timeout: 70000 });
  await expect(page.getByTestId("context-pane")).toContainText("314");
  const source = await page.evaluate(async () => {
    const url = "/vendor/monaco/editor.js";
    const monaco = await import(url) as typeof import("monaco-editor");
    return monaco.editor.getEditors()[0].getValue();
  });
  expect(source.trimEnd()).toBe("print(314)");
});
