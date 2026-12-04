import { describe, expect, it } from "vitest";
import { foundationVariableMicros } from "../../content/interactions/foundations-variables";
import { loopMicros } from "../../content/interactions/loops";
import { microCopy, microAnswer } from "../../lib/presentation/micro-copy";
import { microGuidance } from "../../features/interactions/task-guidance";
import { evaluateMicro } from "../../lib/content/evaluate-micro";
import { executionStory } from "../../lib/presentation/execution-story";
import type { ExecutionResult, TraceEvent } from "../../lib/contracts/runtime";

const items = [...foundationVariableMicros, ...loopMicros];
describe("frozen-content presentation boundary", () => {
  it("covers all 20 existing items without changing any authored object or answer", () => {
    expect(items).toHaveLength(20);
    const before = structuredClone(items);
    for (const item of items) {
      const copy = microCopy(item)!;
      expect(copy).not.toBeNull();
      expect(copy.knowledge.length).toBeGreaterThan(3);
      expect(copy.scenario.length).toBeGreaterThan(20);
      expect(copy.why).not.toMatch(/Inspect the relevant|Show replacement|No arithmetic is implied/);
      expect(microGuidance(item).instruction).toBe(copy.instruction);
      const response = item.answer.kind === "order" ? item.answer.cardIds : item.answer.expected;
      expect(evaluateMicro(item, response).correct).toBe(true);
      expect(microAnswer(item)).not.toBe("");
    }
    expect(items).toEqual(before);
  });
  it("keeps alternative prerequisite-valid ordering valid", () => {
    const item = items.find(i => i.id === "micro_var_input_process_output")!;
    expect(evaluateMicro(item, ["second", "first", "store", "output"]).correct).toBe(true);
    expect(microAnswer(item)).toContain(" → ");
  });
  it("does not silently apply v1 presentation copy to an unknown item or version", () => {
    expect(microCopy({ ...items[0], id: "unknown" })).toBeNull();
    expect(microCopy({ ...items[0], version: 2 } as unknown as typeof items[0])).toBeNull();
  });
  it("reassignment has a concrete score scenario and exact direct instruction", () => {
    const item = items.find(i => i.id === "micro_py_two_assignments")!;
    expect(microCopy(item)).toMatchObject({ knowledge: "Variable reassignment", instruction: "Read the code and enter the final value of score." });
    expect(microCopy(item)!.scenario).toContain("game");
    expect(microAnswer(item)).toBe("9");
  });
});
const value = (display: string) => ({ kind: "int", display });
function result(trace: TraceEvent[], overrides: Partial<ExecutionResult> = {}): ExecutionResult {
  return { runId: "captured", source: "score = 7\nscore = 9", mode: "trace", status: "finished", stdout: "", stderr: "", error: null, trace, traceTruncated: false, ...overrides };
}
describe("recorded state interpretation", () => {
  it("shows creation then replacement from successive captured states, with final 9", () => {
    const input = result([{ event: "line", line: 1, locals: {} }, { event: "line", line: 2, locals: { score: value("7") } }, { event: "return", line: 2, locals: { score: value("9") } }]);
    const before = structuredClone(input), story = executionStory(input);
    expect(story.rows.map(r => r.changed)).toEqual([[{ name: "score", before: null, after: "7" }], [{ name: "score", before: "7", after: "9" }]]);
    expect(story.final.score.display).toBe("9");
    expect(input).toEqual(before);
  });
  it("never invents a missing later state or equates missing with Python None", () => {
    const story = executionStory(result([{ event: "line", line: 1, locals: { score: { kind: "NoneType", display: "None" } } }], { traceTruncated: true }));
    expect(story.rows[0]).toMatchObject({ changed: [], observed: false });
    expect(story.final.score.display).toBe("None");
    expect(story.capped).toBe(true);
    expect(executionStory(result([]))).toEqual({ rows: [], final: {}, capped: false });
  });
  it("marks an actual exception rather than reporting a successful change", () => {
    const story = executionStory(result([{ event: "line", line: 1, locals: {} }, { event: "exception", line: 1, locals: {} }, { event: "return", line: 1, locals: {} }], { status: "failed" }));
    expect(story.rows[0]).toMatchObject({ failed: true, changed: [] });
  });
  it("bounds the visible timeline to 40 actual line events", () => {
    const story = executionStory(result(Array.from({ length: 80 }, () => ({ event: "line", line: 1, locals: {} }))));
    expect(story.rows).toHaveLength(40);
    expect(story.capped).toBe(true);
  });
  it("uses validated captured output offsets, including Unicode, rather than guessing print output", () => {
    const trace: TraceEvent[] = [{ event: "line", line: 1, locals: {}, stdoutCodePointEnd: 0 }, { event: "return", line: 1, locals: {}, stdoutCodePointEnd: 2 }];
    expect(executionStory(result(trace, { stdout: "😀\n", stdoutCaptureVersion: 1 })).rows[0].output).toBe("😀\n");
    expect(executionStory(result(trace, { stdout: "😀\n" })).rows[0].output).toBeNull();
    trace[1].stdoutCodePointEnd = 3;
    expect(executionStory(result(trace, { stdout: "😀\n", stdoutCaptureVersion: 1 })).rows[0].output).toBeNull();
  });
});
