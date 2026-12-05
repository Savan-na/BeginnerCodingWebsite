import type { PyodideInterface } from "pyodide";
import type { ExecutionResult, WorkerRequest, WorkerResponse } from "../lib/contracts/runtime";
import harness from "./execute.py";

const scope = self as unknown as DedicatedWorkerGlobalScope;
let python: PyodideInterface | undefined;
let busy = false;
const send = (message: WorkerResponse) => scope.postMessage(message);

scope.onmessage = async ({ data }: MessageEvent<WorkerRequest>) => {
  if (data.v !== 1 || busy) return;
  busy = true;
  try {
    if (data.type === "initialise") {
      const runtimeUrl = "/vendor/pyodide/pyodide.mjs";
      const { loadPyodide } = await import(/* webpackIgnore: true */ runtimeUrl) as typeof import("pyodide");
      python = await loadPyodide({ indexURL: new URL("/vendor/pyodide/", scope.location.href).href });
      send({ v: 1, type: "ready", requestId: data.requestId });
    } else {
      if (!python) throw new Error("Runtime is not ready");
      python.globals.set("_request_json", JSON.stringify({ source: data.source, mode: data.mode, limits: data.limits, files: data.files ?? [] }));
      // compile() inside the harness preserves learner whitespace and uses a
      // separate student namespace. No package loader or server runner is used.
      const payload = await python.runPythonAsync(harness, { filename: "<harness>" }) as string;
      const result: ExecutionResult = { ...JSON.parse(payload), runId: data.runId, source: data.source, mode: data.mode };
      send({ v: 1, type: "result", requestId: data.requestId, runId: data.runId, result });
    }
  } catch (error) {
    send({ v: 1, type: "error", requestId: data.requestId,
      runId: data.type === "execute" ? data.runId : undefined,
      category: data.type === "initialise" ? "initialisation" : "worker",
      message: error instanceof Error ? error.message : "Worker failure" });
  } finally { busy = false; }
};
