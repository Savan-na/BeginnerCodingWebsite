import { describe, expect, it, vi, afterEach } from "vitest";
import { readFileSync } from "node:fs";
import { homepageExample } from "../../features/homepage/example";
import { demoFrame, mappedCards, mappedPhrase, stageAt } from "../../lib/homepage/demo";
import { changeArrangement, generateSource } from "../../lib/content/code-arrange";
import { CodeArrangeSession } from "../../features/interactions/code-arrange-session";
import type { WorkerPort } from "../../features/runtime/worker-client";
import type { ExecutionResult, WorkerRequest, WorkerResponse } from "../../lib/contracts/runtime";

const example = homepageExample(), d = example.arrangement;
const correct = () => d.cards.map(c => ({ id: c.id, depth: c.depth }));
class Port implements WorkerPort {
  onmessage: WorkerPort["onmessage"] = null; onerror: WorkerPort["onerror"] = null; sent: WorkerRequest[] = []; terminated = false;
  postMessage(m: WorkerRequest) { this.sent.push(m); } terminate() { this.terminated = true; }
  ready() { this.onmessage?.({ data: { v: 1, type: "ready", requestId: this.sent[0].requestId } } as MessageEvent<WorkerResponse>); }
  result() {
    const m = this.sent[1]; if (m.type !== "execute") throw Error("No execution request");
    // Typed protocol fixture only: actual Python/trace values are verified in production browsers.
    const result: ExecutionResult = { runId: m.runId, source: m.source, mode: "trace", status: "finished", error: null, stdout: "18\n", stderr: "", stdoutCaptureVersion: 1, traceTruncated: false,
      trace: [{ event: "line", line: 1, locals: {}, stdoutCodePointEnd: 0 }, { event: "line", line: 3, locals: { reading: { kind: "NoneType", display: "None" } }, stdoutCodePointEnd: 0 }, { event: "return", line: 3, locals: { reading: { kind: "int", display: "18" } }, stdoutCodePointEnd: 3 }] };
    return { v: 1, type: "result", requestId: m.requestId, runId: m.runId, result } as WorkerResponse;
  }
}
afterEach(() => vi.useRealTimers());
const setup = () => { const ports: Port[] = []; const session = new CodeArrangeSession(d, correct(), () => {}, () => { const p = new Port(); ports.push(p); return p; }, false); return { session, ports }; };
describe("homepage frozen content and visual bindings", () => {
  it("reuses the existing versioned three-line temperature example", () => { expect(d.contentId).toBe("temperature_iteration"); expect(d.contentVersion).toBe(1); expect(example.problem.id).toBe(d.contentId); expect(d.cards).toHaveLength(3); expect(example.problem.mappings).toHaveLength(3); });
  for (const card of d.cards) it(`${card.id}: forward and reverse relationships use authored step IDs`, () => { const id = mappedPhrase(example, card.id)!; expect(mappedCards(example, id)).toContain(card.id); expect(example.problem.steps.some(s => s.id === example.cardStepIds[card.id])).toBe(true); });
  it("omits unknown relationships", () => { expect(mappedCards(example, "missing")).toEqual([]); expect(mappedPhrase(example, "missing")).toBeNull(); });
  it("stage navigation wraps both ways and supports arbitrary revisits", () => { expect([-1, 0, 1, 2, 3, 4].map(stageAt)).toEqual(["UNDERSTAND", "READ", "ARRANGE", "RUN", "UNDERSTAND", "READ"]); });
  for (const action of ["up", "down", "indent", "outdent"] as const) it(`uses existing ${action} semantics without mutating authored starting positions`, () => { const before = JSON.stringify(example); const next = changeArrangement(d, d.initial, "output", action); expect(next).not.toBe(d.initial); expect(next.map(c => c.id).sort()).toEqual(d.initial.map(c => c.id).sort()); expect(JSON.stringify(example)).toBe(before); });
  it("preserves deliberately invalid indentation instead of snapping to an answer", () => { const bad = changeArrangement(d, correct(), "output", "outdent"); expect(generateSource(d, bad).source).toBe("readings = [18, 21, 19]\nfor reading in readings:\nprint(reading)\n"); });
});
describe("demo uses the unmodified bounded runtime/replay boundary", () => {
  it("creates no worker until explicit Run", () => { const { session, ports } = setup(); expect(ports).toHaveLength(0); expect(demoFrame(example, correct(), session.state())).toBeNull(); session.dispose(); });
  it("requests the actual generated Python source in trace mode, starting paused", () => { const { session, ports } = setup(); session.play(); ports[0].ready(); expect(ports[0].sent[1]).toMatchObject({ type: "execute", source: generateSource(d, correct()).source, mode: "trace" }); ports[0].onmessage!({ data: ports[0].result() } as MessageEvent<WorkerResponse>); expect(session.state().replay.playing).toBe(false); expect(demoFrame(example, correct(), session.state())?.line?.cardId).toBe("collection"); session.dispose(); });
  it("preserves absent versus None and actual stdout offsets", () => { const { session, ports } = setup(); session.play(); ports[0].ready(); ports[0].onmessage!({ data: ports[0].result() } as MessageEvent<WorkerResponse>); let frame = demoFrame(example, correct(), session.state())!; expect(frame.variables.find(v => v.name === "reading")?.value).toBeNull(); expect(frame.stdout).toBe(""); session.action("next"); frame = demoFrame(example, correct(), session.state())!; expect(frame.variables.find(v => v.name === "reading")?.value?.display).toBe("None"); session.action("next"); expect(demoFrame(example, correct(), session.state())?.stdout).toBe("18\n"); session.dispose(); });
  it("replay and restart never create a second Python execution", () => { const { session, ports } = setup(); session.play(); ports[0].ready(); ports[0].onmessage!({ data: ports[0].result() } as MessageEvent<WorkerResponse>); session.action("next"); session.action("previous"); session.play(); session.action("tick", session.state().replay.trace!.runId); session.action("restart"); expect(session.state().replay.index).toBe(0); expect(ports).toHaveLength(1); session.dispose(); });
  it("reset cancels loading and rejects late callbacks even after the same arrangement returns", () => { const { session, ports } = setup(); session.play(); ports[0].ready(); const callback = ports[0].onmessage!, result = ports[0].result(); session.rearrange(d.initial); session.rearrange(correct()); callback({ data: result } as MessageEvent<WorkerResponse>); expect(ports[0].terminated).toBe(true); expect(demoFrame(example, correct(), session.state())).toBeNull(); session.play(); expect(ports).toHaveLength(2); session.dispose(); });
  it("different source or runtime ID cannot display old state", () => { const { session, ports } = setup(); session.play(); ports[0].ready(); ports[0].onmessage!({ data: ports[0].result() } as MessageEvent<WorkerResponse>); const s = session.state(); expect(demoFrame(example, d.initial, s)).toBeNull(); expect(demoFrame(example, correct(), { ...s, runtime: { ...s.runtime, runId: "different" } })).toBeNull(); session.dispose(); });
  it("Stop/dispose terminate active workers and initialization deadline remains bounded", () => { vi.useFakeTimers(); const { session, ports } = setup(); session.play(); session.stop(); expect(ports[0].terminated).toBe(true); session.play(); vi.advanceTimersByTime(61000); expect(session.state().runtime.status).toBe("failed"); session.play(); session.dispose(); expect(ports).toHaveLength(3); expect(ports.every(p => p.terminated)).toBe(true); });
  it("homepage components do not import persistence, learning events, assessment or assistance policy", () => { for (const name of ["example", "demo-code-cards", "demo-execution", "interactive-programming-explainer"]) { const file = `features/homepage/${name}.${name === "example" ? "ts" : "tsx"}`; const imports = readFileSync(file, "utf8").split("\n").filter(line => line.startsWith("import ")).join("\n"); expect(imports).not.toMatch(/persistence|assessment|evidence|next-step|practice-timer|analytics|hint/); } });
});
