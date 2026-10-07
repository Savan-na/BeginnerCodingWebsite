import { expect, test, type Page } from "@playwright/test";

async function editSource(page: Page, source: string) {
  if (source.includes("\n")) {
    // Load exact multiline fixtures through Monaco's edit API: keyboard text
    // insertion can apply auto-indent. Single-line edits still prove keyboard input.
    await page.evaluate(async (text) => {
      const url = "/vendor/monaco/editor.js";
      const monaco = await import(url) as typeof import("monaco-editor");
      const editor = monaco.editor.getEditors()[0];
      editor.pushUndoStop();
      editor.executeEdits("browser-fixture", [{ range: editor.getModel()!.getFullModelRange(), text }]);
      editor.pushUndoStop();
    }, source);
  } else {
    const editor = page.getByRole("textbox", { name: "Python source" });
    await editor.focus();
    await editor.press("ControlOrMeta+A");
    await page.keyboard.insertText(source);
  }
  expect(await page.evaluate(async () => {
    const url = "/vendor/monaco/editor.js";
    const monaco = await import(url) as typeof import("monaco-editor");
    return monaco.editor.getModels()[0].getValue();
  })).toBe(source);
}
async function run(page: Page, status = "finished") {
  await page.getByRole("button", { name: "Run", exact: true }).click();
  await expect(page.getByTestId("runtime-state")).not.toHaveText(/^(idle|loading|running)$/);
  expect(await page.getByTestId("runtime-state").textContent(), await page.locator("main").innerText()).toBe(status);
}
test.beforeEach(async ({ page }) => {
  await page.goto("/inspect/infrastructure");
  await expect(page.getByText("Monaco ready · Python")).toBeVisible();
  await expect(page.getByTestId("parser-status")).toHaveText("Python syntax tree available");
});

test("module worker initializes under production asset and CSP settings", async ({ page }) => {
  const response = await page.evaluate(() => new Promise((resolve) => {
    const worker = new Worker("/workers/python.worker.js", { type: "module" });
    const timer = setTimeout(() => { worker.terminate(); resolve({ type: "timeout" }); }, 20000);
    worker.onmessage = ({ data }) => { clearTimeout(timer); worker.terminate(); resolve(data); };
    worker.onerror = (error) => { clearTimeout(timer); worker.terminate(); resolve({ type: "browser-error", message: error.message }); };
    worker.postMessage({ v: 1, type: "initialise", requestId: "smoke-initialisation" });
  }));
  expect(response).toEqual({ v: 1, type: "ready", requestId: "smoke-initialisation" });
});

test("dedicated worker executes Python through the typed protocol", async ({ page }) => {
  const response = await page.evaluate(() => new Promise((resolve) => {
    const worker = new Worker("/workers/python.worker.js", { type: "module" });
    const timer = setTimeout(() => { worker.terminate(); resolve({ type: "timeout" }); }, 20000);
    worker.onmessage = ({ data }) => {
      if (data.type === "ready") {
        worker.postMessage({ v: 1, type: "execute", requestId: "smoke-execution", runId: "run-1",
          source: "print(2 + 3)", mode: "run", limits: { timeoutMs: 5000, outputBytes: 65536, sourceBytes: 51200, traceEvents: 10000, valueDepth: 2 } });
      } else { clearTimeout(timer); worker.terminate(); resolve(data); }
    };
    worker.onerror = (error) => { clearTimeout(timer); worker.terminate(); resolve({ type: "browser-error", message: error.message }); };
    worker.postMessage({ v: 1, type: "initialise", requestId: "smoke-execution" });
  }));
  expect(response).toMatchObject({ v: 1, type: "result", runId: "run-1", result: { status: "finished", stdout: "5\n", error: null } });
});

