import { afterEach, describe, expect, it, vi } from "vitest";
import { PythonWorkerClient, type WorkerPort } from "../../features/runtime/worker-client";
import type { RuntimeState, WorkerRequest, WorkerResponse } from "../../lib/contracts/runtime";

class FakeWorker implements WorkerPort {
  onmessage: WorkerPort["onmessage"] = null;
  onerror: WorkerPort["onerror"] = null;
  sent: WorkerRequest[] = [];
  terminate = vi.fn();
  postMessage(message: WorkerRequest) { this.sent.push(message); }
  ready() { this.onmessage?.({ data: { v: 1, type: "ready", requestId: this.sent[0].requestId } } as MessageEvent<WorkerResponse>); }
}
function setup() {
  vi.useFakeTimers();
  const workers: FakeWorker[] = [];
  const states: RuntimeState[] = [];
  const client = new PythonWorkerClient((state) => states.push(state), () => { const worker = new FakeWorker(); workers.push(worker); return worker; });
  return { client, workers, states };
}
afterEach(() => vi.useRealTimers());
describe("worker ownership and cancellation", () => {
  it("starts execution timeout only after readiness and terminates externally", () => {
    const { client, workers, states } = setup(); client.run("while True: pass");
    vi.advanceTimersByTime(10_000); expect(states.at(-1)?.status).toBe("loading");
    workers[0].ready(); vi.advanceTimersByTime(5000);
    expect(workers[0].terminate).toHaveBeenCalledOnce(); expect(states.at(-1)?.status).toBe("timeout");
  });
  it("Stop during execution allows a clean worker and ignores captured stale callbacks", () => {
    const { client, workers, states } = setup(); client.run("old source"); workers[0].ready();
    const oldCallback = workers[0].onmessage!;
    const oldRequest = workers[0].sent[1];
    client.stop(); client.stop(); client.run("new source");
    expect(workers).toHaveLength(2); expect(workers[0].terminate).toHaveBeenCalledOnce();
    oldCallback({ data: { v: 1, type: "error", requestId: oldRequest.requestId, category: "worker", message: "old failure" } } as MessageEvent<WorkerResponse>);
    expect(states.at(-1)?.status).toBe("loading"); client.dispose();
  });
  it("Stop during loading terminates without waiting for readiness", () => {
    const { client, workers, states } = setup(); client.run("print(1)"); client.stop();
    expect(workers[0].terminate).toHaveBeenCalledOnce(); expect(states.at(-1)?.status).toBe("stopped");
    vi.advanceTimersByTime(60_000); expect(states.at(-1)?.status).toBe("stopped");
  });
  it("does not create simultaneous workers", () => {
    const { client, workers } = setup(); client.run("print(1)"); client.run("print(2)");
    expect(workers).toHaveLength(1); client.dispose();
  });
  it("rejects oversized UTF-8 source before worker creation", () => {
    const { client, workers, states } = setup(); client.run("🌏".repeat(13_000));
    expect(workers).toHaveLength(0); expect(states.at(-1)?.status).toBe("failed");
  });
  it("reports loading failure and permits retry", () => {
    const { client, workers, states } = setup(); client.run("print(1)"); vi.advanceTimersByTime(60_000);
    expect(states.at(-1)?.status).toBe("failed"); client.run("print(1)"); expect(workers).toHaveLength(2); client.dispose();
  });
  it("rejects messages belonging to another request", () => {
    const { client, workers, states } = setup(); client.run("print(1)");
    workers[0].onmessage?.({ data: { v: 1, type: "ready", requestId: "wrong" } } as MessageEvent<WorkerResponse>);
    expect(states.at(-1)?.status).toBe("loading"); expect(workers[0].sent).toHaveLength(1); client.dispose();
  });
});
