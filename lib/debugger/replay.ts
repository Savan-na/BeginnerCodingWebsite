import { REPLAY_POLICY, type TraceContext, type ReplayState, type ReplayTrace, type TraceLineMapping } from "../contracts/trace-replay";
import type { RuntimeState, TraceEvent } from "../contracts/runtime";
import type { SemanticRecognition } from "../contracts/semantic";
import type { ProblemDefinition } from "../../content/schema/problem";

import { recognitionPolicyFor } from "../../content/variables/workspace-profiles";

export const initialReplayState: ReplayState = { status: "idle", trace: null, index: 0, playing: false, message: "Debug records one real Python run for replay. Trace data stays only in this visit." };
export function isTraceCurrent(trace: ReplayTrace, context: TraceContext): boolean {
  return trace.policyVersion === REPLAY_POLICY && trace.context.attemptId === context.attemptId && trace.context.problemId === context.problemId &&
    trace.context.contentVersion === context.contentVersion && trace.context.source === context.source && trace.context.revision === context.revision;
}
export function traceLine(source: string, event: TraceEvent): TraceLineMapping {
  const lines = source.split(/\r\n|\n|\r/);
  if (!Number.isSafeInteger(event.line) || event.line < 1 || event.line > lines.length || !lines[event.line - 1].trim()) {
    return { status: "unsupported", reason: "This event has no reliable source-line mapping. No editor highlight is shown." };
  }
  return { status: "mapped", source, line: event.line, text: lines[event.line - 1] };
}
export const eventMeaning = {
  line: "Before this line executes",
  call: "Entering a Python frame",
  return: "Leaving a Python frame (including exception unwinding)",
  exception: "An exception was raised in this frame",
} as const;

/** Only current, high-confidence authored structural evidence can map a real line event. */
export function traceSteps(trace: ReplayTrace, context: TraceContext, event: TraceEvent, recognition: SemanticRecognition | null, problem: ProblemDefinition): string[] {
  if (!isTraceCurrent(trace, context) || event.event !== "line" || !recognition || recognition.source !== context.source ||
      recognition.problemId !== problem.id || recognition.contentVersion !== problem.version || context.problemId !== problem.id || context.contentVersion !== problem.version ||
      recognition.policyVersion !== recognitionPolicyFor(problem) || recognition.schemaVersion !== 1 || recognition.syntaxBlocked || recognition.issues.length) return [];
  const line = traceLine(context.source, event);
  if (line.status !== "mapped") return [];
  const lines = context.source.split(/\r\n|\n|\r/);
  // Evidence offsets are UTF-16; find the corresponding line without normalising the source.
  const starts = [0]; for (const match of context.source.matchAll(/\r\n|\n|\r/g)) starts.push(match.index! + match[0].length);
  const start = starts[line.line - 1], end = start + lines[line.line - 1].length;
  return recognition.steps.filter((step) => step.status === "completed" && step.confidence === "high" && step.prerequisitesSatisfied &&
    problem.steps.some((authored) => authored.id === step.stepId && authored.recogniserId === step.recogniserId) &&
    step.evidence.some((e) => Number.isSafeInteger(e.range.start) && Number.isSafeInteger(e.range.end) && e.range.start >= 0 && e.range.end <= context.source.length && e.range.start < e.range.end && e.range.start < end && e.range.end > start)).map((s) => s.stepId);
}

/** Values remain bounded worker strings. Missing locals are never converted to Python None. */
export function variablesAt(trace: ReplayTrace, event: TraceEvent) {
  const names = [...new Set(trace.events.flatMap((e) => Object.keys(e.locals)))].sort();
  return names.map((name) => ({ name, value: Object.hasOwn(event.locals, name) ? event.locals[name] : null }));
}

/** Per-workspace transient controller. No editor, React, Python execution or persistence access. */
export class TraceReplayController {
  private context: TraceContext;
  private state: ReplayState = initialReplayState;
  private pending: { context: TraceContext; runId: string | null } | null = null;
  constructor(context: Omit<TraceContext, "revision">, private readonly publish: (state: ReplayState) => void) { this.context = { ...context, revision: 0 }; }
  current() { return this.state; }
  sourceContext() { return { ...this.context }; }
  private update(state: ReplayState) { this.state = state; this.publish(state); }
  sourceChanged(source: string) {
    this.context = { ...this.context, source, revision: this.context.revision + 1 };
    this.pending = null;
    if (this.state.status !== "idle") this.update({ ...initialReplayState, status: "stale", message: "The source changed. Debug again for a current trace; Undo does not restore trace authority." });
  }
  begin(mode: "run" | "trace") {
    this.pending = mode === "trace" ? { context: this.sourceContext(), runId: null } : null;
    this.update(mode === "trace" ? { ...initialReplayState, status: "collecting", message: "Recording real execution. Stop terminates Python; replay begins after capture completes." } : initialReplayState);
  }
  runtimeChanged(runtime: RuntimeState) {
    const pending = this.pending;
    if (!pending) return;
    if (runtime.status === "loading" && pending.runId === null) { pending.runId = runtime.runId; return; }
    if (runtime.runId !== pending.runId || ["loading", "running"].includes(runtime.status)) return;
    this.pending = null;
    const result = runtime.result;
    if (!result || !pending.runId || result.runId !== pending.runId || result.source !== pending.context.source || result.mode !== "trace" || result.status !== runtime.status) {
      this.update({ ...initialReplayState, status: "unavailable", message: "Replay unavailable: capture did not return a usable trace. Inspect the runtime status, then Debug again." }); return;
    }
    // Copy and freeze returned payloads, never retain mutable runtime/local value references.
    const events = result.trace.map((e) => Object.freeze({ ...e, locals: Object.freeze(Object.fromEntries(Object.entries(e.locals).map(([name, value]) => [name, Object.freeze({ ...value })]))) }));
    const trace: ReplayTrace = Object.freeze({ policyVersion: REPLAY_POLICY, context: Object.freeze({ ...pending.context }), runId: pending.runId, events: Object.freeze(events), truncated: result.traceTruncated, outcome: result.status });
    if (!isTraceCurrent(trace, this.context)) return;
    this.update({ status: events.length ? "ready" : "empty", trace, index: 0, playing: false, message: events.length ? "Replay of recorded execution. Python is no longer running." : "No trace events were captured. There may be no relevant executable lines, or instrumentation was unavailable. Inspect the runtime outcome." });
  }
  navigate(delta: -1 | 1) {
    if (this.state.status !== "ready" || !this.state.trace || !isTraceCurrent(this.state.trace, this.context)) return;
    this.update({ ...this.state, index: Math.max(0, Math.min(this.state.trace.events.length - 1, this.state.index + delta)), playing: false });
  }
  play() {
    if (this.state.status === "ready" && this.state.trace && isTraceCurrent(this.state.trace, this.context) && this.state.index < this.state.trace.events.length - 1) this.update({ ...this.state, playing: true });
  }
  pause() { if (this.state.playing) this.update({ ...this.state, playing: false }); }
  tick(runId: string) {
    const { trace, playing, index } = this.state;
    if (!playing || !trace || trace.runId !== runId || !isTraceCurrent(trace, this.context)) return;
    const next = Math.min(index + 1, trace.events.length - 1);
    this.update({ ...this.state, index: next, playing: next < trace.events.length - 1 });
  }
}