test("real Monaco edits/undo and browser Tree-sitter partial trees", async ({ page }) => {
  await expect(page.locator(".monaco-editor")).toBeVisible();
  const model = await page.evaluate(async () => {
    const url = "/vendor/monaco/editor.js";
    const monaco = await import(url) as typeof import("monaco-editor");
    const model = monaco.editor.getModels()[0];
    return { source: model.getValue(), language: model.getLanguageId(), hasOverlay: model.getAllDecorations().some((item) => item.options.className === "source-orientation") };
  });
  expect(model).toEqual({ source: 'message = "Python is ready"\nprint(message)\n', language: "python", hasOverlay: true });
  await page.getByText("Inspect syntax tree", { exact: true }).click();
  await expect(page.getByTestId("syntax-tree")).toContainText("assignment");
  await editSource(page, "result = a +");
  await expect(page.getByTestId("parser-status")).toContainText("Partial syntax tree");
  await expect(page.getByTestId("syntax-tree")).toContainText("ERROR");
  await editSource(page, 'print("edited")\n');
  await expect(page.getByTestId("parser-status")).toHaveText("Python syntax tree available");
  await run(page);
  await expect(page.getByTestId("stdout")).toHaveText("edited\n");
  await page.evaluate(async () => {
    const url = "/vendor/monaco/editor.js";
    const monaco = await import(url) as typeof import("monaco-editor");
    const editor = monaco.editor.getEditors()[0];
    editor.pushUndoStop();
    editor.executeEdits("infrastructure-atomic-edit-proof", [{ range: new monaco.Range(1, 1, 1, 1), text: "number = 3\n" }]);
    editor.pushUndoStop();
  });
  await page.getByRole("textbox", { name: "Python source" }).press("ControlOrMeta+Z");
  expect(await page.evaluate(async () => {
    const url = "/vendor/monaco/editor.js";
    const monaco = await import(url) as typeof import("monaco-editor");
    return monaco.editor.getModels()[0].getValue();
  })).toBe('print("edited")\n');
  await page.screenshot({ path: "test-results/infrastructure-preview.png", fullPage: true });
});

test("Python stdout/stderr preserve Unicode and partial lines with no external requests", async ({ page }) => {
  const remoteRequests: string[] = [];
  page.on("request", (request) => { if (!request.url().startsWith("http://127.0.0.1:3100/")) remoteRequests.push(request.url()); });
  await editSource(page, 'import sys\nprint("Hello 🌏", end="")\nsys.stderr.write("diagnostic")');
  await run(page);
  await expect(page.getByTestId("stdout")).toHaveText("Hello 🌏");
  await expect(page.getByTestId("stderr")).toHaveText("diagnostic");
  expect(remoteRequests).toEqual([]);
});

for (const [code, error] of [["print(missing_name)", "NameError"], ["result = 1 +", "SyntaxError"], ["    print(1)", "IndentationError"]]) {
  test(`preserves Python ${error}`, async ({ page }) => {
    await editSource(page, code); await run(page, "failed");
    await expect(page.getByTestId("python-error")).toContainText(error);
  });
}

test("infinite loop leaves Monaco responsive; Stop terminates and next Run is clean", async ({ page }) => {
  const runtimeWorkers: import("@playwright/test").Worker[] = [];
  const closedWorkers = new Set<import("@playwright/test").Worker>();
  page.on("worker", (worker) => {
    if (!worker.url().endsWith("/workers/python.worker.js")) return;
    runtimeWorkers.push(worker);
    worker.on("close", () => closedWorkers.add(worker));
  });
  await editSource(page, "while True:\n    pass");
  await page.getByRole("button", { name: "Run", exact: true }).click();
  await expect(page.getByTestId("runtime-state")).toHaveText("running");
  await editSource(page, 'print("restarted")');
  await expect(page.getByTestId("parser-status")).toHaveText("Python syntax tree available");
  await page.getByRole("button", { name: "Stop", exact: true }).click();
  await expect(page.getByTestId("runtime-state")).toHaveText("stopped");
  expect(runtimeWorkers).toHaveLength(1);
  await expect.poll(() => closedWorkers.has(runtimeWorkers[0])).toBe(true);
  await expect(page.getByRole("button", { name: "Stop", exact: true })).toBeDisabled();
  await run(page); await expect(page.getByTestId("stdout")).toHaveText("restarted\n");
  expect(runtimeWorkers).toHaveLength(2);
  expect(runtimeWorkers[1]).not.toBe(runtimeWorkers[0]);
});

