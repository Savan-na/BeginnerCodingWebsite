import { defineConfig, devices } from "@playwright/test";
import { existsSync, readFileSync } from "node:fs";

/**
 * Production smoke (docs/demo-deployment.md). For a Vercel preview behind Deployment Protection, put
 * VERCEL_AUTOMATION_BYPASS_SECRET=… in the git-ignored file .env.smoke.local (or the environment).
 * The secret is sent only as Vercel's bypass header, and traces are off so it is never written to disk.
 */
function localValue(name: string): string | undefined {
  if (process.env[name]) return process.env[name];
  if (!existsSync(".env.smoke.local")) return undefined;
  const line = readFileSync(".env.smoke.local", "utf8").split(/\r?\n/).find((l) => l.startsWith(`${name}=`));
  return line?.slice(name.length + 1).trim() || undefined;
}

const deployedURL = process.env.SMOKE_BASE_URL ?? localValue("SMOKE_BASE_URL");
// The public production domain must be tested without a protection bypass.
const bypass = deployedURL && new URL(deployedURL).hostname.includes("-git-")
  ? localValue("VERCEL_AUTOMATION_BYPASS_SECRET")
  : undefined;

export default defineConfig({
  testDir: "./tests/smoke",
  fullyParallel: false,
  workers: 1,
  timeout: 90_000,
  expect: { timeout: 30_000 },
  reporter: "list",
  use: {
    baseURL: deployedURL ?? "http://127.0.0.1:3100",
    trace: bypass ? "off" : "retain-on-failure",
    // The cookie lets worker, Wasm and Monaco requests through as well as the page itself.
    extraHTTPHeaders: bypass ? { "x-vercel-protection-bypass": bypass, "x-vercel-set-bypass-cookie": "samesitenone" } : undefined,
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "chrome", use: { ...devices["Desktop Chrome"], channel: "chrome" } },
    { name: "edge", use: { ...devices["Desktop Edge"], channel: "msedge" } },
    { name: "firefox", use: { ...devices["Desktop Firefox"] } },
    { name: "webkit", use: { ...devices["Desktop Safari"] } },
  ],
  webServer: deployedURL ? undefined : {
    command: "npm run start -- --hostname 127.0.0.1 --port 3100",
    url: "http://127.0.0.1:3100",
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
