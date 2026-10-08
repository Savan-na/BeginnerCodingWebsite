import { test, expect, type Page } from "@playwright/test";

async function stage(page: Page, name: "READ" | "ARRANGE" | "RUN" | "UNDERSTAND") { await page.getByRole("tab", { name, exact: true }).press("Enter"); await expect(page.getByTestId("programming-demo")).toHaveAttribute("data-stage", name); }
async function arrange(page: Page, indent = true) {
  await stage(page, "ARRANGE");
  await page.getByRole("button", { name: "Move down output", exact: true }).press("Enter");
  await page.getByRole("button", { name: "Move down output", exact: true }).press("Enter");
  if (indent) await page.getByRole("button", { name: "Indent output", exact: true }).press("Enter");
}
async function run(page: Page) {
  await stage(page, "RUN"); await page.getByRole("button", { name: /^Run (Python|again)$/ }).press("Enter");
  await expect(page.getByTestId("demo-runtime")).toHaveText(/Run finished|Python reported an error/, { timeout: 70000 });
}
async function instrument(page: Page) {
  await page.addInitScript(() => {
    const Native = window.Worker;
    const monitor = { created: 0, active: 0, maxActive: 0, terminated: 0, executions: [] as Array<{ source: string; mode: string }> };
    Object.assign(window, { demoWorkerMonitor: monitor });
    window.Worker = class extends Native {
      closed = false;
      constructor(url: string | URL, options?: WorkerOptions) { super(url, options); monitor.created++; monitor.active++; monitor.maxActive = Math.max(monitor.maxActive, monitor.active); }
      postMessage(message: { type?: string; source?: string; mode?: string }) { if (message.type === "execute") monitor.executions.push({ source: message.source!, mode: message.mode! }); super.postMessage(message); }
      terminate() { if (!this.closed) { monitor.terminated++; monitor.active--; this.closed = true; } super.terminate(); }
    };
  });
}
async function monitor(page: Page) { return page.evaluate(() => (window as unknown as { demoWorkerMonitor: { created: number; active: number; maxActive: number; terminated: number; executions: Array<{ source: string; mode: string }> } }).demoWorkerMonitor); }
async function learningRecords(page: Page) {
  return page.evaluate(async () => {
    const records: Record<string, unknown> = {};
    for (const info of await indexedDB.databases()) {
      if (!info.name?.startsWith("beginner-coding")) continue;
      const db = await new Promise<IDBDatabase>((resolve, reject) => { const q = indexedDB.open(info.name!); q.onsuccess = () => resolve(q.result); q.onerror = () => reject(q.error); });
      for (const store of Array.from(db.objectStoreNames)) {
        const values = await new Promise<unknown[]>((resolve, reject) => { const tx = db.transaction(store, "readonly"), q = tx.objectStore(store).getAll(); q.onsuccess = () => resolve(q.result); q.onerror = () => reject(q.error); });
        if (values.length) records[`${info.name}:${store}`] = values;
      }
      db.close();
    }
    return records;
  });
}

test("READ has authored forward/reverse keyboard mappings and stages without loading Python", async ({ page }) => {
  await instrument(page); const requests: string[] = []; page.on("request", r => requests.push(r.url()));
  await page.goto("/");
  await expect(page.getByTestId("programming-demo")).toHaveAttribute("data-stage", "READ");
  await expect(page.getByText("The temperature readings are 18, 21 and 19.", { exact: false })).toBeVisible();
  await page.getByRole("link", { name: "See how it works", exact: true }).press("Enter");
  await expect(page.getByTestId("programming-demo")).toBeFocused();
  const phrase = page.getByRole("button", { name: "every reading", exact: true });
  await phrase.focus(); await expect(phrase).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator('[data-demo-card="loop"]')).toHaveAttribute("data-linked", "true");
  await page.getByRole("button", { name: "Show meaning of output line", exact: true }).press("Enter");
  await expect(page.getByRole("button", { name: "print each reading", exact: true })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("tab", { name: "READ", exact: true }).focus(); await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tab", { name: "ARRANGE", exact: true })).toBeFocused();
  await expect(page.getByRole("tab", { name: "ARRANGE", exact: true })).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("End"); await expect(page.getByRole("tab", { name: "UNDERSTAND", exact: true })).toBeFocused();
  await page.keyboard.press("Home"); await expect(page.getByRole("tab", { name: "READ", exact: true })).toBeFocused();
  expect((await monitor(page)).created).toBe(0);
  expect(requests.some(url => /pyodide|python.worker|vendor\/monaco/.test(url))).toBe(false);
});

