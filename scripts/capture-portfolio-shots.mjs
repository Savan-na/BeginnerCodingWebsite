// Portfolio screenshots of the live site in a fresh guest browser (PROMPTS 63).
// Usage: node scripts/capture-portfolio-shots.mjs [base-url]   default https://beginner-coding-website.vercel.app
// Writes docs/portfolio/*.png at 1440 × 900.
import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";

const base = process.argv[2] ?? "https://beginner-coding-website.vercel.app";
const out = "docs/portfolio";
mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
const ready = (page) => page.getByText("Python editor ready", { exact: true }).waitFor({ timeout: 90_000 });

async function shot(file, path, act) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce", colorScheme: "dark" });
  const page = await context.newPage();
  await page.goto(base + path, { waitUntil: "networkidle" });
  await act?.(page);
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `${out}/${file}.png` });
  await context.close();
  console.log("saved", file);
}

await shot("1-homepage", "/");
await shot("2-quick-practice", "/session?new=1", async (page) => {
  // Twelve-question rounds (decisions 0017–0018): choose the untimed pace, then show question 2 in progress.
  await page.getByRole("button", { name: "Continue without a timer" }).click({ timeout: 60_000 });
  await page.getByTestId("twelve-scene").waitFor();
  await page.locator(".scene-bubble").filter({ hasText: /^score = \d+$/ }).click();
  await page.getByTestId("session-progress").getByText(/Question 2 of 12/).waitFor({ timeout: 10_000 });
});
await shot("3-basics-run", "/practice-path", async (page) => {
  await ready(page);
  await page.evaluate(async () => { const url = "/vendor/monaco/editor.js"; const m = await import(url); m.editor.getEditors()[0].setValue("stars = 8\nprint(stars)\n"); });
  await page.getByRole("button", { name: "Run", exact: true }).click();
  await page.waitForTimeout(2500);
});
await shot("4-combined-hint", "/problem/add-two-numbers?from=path", async (page) => {
  await ready(page);
  await page.getByRole("button", { name: "Hint", exact: true }).click();
  await page.getByRole("button", { name: "Variables needed", exact: true }).click();
});
await shot("5-advanced", "/practice-path/advanced", async (page) => { await ready(page); });
await browser.close();
