"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { PythonEditorHandle } from "../code-editor/python-editor";
import type { FlowContext, NextStepEvent, NextStepState, StepHighlight } from "../../lib/contracts/next-step-flow";
import type { createLearnerFlow } from "./learner-flow";
import { candidateSource } from "../../lib/step-engine/plan-safe-edit";

type Flow = ReturnType<typeof createLearnerFlow>;
function eventLabel(event: NextStepEvent) {
  const labels: Record<NextStepEvent["kind"], string> = {
    next_step_requested: "Requested one step", proposal_resolved: "Checked the current source",
    code_revealed: "Code shown", next_step_applied: "One action added",
    repair_accepted: "Repair accepted", repair_cancelled: "Repair cancelled",
    next_step_undone: "Action undone; help use retained", next_step_redone: "Action redone",
    application_rejected: "Action not applied",
  };
  return labels[event.kind];
}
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
  const callbacks = useRef(props);
  useEffect(() => { callbacks.current = props; });
  useEffect(() => {
    if (!props.handle) return;
    let cancelled = false, controller: Flow | undefined;
    const handle = props.handle, url = "/vendor/analysis/learner.js";
    void import(/* webpackIgnore: true */ url).then((api: typeof import("./learner-browser")) => {
      if (cancelled) return;
      controller = api.createLearnerBrowser(handle.monaco, handle.editor, () => callbacks.current.context(), callbacks.current.attemptId(), (next) => {
        if (cancelled) return;
        setState(next); callbacks.current.onBusy(next.busy); callbacks.current.onHighlight(next.highlight);
        if (controller) callbacks.current.onEvidence?.(controller.events());
      }, (id) => callbacks.current.onHint(id), callbacks.current.restoredHistory);
      setFlow(controller); setState(controller.snapshot());
    }).catch(() => { if (!cancelled) setState({ busy: false, message: "Next Step could not load. You can use Hint or keep writing and Run.", canUndo: false, repair: null, why: null, highlight: null }); });
    return () => { cancelled = true; controller?.dispose(); };
  }, [props.handle]);
  // Exact code has mounted. Record disclosure and enable its acceptance before paint,
  // so keyboard focus cannot fall back to Next Step during the passive-effect gap.
  useLayoutEffect(() => { if (state?.repair && props.contextHost) flow?.presentRepair(state.repair.requestId); }, [flow, state?.repair, props.contextHost]);
  useEffect(() => { if (flow) callbacks.current.onEvidence?.(flow.events()); }, [flow, state]);
  const busy = state?.busy ?? false, events = flow?.events() ?? [], counts = flow?.counts() ?? { applied: 0, revealed: 0 };
  return <section className="next-step-panel" aria-label="One programming action" aria-busy={busy}>
    <div className="controls">
      <button className="primary" aria-busy={busy} aria-describedby="next-step-status" disabled={!flow || busy} onClick={() => void flow?.request()}>Next Step</button>
      <button disabled={!flow || busy || !state?.canUndo} onClick={() => void flow?.undo()}>Undo Next Step</button>
    </div>
    <p id="next-step-status" role="status" aria-live="polite" aria-atomic="true" data-testid="next-step-status">{state?.message ?? "Preparing one-step assistance…"}</p>
    {props.contextHost && createPortal(<>{state?.repair && <section className="repair-proposal" aria-labelledby="repair-heading" data-testid="repair-proposal">
      <h3 id="repair-heading">Review one targeted repair</h3><p>{state.repair.plan.reason}</p>
      <p>Proposed line:</p><pre data-testid="repair-code">{repairLine(state.repair)}</pre>
      <p className="note">This reveals code. Your source changes only after you accept.</p>
      <div className="controls"><button disabled={busy || state.repair.stale || !state.repair.revealId} onClick={() => void flow?.accept()}>Accept repair</button><button disabled={busy} onClick={() => flow?.cancel()}>Cancel</button></div>
    </section>}
    {state?.why && <details key={state.why.requestId} open className="step-explanation" data-testid="step-explanation" data-step-id={state.why.stepId}>
      <summary>Why this step?</summary><p>{state.why.reason}</p>
      <button onClick={() => callbacks.current.onMapping(state.why!.stepId)}>Show related problem phrase</button>
    </details>}
    </>, props.contextHost)}
    <details><summary>Next Step help used in this visit</summary>
      <p className="note" data-testid="next-step-counts">Applied actions: {counts.applied} · Requests revealing code: {counts.revealed}. Includes saved help from earlier visits to this same attempt. Local-save status shows whether new help is saved.</p>
      <ol data-testid="next-step-evidence">{events.map((event) => <li key={event.sequence} data-event={event.kind} data-request-id={event.requestId} data-step-id={event.stepId ?? ""} data-resolution={event.resolution ?? ""} data-code-revealing={event.codeRevealing}>{eventLabel(event)}</li>)}</ol>
    </details>
  </section>;
}
