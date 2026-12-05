import { MAX_MODULE_FILES, MODULE_FILE_NAME, PROTOCOL_VERSION, type ExecutionMode, type ModuleFile, type RuntimeState, type WorkerRequest, type WorkerResponse } from "../../lib/contracts/runtime";
import { INITIALISATION_TIMEOUT_MS, RUNTIME_LIMITS } from "./limits";

export interface WorkerPort {
  onmessage: ((event: MessageEvent<WorkerResponse>) => void) | null;
  onerror: ((event: ErrorEvent) => void) | null;
  postMessage(message: WorkerRequest): void;
  terminate(): void;
}
export const initialRuntimeState: RuntimeState = { status: "idle", runId: null, result: null, message: "Ready to load Python on your first Run." };

/** Owns lifecycle and wall-clock cancellation outside the Python worker. */
export class PythonWorkerClient {
  private worker: WorkerPort | null = null;
  private generation = 0;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private state: RuntimeState = initialRuntimeState;

  constructor(private readonly publish: (state: RuntimeState) => void,
    private readonly createWorker: () => WorkerPort = () => new Worker("/workers/python.worker.js", { type: "module" })) {}

  private release() {
    clearTimeout(this.timer);
    this.timer = undefined;
    this.generation++;
    if (this.worker) {
      this.worker.onmessage = null;
      this.worker.onerror = null;
      this.worker.terminate();
      this.worker = null;
    }
  }

  private update(next: RuntimeState) { this.state = next; this.publish(next); }

  run(source: string, mode: ExecutionMode = "run", files: readonly ModuleFile[] = []) {
    // A second Run cannot silently replace active work.
    if (this.worker) return;
    if (files.length > MAX_MODULE_FILES || files.some((f) => !MODULE_FILE_NAME.test(f.name) || f.name === "main.py")) {
      this.update({ status: "failed", runId: null, result: null, message: "These files cannot be run together. Use at most four extra .py files with simple names." });
      return;
    }
    // The source limit covers every file together.
    if (new TextEncoder().encode(source + files.map((f) => f.source).join("")).length > RUNTIME_LIMITS.sourceBytes) {
      this.update({ status: "failed", runId: null, result: null, message: "Source exceeds the 50 KiB limit. Shorten the program and try again." });
      return;
    }
    const runId = crypto.randomUUID();
    const requestId = crypto.randomUUID();
    this.update({ status: "loading", runId, result: null, message: "Loading Python. You can keep editing or press Stop." });
    try { this.worker = this.createWorker(); } catch {
      this.update({ status: "failed", runId, result: null, message: "Python worker could not start. Try Run again." }); return;
    }
    const worker = this.worker;
    const generation = this.generation;
    const fail = (message: string, status: "failed" | "timeout" = "failed") => {
      this.release(); this.update({ status, runId, result: null, message });
    };
    this.timer = setTimeout(() => fail("Python could not finish loading. Check the connection and try Run again."), INITIALISATION_TIMEOUT_MS);
    worker.onerror = () => { if (generation === this.generation) fail("Python worker failed. Try Run again."); };
    worker.onmessage = ({ data }) => {
      if (generation !== this.generation || data.v !== PROTOCOL_VERSION || data.requestId !== requestId) return;
      if (data.type === "ready") {
        if (this.state.status !== "loading") return;
        clearTimeout(this.timer);
        this.update({ status: "running", runId, result: null, message: "Running the captured source in Python." });
        this.timer = setTimeout(() => fail("Program ran too long (5 seconds). The worker was terminated; you can Run again.", "timeout"), RUNTIME_LIMITS.timeoutMs);
        worker.postMessage({ v: 1, type: "execute", requestId, runId, source, mode, limits: { ...RUNTIME_LIMITS }, ...(files.length ? { files: files.map((f) => ({ ...f })) } : {}) });
      } else if (data.type === "error") {
        if (data.runId && data.runId !== runId) return;
        fail(data.category === "initialisation" ? "Python failed to load. Check the connection and try Run again." : "Python worker failed. Try Run again.");
      } else if (data.runId === runId && this.state.status === "running") {
        this.release();
        this.update({ status: data.result.status, runId, result: data.result,
          message: data.result.status === "finished" ? "Run finished." : data.result.status === "output_limit" ? "Output limit reached (64 KiB). Shorten the output and try again." : "Python reported an error. Inspect the original error below." });
      }
    };
    worker.postMessage({ v: 1, type: "initialise", requestId });
  }

  stop() {
    if (!this.worker) return;
    this.release();
    this.update({ ...this.state, status: "stopped", result: null, message: "Stopped. The active worker was terminated. Run starts a clean Python worker." });
  }
  dispose() { this.release(); }
}