test("ARRANGE permits keyboard order/depth experimentation and Reset restores only the demo", async ({ page }) => {
  await page.goto("/"); const before = await learningRecords(page); await stage(page, "ARRANGE");
  expect(await page.locator("[data-demo-card]").evaluateAll(nodes => nodes.map(n => n.getAttribute("data-demo-card")))).toEqual(["output", "collection", "loop"]);
  await page.getByRole("button", { name: "Move down output", exact: true }).press("Enter");
  await page.getByRole("button", { name: "Move up output", exact: true }).press("Enter");
  await page.getByRole("button", { name: "Indent collection", exact: true }).press("Enter");
  await expect(page.locator('[data-demo-card="collection"]')).toHaveAttribute("data-depth", "1");
  await page.getByRole("button", { name: "Outdent collection", exact: true }).press("Enter");
  await expect(page.locator('[data-demo-card="collection"]')).toHaveAttribute("data-depth", "0");
  await page.getByRole("button", { name: "Reset demo", exact: true }).press("Enter");
  await expect(page.getByTestId("programming-demo")).toHaveAttribute("data-stage", "READ");
  await stage(page, "ARRANGE"); expect(await page.locator("[data-demo-card]").evaluateAll(nodes => nodes.map(n => [n.getAttribute("data-demo-card"), n.getAttribute("data-depth")]))).toEqual([["output", "0"], ["collection", "0"], ["loop", "0"]]);
  expect(await learningRecords(page)).toEqual(before);
});

test("real Pyodide trace drives line, changing variables and stdout; replay/restart never rerun", async ({ page }) => {
  await instrument(page); const requests: string[] = []; page.on("request", r => requests.push(r.url()));
  await page.goto("/"); await arrange(page); expect((await monitor(page)).created).toBe(0); await run(page);
  await expect(page.getByTestId("demo-position")).toBeVisible();
  expect(requests.some(url => /pyodide.asm.wasm/.test(url))).toBe(true);
  expect((await monitor(page)).executions).toEqual([{ source: "readings = [18, 21, 19]\nfor reading in readings:\n    print(reading)\n", mode: "trace" }]);
  await expect(page.getByTestId("demo-value-reading")).toHaveText("Not created yet");
  const next = page.getByRole("button", { name: "Next", exact: true });
  for (let i = 0; i < 20 && await page.getByTestId("demo-value-reading").innerText() !== "21"; i++) await next.press("Enter");
  await expect(page.getByTestId("demo-value-reading")).toHaveText("21");
  await expect(page.getByTestId("demo-output")).toHaveText("18\n");
  await expect(next).toBeFocused();
  await expect(page.locator('[data-current="true"]')).toContainText("Current recorded line");
  const position = await page.getByTestId("demo-position").innerText();
  await page.getByRole("button", { name: "Previous", exact: true }).press("Enter");
  await expect(page.getByTestId("demo-position")).not.toHaveText(position);
  await page.getByRole("button", { name: "Restart", exact: true }).press("Enter");
  await expect(page.getByTestId("demo-position")).toContainText("Recorded step 1 of");
  for (let i = 0; i < 20 && await next.isEnabled(); i++) await next.press("Enter");
  await expect(page.getByTestId("demo-output")).toHaveText("18\n21\n19\n");
  expect((await monitor(page)).created).toBe(1);
  await stage(page, "UNDERSTAND"); await expect(page.getByLabel("Problem to result")).toContainText("18\n21\n19");
  await stage(page, "READ"); await stage(page, "RUN"); await expect(page.getByTestId("demo-output")).toHaveText("18\n21\n19\n");
});

test("invalid indentation yields a real Python error and manual repair allows real execution", async ({ page }) => {
  await page.goto("/"); await arrange(page, false); await run(page);
  await expect(page.getByTestId("demo-error")).toContainText("IndentationError");
  await stage(page, "ARRANGE"); await expect(page.locator('[data-demo-card="output"]')).toHaveAttribute("data-depth", "0");
  await page.getByRole("button", { name: "Indent output", exact: true }).press("Enter"); await run(page);
  await expect(page.getByTestId("demo-error")).toHaveCount(0);
  const next = page.getByRole("button", { name: "Next", exact: true }); for (let i = 0; i < 20 && await next.isEnabled(); i++) await next.press("Enter");
  await expect(page.getByTestId("demo-output")).toHaveText("18\n21\n19\n");
});

