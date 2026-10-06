"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { PythonEditorHandle } from "../code-editor/python-editor";
import type { FlowContext, NextStepEvent, NextStepState, StepHighlight } from "../../lib/contracts/next-step-flow";
import type { createLearnerFlow } from "./learner-flow";
import { nextStepFeedback } from "../../lib/presentation/next-step-feedback";
import { candidateSource } from "../../lib/step-engine/plan-safe-edit";

type Flow = ReturnType<typeof createLearnerFlow>;
interface Props {
  handle: PythonEditorHandle | null; contextHost: HTMLElement | null; context: () => FlowContext; attemptId: () => string;
  onHint: (id: string | null) => void; onHighlight: (highlight: StepHighlight | null) => void;
  onBusy: (busy: boolean) => void; onMapping: (stepId: string) => void;
  onEvidence?: (events: NextStepEvent[]) => void;
  restoredHistory?: readonly NextStepEvent[];
}
function repairLine(state: NonNullable<NextStepState["repair"]>) {
  const { source, edit } = state.plan, after = candidateSource(source, edit);
  const start = after.lastIndexOf("\n", edit.start - 1) + 1, end = after.indexOf("\n", edit.start + edit.text.length);
  return after.slice(start, end < 0 ? after.length : end);
}
export function NextStepPanel(props: Props) {
  const [flow, setFlow] = useState<Flow | null>(null), [state, setState] = useState<NextStepState | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0), [failure, setFailure] = useState("");
  const inFlight = useRef(false), panel = useRef<HTMLElement>(null);
  const callbacks = useRef(props);
  useEffect(() => { callbacks.current = props; });
  useEffect(() => {
    if (!props.handle) return;
    let cancelled = false, controller: Flow | undefined;
    const handle = props.handle, url = `/vendor/analysis/learner.js${loadAttempt ? `?retry=${loadAttempt}` : ""}`;
    void import(/* webpackIgnore: true */ url).then((api: typeof import("./learner-browser")) => {
      if (cancelled) return;
      controller = api.createLearnerBrowser(handle.monaco, handle.editor, () => callbacks.current.context(), callbacks.current.attemptId(), (next) => {
        if (cancelled) return;
        setState(next); callbacks.current.onBusy(next.busy); callbacks.current.onHighlight(next.highlight);
        if (controller) callbacks.current.onEvidence?.(controller.events());
      }, (id) => callbacks.current.onHint(id), callbacks.current.restoredHistory);
      setFlow(controller); setState(controller.snapshot()); setFailure("");
    }).catch(() => { if (!cancelled) { setFailure("Next Step could not load. Try again or use Hint."); callbacks.current.onBusy(false); } });
    return () => { cancelled = true; controller?.dispose(); };
  }, [props.handle, loadAttempt]);
  // Exact code has mounted. Record disclosure and enable its acceptance before paint,
  // so keyboard focus cannot fall back to Next Step during the passive-effect gap.
  useLayoutEffect(() => { if (state?.repair && props.contextHost) flow?.presentRepair(state.repair.requestId); }, [flow, state?.repair, props.contextHost]);
  useEffect(() => { if (flow) callbacks.current.onEvidence?.(flow.events()); }, [flow, state]);
  const busy = state?.busy ?? false;
  const initial = !state || state.message.startsWith("Next Step adds");
  const hasContext = !!(state?.repair || state?.why);
  const revealKey = state?.repair?.requestId ?? state?.why?.requestId;
  const repairStale = state?.repair?.stale;
  const focusNext = () => requestAnimationFrame(() => panel.current?.querySelector<HTMLButtonElement>('button.primary')?.focus());
  const request = async () => {
    if (!flow || inFlight.current) return;
    inFlight.current = true; setFailure("");
    try { await flow.request(); }
    catch { setFailure("Next Step could not finish. Try again or use Hint."); callbacks.current.onBusy(false); }
    finally { inFlight.current = false; }
  };
  useLayoutEffect(() => {
    if (!failure && initial) return;
    const target = hasContext ? props.contextHost : panel.current;
    if (!target || busy) return;
    const bounds = target.getBoundingClientRect();
    if (bounds.top < 0 || bounds.top > window.innerHeight - 100) target.scrollIntoView({ block: "nearest" });
  }, [initial, hasContext, revealKey, repairStale, failure, busy, props.contextHost]);
  return <section ref={panel} className="next-step-panel" aria-label="One programming action" aria-busy={busy}>
    <div className="controls">
      <button className="primary" aria-busy={busy} aria-describedby="next-step-status" disabled={!flow || busy} onClick={() => void request()}>Next Step</button>
      {flow && !busy && state?.canUndo && <button onClick={() => { void flow.undo().finally(focusNext); }}>Undo Next Step</button>}
      {failure && <button onClick={() => { if (flow) void request(); else { setFailure(""); setLoadAttempt((value) => value + 1); } }}>Retry Next Step</button>}
    </div>
    <p id="next-step-status" role="status" aria-live="polite" aria-atomic="true" data-testid="next-step-status">{failure || nextStepFeedback(state)}</p>
    {props.contextHost && createPortal(<>{state?.repair && <section className="repair-proposal" aria-labelledby="repair-heading" data-testid="repair-proposal">
      <h3 id="repair-heading">Review one targeted repair</h3><p>{state.repair.plan.reason}</p>
      <p>Proposed line:</p><pre data-testid="repair-code">{repairLine(state.repair)}</pre>
      <p className="note">This reveals code. Your source changes only after you accept.</p>
      <div className="controls"><button disabled={busy || state.repair.stale || !state.repair.revealId} onClick={() => { void flow?.accept().finally(focusNext); }}>Accept repair</button><button disabled={busy} onClick={() => { flow?.cancel(); focusNext(); }}>Cancel</button></div>
    </section>}
    {state?.why && <details key={state.why.requestId} open className="step-explanation" data-testid="step-explanation" data-step-id={state.why.stepId}>
      <summary>Why this step?</summary><p>{state.why.reason}</p>
      <button onClick={() => callbacks.current.onMapping(state.why!.stepId)}>Show related problem phrase</button>
    </details>}
    </>, props.contextHost)}
  </section>;
}
