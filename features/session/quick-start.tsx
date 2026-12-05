"use client";
import { useEffect, useId, useRef, useState } from "react";
import { openLearningEvidenceStore } from "../../lib/persistence/learning-evidence-store";
import { evidenceEligibility } from "../../lib/evidence/recommend-experience";
import { firstEligibility } from "../../lib/session/planner";
import { DEFAULT_QUICK, QUICK_LENGTHS, QUICK_SCOPES, quickStartHref, quickUnavailable, type QuickOptions } from "../../lib/session/quick-options";
import type { Eligibility } from "../../lib/contracts/session";

/** What the learner's own evidence has oriented, read once when the options open. */
function useOrientation(active: boolean): Eligibility | null {
  const [value, setValue] = useState<Eligibility | null>(null);
  useEffect(() => {
    if (!active || value) return;
    let live = true;
    void (async () => {
      let store: Awaited<ReturnType<typeof openLearningEvidenceStore>> | null = null, result = firstEligibility;
      try { store = await openLearningEvidenceStore(); result = evidenceEligibility((await store.read()).rows); } catch { /* first-session eligibility */ } finally { store?.close(); }
      if (live) setValue(result);
    })();
    return () => { live = false; };
  }, [active, value]);
  return value;
}

/** Closes a popover on Escape (returning focus) and on a click outside. */
function useDismiss(open: boolean, close: () => void, panel: React.RefObject<HTMLElement | null>, toggle: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => { if (e.target instanceof Node && !panel.current?.contains(e.target) && !toggle.current?.contains(e.target)) close(); };
    const escape = (e: KeyboardEvent) => { if (e.key === "Escape") { close(); toggle.current?.focus(); } };
    document.addEventListener("pointerdown", outside); document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("pointerdown", outside); document.removeEventListener("keydown", escape); };
  }, [open, close, panel, toggle]);
}

/** Length and scope choices (decision 0011 §1). Options the authored pool cannot fill are disabled with the reason. */
function QuickOptionsFields({ options, onChange, orientation }: { options: QuickOptions; onChange: (o: QuickOptions) => void; orientation: Eligibility | null }) {
  const name = useId();
  const reason = (o: QuickOptions) => orientation ? quickUnavailable(o, orientation) : null;
  const scopeReason = (scope: QuickOptions["scope"]) => QUICK_LENGTHS.every((length) => reason({ length, scope })) ? reason({ length: DEFAULT_QUICK.length, scope }) : null;
  return <>
    <fieldset className="quick-choice">
      <legend>Topics</legend>
      {QUICK_SCOPES.map((s) => { const why = scopeReason(s.id); return <label key={s.id} title={why ?? undefined}>
        <input type="radio" name={`${name}-scope`} value={s.id} checked={options.scope === s.id} disabled={!!why}
          onChange={() => { const length = reason({ ...options, scope: s.id }) ? QUICK_LENGTHS.find((l) => !reason({ length: l, scope: s.id })) ?? options.length : options.length; onChange({ scope: s.id, length }); }} />
        <span>{s.label}</span></label>; })}
    </fieldset>
    <fieldset className="quick-choice">
      <legend>Tasks</legend>
      {QUICK_LENGTHS.map((length) => { const why = reason({ ...options, length }); return <label key={length} title={why ?? undefined}>
        <input type="radio" name={`${name}-length`} value={length} checked={options.length === length} disabled={!!why} onChange={() => onChange({ ...options, length })} />
        <span>{length}</span></label>; })}
    </fieldset>
    {orientation && [...QUICK_SCOPES.map((s) => scopeReason(s.id)), reason(options)].filter(Boolean).slice(0, 1).map((why) => <p key="why" className="quick-why">{why}</p>)}
  </>;
}

/**
 * The practice page's "New practice": choose options, then confirm. The current practice stays
 * saved and Continue brings it back (decision 0011 §1).
 */
export function NewPractice({ current, unfinished }: { current: QuickOptions; unfinished: boolean }) {
  const [open, setOpen] = useState(false), [options, setOptions] = useState(current);
  const orientation = useOrientation(open), panel = useRef<HTMLDivElement>(null), toggle = useRef<HTMLButtonElement>(null);
  useDismiss(open, () => setOpen(false), panel, toggle);
  return <div className="quick-start quick-new">
    <button ref={toggle} type="button" aria-expanded={open} aria-controls="quick-new-options" onClick={() => { setOptions(current); setOpen((v) => !v); }} data-testid="new-practice">New practice ▾</button>
    {open && <div ref={panel} id="quick-new-options" className="quick-options" role="group" aria-label="New practice">
      <QuickOptionsFields options={options} onChange={setOptions} orientation={orientation} />
      {unfinished && <p className="quick-note">This practice stays saved. Continue on the homepage brings it back.</p>}
      <div className="quick-confirm">
        <button type="button" className="primary" data-testid="confirm-new-practice" onClick={() => window.location.assign(quickStartHref(options))}>Shuffle a new practice</button>
        <button type="button" onClick={() => { setOpen(false); toggle.current?.focus(); }}>Keep going</button>
      </div>
    </div>}
  </div>;
}