async function installWorkerProbe(page: Page) {
  await page.addInitScript(() => {
    const NativeWorker = window.Worker;
    const descriptor = Object.getOwnPropertyDescriptor(NativeWorker.prototype, "onmessage")!;
    type Probe = { callback?: (event: MessageEvent) => void; requestId?: string; runId?: string; terminated: boolean };
    const probes: Probe[] = [];
    Object.defineProperty(window, "__runtimeProbes", { value: probes });
    window.Worker = class extends NativeWorker {
      constructor(url: string | URL, options?: WorkerOptions) {
        super(url, options);
        if (!String(url).endsWith("/workers/python.worker.js")) return;
        const probe: Probe = { terminated: false }; probes.push(probe);
        Object.defineProperty(this, "onmessage", {
          get: () => descriptor.get!.call(this),
          set: (callback) => { if (callback) probe.callback = callback; descriptor.set!.call(this, callback); },
        });
        const post = this.postMessage.bind(this);
        this.postMessage = (message: { requestId?: string; runId?: string }) => {
          probe.requestId = message.requestId;
          if (message.runId) probe.runId = message.runId;
          post(message);
        };
        const terminate = this.terminate.bind(this);
        this.terminate = () => { probe.terminated = true; terminate(); };
      }
    };
  });
  await page.reload();
  await expect(page.getByText("Monaco ready · Python")).toBeVisible();
}

test("queued callbacks from a terminated worker cannot overwrite a subsequent browser run", async ({ page }) => {
  await installWorkerProbe(page);
  await editSource(page, "while True:\n    pass");
  await page.getByRole("button", { name: "Run", exact: true }).click();
  await expect(page.getByTestId("runtime-state")).toHaveText("running");
  await page.getByRole("button", { name: "Stop", exact: true }).click();
  await editSource(page, 'print("current run")');
  await run(page);
  const evidence = await page.evaluate(() => {
    const probes = (window as unknown as { __runtimeProbes: Array<{ callback: (event: MessageEvent) => void; requestId: string; runId: string; terminated: boolean }> }).__runtimeProbes;
    const old = probes[0];
    // Emulate a callback already queued before termination. The worker itself
    // was real and is stopped; this deterministically tests the race guard.
    old.callback(new MessageEvent("message", { data: { v: 1, type: "error", requestId: old.requestId, runId: old.runId, category: "worker", message: "stale failure" } }));
    return { workersCreated: probes.length, firstTerminated: old.terminated };
  });
  expect(evidence).toEqual({ workersCreated: 2, firstTerminated: true });
  await expect(page.getByTestId("runtime-state")).toHaveText("finished");
  await expect(page.getByTestId("stdout")).toHaveText("current run\n");
});

test("external timeout recovers and separate runs have fresh interpreter state", async ({ page }) => {
  await editSource(page, "while True:\n    pass"); await run(page, "timeout");
  await editSource(page, "leaked = 42\nimport builtins\nbuiltins.leaked_builtin = 7\nprint(leaked)"); await run(page);
  await editSource(page, 'import builtins\nprint("leaked" in globals(), hasattr(builtins, "leaked_builtin"))'); await run(page);
  await expect(page.getByTestId("stdout")).toHaveText("False False\n");
});