test("demo leaves no records or assistance; Quick Practice intro starts a clean real session", async ({ page }) => {
  await page.goto("/"); await expect(page.getByTestId("cloud-save-status")).toBeVisible(); const before = await learningRecords(page);
  await arrange(page); await run(page); await page.getByRole("button", { name: "Next", exact: true }).press("Enter");
  await stage(page, "UNDERSTAND"); expect(await learningRecords(page)).toEqual(before);
  await page.getByTestId("programming-demo").getByRole("link", { name: "Start Quick Practice", exact: true }).press("Enter");
  await expect(page).toHaveURL(/\/practice$/); expect(await learningRecords(page)).toEqual(before);
  await page.getByRole("link", { name: "Start practice", exact: true }).press("Enter");
  await expect(page.getByTestId("session-progress")).toHaveText("Task 1 of 13");
  await expect(page.getByTestId("session-save")).toHaveText("Saved on this device.");
  const records = await learningRecords(page); const all = JSON.stringify(records);
  expect(all).not.toContain("demo"); expect(all).not.toContain("next_step_applied"); expect(all).not.toContain("hint_opened");
  const sessionRecords = Object.values(records).flat().filter(v => !!v && typeof v === "object" && "plan" in v && "tasks" in v && "events" in v) as Array<{ events: Array<{ type: string }>; tasks: Array<{ status: string }> }>;
  expect(sessionRecords).toHaveLength(1); expect(sessionRecords[0].events.map(e => e.type)).toEqual(["session_started", "interaction_started"]);
  expect(sessionRecords[0].tasks.some(t => t.status === "finished")).toBe(false);
});

test("Stop, Reset, repeated Run and leaving the homepage clean up each dedicated worker", async ({ page }) => {
  await instrument(page); await page.route("**/vendor/pyodide/pyodide.asm.wasm", async route => { await new Promise(r => setTimeout(r, 800)); await route.continue().catch(() => {}); });
  await page.goto("/"); await arrange(page); await stage(page, "RUN");
  await page.getByRole("button", { name: "Run Python", exact: true }).press("Enter"); await expect(page.getByTestId("demo-runtime")).toContainText("Loading Python");
  await page.getByRole("button", { name: "Stop Python", exact: true }).press("Enter"); expect((await monitor(page)).active).toBe(0);
  await page.getByRole("button", { name: "Run Python", exact: true }).press("Enter"); await page.getByRole("button", { name: "Reset demo", exact: true }).press("Enter"); expect((await monitor(page)).active).toBe(0);
  await arrange(page); await run(page); expect((await monitor(page)).active).toBe(0);
  await page.getByRole("button", { name: "Run again", exact: true }).press("Enter"); await expect(page.getByTestId("demo-runtime")).toContainText("Loading Python");
  await page.getByRole("link", { name: "Start Quick Practice", exact: true }).press("Enter"); await expect(page).toHaveURL(/\/practice$/);
  const m = await monitor(page); expect(m.active).toBe(0); expect(m.maxActive).toBe(1); expect(m.created).toBe(m.terminated);
});

test("all stages reflow at five widths and enlarged text without horizontal overflow", async ({ page }) => {
  await page.goto("/");
  for (const width of [1440, 960, 800, 720, 600]) {
    await page.setViewportSize({ width, height: 1000 });
    for (const s of ["READ", "ARRANGE", "RUN", "UNDERSTAND"] as const) {
      await stage(page, s); expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
      const bounds = await page.getByTestId("programming-demo").locator("button").evaluateAll(nodes => nodes.map(n => n.getBoundingClientRect()).filter(r => r.width).map(r => ({ left: r.left, right: r.right })));
      expect(bounds.every(r => r.left >= 0 && r.right <= width + 1)).toBe(true);
    }
  }
  await page.evaluate(() => { document.documentElement.style.fontSize = "24px"; });
  for (const s of ["READ", "ARRANGE", "RUN", "UNDERSTAND"] as const) { await stage(page, s); expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true); }
  await stage(page, "ARRANGE"); await page.screenshot({ path: "test-results/interactive-homepage-narrow.png", fullPage: true });
  await page.setViewportSize({ width: 1440, height: 1000 }); await page.evaluate(() => { document.documentElement.style.fontSize = ""; }); await stage(page, "READ"); await page.screenshot({ path: "test-results/interactive-homepage-desktop.png", fullPage: true });
});

test("reduced motion retains paused real capture, manual navigation and focus during Play", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" }); await page.goto("/"); await arrange(page); await run(page);
  await expect(page.getByTestId("demo-position")).toContainText("Recorded step 1 of");
  const play = page.getByRole("button", { name: "Play", exact: true }); await play.press("Enter");
  await expect(page.getByRole("button", { name: "Pause", exact: true })).toBeFocused();
  await expect(page.getByTestId("demo-position")).not.toContainText("Recorded step 1 of");
  await page.getByRole("button", { name: "Pause", exact: true }).press("Enter");
  await expect(page.getByTestId("demo-position")).toContainText("Recorded step");
  await page.getByRole("button", { name: "Next", exact: true }).press("Enter");
  await expect(page.getByRole("button", { name: "Next", exact: true })).toBeFocused();
});
