"use client";
import { useEffect, useState } from "react";
import type { ReplayState } from "../../lib/contracts/trace-replay";
import { REPLAY_INTERVAL_MS } from "../../lib/contracts/trace-replay";
import { eventMeaning, traceLine, variablesAt } from "../../lib/debugger/replay";
import type { ProblemDefinition } from "../../content/schema/problem";

export function TracePanel({ state, onAction, stepIds, problem, onMapping }: { state: ReplayState; onAction: (action: "previous" | "next" | "play" | "pause" | "tick", runId?: string) => void; stepIds: string[]; problem: ProblemDefinition; onMapping?: (id: string | null) => void }) {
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
  const move = (delta: -1 | 1) => { onAction(delta === -1 ? "previous" : "next"); const nextIndex = Math.max(0, Math.min((trace?.events.length ?? 1) - 1, state.index + delta)), current = trace?.events[nextIndex]; setAnnouncement(current ? `Recorded event ${nextIndex + 1}, ${current.event}, line ${current.line}. ${eventMeaning[current.event]}.` : ""); };
  return <section className="trace-panel" aria-label="Step Through replay" data-testid="debug-replay" data-state={state.status} data-run-id={trace?.runId ?? ""} data-index={state.index} data-playing={state.playing} hidden={state.status === "idle"}>
    <h2>Step Through</h2><p className="note">Recorded execution · Pause pauses replay only.</p>
    {state.status !== "ready" && <p role="status">{state.message}</p>}
    {trace && <p data-testid="trace-outcome">Recorded run: {trace.outcome} · {trace.events.length} events{trace.truncated ? " · Capped: later execution was not recorded. The last captured event is not necessarily the program end." : ""}</p>}
    {event && trace && <>
      <div className="controls" aria-label="Replay controls">
        <button disabled={state.index === 0} onClick={() => move(-1)}>Previous</button>
        <button disabled={state.index === trace.events.length - 1} onClick={() => move(1)}>Next</button>
        <button disabled={state.playing || state.index === trace.events.length - 1} onClick={() => onAction("play")}>Play</button>
        <button disabled={!state.playing} onClick={() => onAction("pause")}>Pause</button>
      </div>
      <p data-testid="trace-position">Event {state.index + 1} of {trace.events.length} · {event.event} · recorded line {event.line}: {eventMeaning[event.event]}</p>
      {mapping?.status === "mapped" ? <pre data-testid="trace-line">{mapping.text}</pre> : <p>{mapping?.reason}</p>}
      <table className="trace-variables"><caption>Variables before this recorded event</caption><thead><tr><th scope="col">Variable</th><th scope="col">Current value</th></tr></thead><tbody>{variablesAt(trace, event).map(({ name, value }) => <tr key={name} data-testid={`trace-variable-${name}`}><th scope="row">{name}</th><td>{value ? <code>{value.display}</code> : "Not created yet"}</td></tr>)}</tbody></table>
      {!Object.keys(event.locals).length && <p>No local values were captured at this event.</p>}
      {stepIds.length ? <div data-testid="trace-mapping">{stepIds.map((id) => <button key={id} onClick={() => onMapping?.(id)}>Show related meaning: {problem.steps.find((s) => s.id === id)?.goal}</button>)}</div> : <p data-testid="trace-mapping">No confident authored problem mapping for this event.</p>}
      <details><summary>About recorded values</summary><p className="note">Line events show state before the line executes. Values are bounded captured representations, not live objects. Long, deep, container or unsupported values may be abbreviated. At most 32 local names are captured per event; a name marked “Not created yet” can also be absent from this captured frame. None is a captured value, not a missing name.</p><p className="note">Use Run for functional checks. Previous, Next and Play read recorded events; Pause stops replay movement only.</p></details>
    </>}
    <span className="sr-only" role="status" aria-live="polite" aria-atomic="true">{announcement}</span>
  </section>;
}