test("combined output is capped and recovery works", async ({ page }) => {
  await editSource(page, 'import sys\nsys.stderr.write("a" * 40000)\nprint("b" * 40000)'); await run(page, "output_limit");
  const stdout = await page.getByTestId("stdout").textContent();
  const stderr = await page.getByTestId("stderr").textContent();
  expect(Buffer.byteLength(stdout! + stderr!, "utf8")).toBeLessThanOrEqual(65536);
  await editSource(page, 'print("ok")'); await run(page);
  await expect(page.getByTestId("stdout")).toHaveText("ok\n");
});

test("trace is actual execution with pre-line variables, call/return, exception and bounded capture", async ({ page }) => {
  await editSource(page, 'value = None\ndef double(n):\n    return n * 2\nvalue = double(3)\nraise ValueError("trace error")');
  await page.getByRole("button", { name: "Capture trace" }).click();
  await expect(page.getByTestId("runtime-state")).toHaveText("failed");
  const events = JSON.parse((await page.getByTestId("trace").textContent())!);
  expect(events.find((event: { event: string; line: number }) => event.event === "line" && event.line === 1).locals).not.toHaveProperty("value");
  expect(events.find((event: { event: string; line: number }) => event.event === "line" && event.line === 2).locals.value.display).toBe("None");
  expect(events.map((event: { event: string }) => event.event)).toEqual(expect.arrayContaining(["call", "return", "exception"]));
  await editSource(page, "for i in range(12000):\n    value = i");
  await page.getByRole("button", { name: "Capture trace" }).click();
  await expect(page.getByTestId("runtime-state")).toHaveText("finished");
  await expect(page.getByText("Execution trace · 10000 events · truncated", { exact: true })).toBeVisible();
});

test("runtime loading failure is visible and retryable", async ({ page }) => {
  await installWorkerProbe(page);
  const runtimeWorkers: import("@playwright/test").Worker[] = [];
  const closedWorkers = new Set<import("@playwright/test").Worker>();
  page.on("worker", (worker) => {
    if (!worker.url().endsWith("/workers/python.worker.js")) return;
    runtimeWorkers.push(worker);
    worker.on("close", () => closedWorkers.add(worker));
  });
  let abortedRequests = 0;
  await page.route("**/vendor/pyodide/pyodide.asm.wasm", (route) => {
    abortedRequests++;
    return route.abort();
  });
  await page.getByRole("button", { name: "Run", exact: true }).click();
  // An aborted Wasm fetch can leave Pyodide's initialisation promise pending.
  // Exercise the real 60-second outer deadline, not a shorter assertion timeout.
  await expect(page.getByTestId("runtime-state")).toHaveText("failed", { timeout: 70_000 });
  await expect(page.getByText(/Python (failed to load|could not finish loading)\. Check the connection and try Run again\./)).toBeVisible();
  expect(abortedRequests).toBeGreaterThan(0);
  expect(runtimeWorkers).toHaveLength(1);
  await expect.poll(() => closedWorkers.has(runtimeWorkers[0])).toBe(true);
  await page.unroute("**/vendor/pyodide/pyodide.asm.wasm");
  await run(page); await expect(page.getByTestId("stdout")).toHaveText("Python is ready\n");
  expect(runtimeWorkers).toHaveLength(2);
  expect(runtimeWorkers[1]).not.toBe(runtimeWorkers[0]);
  const terminated = await page.evaluate(() => {
    const old = (window as unknown as { __runtimeProbes: Array<{ callback: (event: MessageEvent) => void; requestId: string; terminated: boolean }> }).__runtimeProbes[0];
    // Deterministically inject callbacks queued by the failed initialization.
    for (const data of [
      { v: 1, type: "ready", requestId: old.requestId },
      { v: 1, type: "error", requestId: old.requestId, category: "initialisation", message: "late loading failure" },
    ]) old.callback(new MessageEvent("message", { data }));
    return old.terminated;
  });
  expect(terminated).toBe(true);
  await expect(page.getByTestId("runtime-state")).toHaveText("finished");
  await expect(page.getByTestId("stdout")).toHaveText("Python is ready\n");
});
