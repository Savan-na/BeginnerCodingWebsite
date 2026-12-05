// Captures the homepage's pictures of the real practice pages (decision 0011 §3, PROMPTS 46–48).
// Usage: start the site (npm run dev, or a production server), then
//   node scripts/capture-home-shots.mjs [base-url]      default http://localhost:3200
// Writes public/home/{quick,basics,combined,advanced}.jpg from a fresh guest browser.
import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";

const base = process.argv[2] ?? "http://localhost:3200";
const shots = [
  { file: "quick", path: "/session?new=1", ready: "main h2", clip: { x: 220, y: 0, width: 1000, height: 830 } },
  { file: "basics", path: "/practice-path", ready: "main" },
  { file: "combined", path: "/problem/add-two-numbers?from=path", ready: ".monaco-editor" },
  { file: "advanced", path: "/practice-path/advanced", ready: "main" },
];

mkdirSync("public/home", { recursive: true });
const browser = await chromium.launch();
for (const s of shots) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce", colorScheme: "dark" });
  const page = await context.newPage();
  await page.goto(base + s.path, { waitUntil: "networkidle" });
  await page.locator(s.ready).first().waitFor({ timeout: 60_000 });
  // The development-only Next.js badge is not part of the page.
  await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `public/home/${s.file}.jpg`, type: "jpeg", quality: 82, clip: s.clip });
  await context.close();
  console.log("saved", s.file);
}
await browser.close();
