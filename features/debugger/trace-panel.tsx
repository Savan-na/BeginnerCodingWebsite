"use client";
import { useEffect, useState } from "react";
import type { ReplayState } from "../../lib/contracts/trace-replay";
import { REPLAY_INTERVAL_MS } from "../../lib/contracts/trace-replay";
import { eventMeaning, traceLine, variablesAt } from "../../lib/debugger/replay";
import type { ProblemDefinition } from "../../content/schema/problem";

export function TracePanel({ state, onAction, onSeek, stepIds, problem, onMapping, printed = null }: { printed?: string | null; state: ReplayState; onAction: (action: "previous" | "next" | "play" | "pause" | "tick", runId?: string) => void; onSeek?: (index: number) => void; stepIds: string[]; problem: ProblemDefinition; onMapping?: (id: string | null) => void }) {
  const [announcement, setAnnouncement] = useState("");
  const trace = state.trace, event = state.status === "ready" ? trace?.events[state.index] : undefined;
  const mapping = trace && event ? traceLine(trace.context.source, event) : null;
  useEffect(() => {
    if (!state.playing || !trace) return;
    // No animation; reduced motion also uses a slower reading interval.
    const interval = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? REPLAY_INTERVAL_MS * 2 : REPLAY_INTERVAL_MS;
    const timer = setInterval(() => onAction("tick", trace.runId), interval);
    return () => clearInterval(timer);
  }, [state.playing, trace, onAction]);
  const describeAt = (index: number) => { const current = trace?.events[index]; return current ? `Step ${index + 1} of ${trace!.events.length}, line ${current.line}. ${eventMeaning[current.event]}.` : ""; };
  const move = (delta: -1 | 1) => { onAction(delta === -1 ? "previous" : "next"); const nextIndex = Math.max(0, Math.min((trace?.events.length ?? 1) - 1, state.index + delta)); setAnnouncement(describeAt(nextIndex)); };
  const seek = (index: number) => { onSeek?.(index); setAnnouncement(describeAt(index)); };
  const previous = trace && event && state.index > 0 ? variablesAt(trace, trace.events[state.index - 1]) : null;
  return <section className="trace-panel" aria-label="Step Through replay" data-testid="debug-replay" data-state={state.status} data-run-id={trace?.runId ?? ""} data-index={state.index} data-playing={state.playing} hidden={state.status === "idle"}>
    {state.status !== "ready" && <p role="status">{state.message}</p>}
    {trace && <p className="note trace-summary" data-testid="trace-outcome">Replay of a finished run: {trace.outcome} · {trace.events.length} steps{trace.truncated ? " · Capped: later execution was not recorded. The last captured step is not necessarily the program end." : ""}</p>}
    {event && trace && <div className="trace-grid">
      <div className="trace-main">
        <input className="trace-scrub" type="range" min={0} max={trace.events.length - 1} value={state.index} aria-label="Replay position" aria-valuetext={describeAt(state.index)} onChange={(e) => seek(Number(e.currentTarget.value))} data-testid="trace-scrub" />
        <div className="controls" aria-label="Replay controls">
          <button disabled={state.index === 0} onClick={() => move(-1)}>Previous</button>
          <button disabled={state.index === trace.events.length - 1} onClick={() => move(1)}>Next</button>
          <button disabled={state.playing || state.index === trace.events.length - 1} onClick={() => onAction("play")}>Play</button>
          <button disabled={!state.playing} onClick={() => onAction("pause")}>Pause</button>
        </div>
        <p data-testid="trace-position">Step {state.index + 1} of {trace.events.length} · line {event.line}{event.event !== "line" ? ` · ${event.event}` : ""}: {eventMeaning[event.event]}</p>
        {mapping?.status === "mapped" ? <pre data-testid="trace-line">{mapping.text}</pre> : <p>{mapping?.reason}</p>}
        {stepIds.length ? <div data-testid="trace-mapping">{stepIds.map((id) => <button key={id} onClick={() => onMapping?.(id)}>Show related meaning: {problem.steps.find((s) => s.id === id)?.goal}</button>)}</div> : <p className="note" data-testid="trace-mapping">No confident authored problem mapping for this step.</p>}
      </div>
      <div className="trace-printed">
        <h3>Printed so far</h3>
        {printed !== null ? <pre data-testid="trace-printed">{printed || "Nothing printed yet."}</pre> : <p className="note">Not recorded for this run.</p>}
      </div>
      <div className="trace-side">
        <table className="trace-variables"><caption>{event.event === "line" ? "Values before this line runs" : "Values at this event"}</caption><thead><tr><th scope="col">Variable</th><th scope="col">Value</th></tr></thead><tbody>{variablesAt(trace, event).map(({ name, value }) => {
          const before = previous?.find((item) => item.name === name)?.value;
          // Adjacent trace events can belong to different calls. Without a recorded
          // frame ID, report snapshot differences, not assignment or creation.
          const changed = !!value && !!before && (before.kind !== value.kind || before.display !== value.display);
          return <tr key={name} data-testid={`trace-variable-${name}`} data-changed={changed}><th scope="row">{name}</th><td>{value ? <><code>{value.display}</code>{changed && <span className="trace-changed">Previous snapshot: <code>{before?.display}</code></span>}</> : "Not created yet"}</td></tr>;
        })}</tbody></table>
        {!Object.keys(event.locals).length && <p className="note">No local values were captured at this step.</p>}
      </div>
      <details className="trace-about"><summary>About this replay</summary><p className="note">Drag the slider or use Previous and Next. Pause pauses replay only. Hover a variable in your code to see its value at this step.</p><p className="note">Line steps show values before the line executes. Previous snapshot compares recorded displays, not assignments. The snapshots may come from different calls. Values are bounded recorded copies, not live objects. Long, deep, container or unsupported values may be abbreviated. At most 32 local names are captured per step; a name marked “Not created yet” can also be absent from this captured frame. None is a captured value, not a missing name.</p><p className="note">Use Run for the checks. Previous, Next and Play read recorded steps; Pause stops replay movement only.</p></details>
    </div>}
    <span className="sr-only" role="status" aria-live="polite" aria-atomic="true">{announcement}</span>
  </section>;
}
