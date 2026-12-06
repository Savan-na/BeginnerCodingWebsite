"use client";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Chevron } from "../ui/chevron";

/**
 * Parts shared by every problem page: Basics, Combined and Advanced (decision 0010). Each part has
 * one name, one set of buttons and one position on all three pages. Presentation only: none of
 * these parts records evidence or changes a learning rule.
 */

/** The problem's title in the top bar, with its ✓ status (decision 0010). */
export function ProblemTitle({ id, eyebrow, title, status }: { id: string; eyebrow: string; title: string; status?: ReactNode }) {
  return <div className="workspace-title"><p className="eyebrow">{eyebrow}</p><h1 id={id} title={title}>{title}</h1>{status}</div>;
}

/** "All bright" (PROMPTS 29): turns the guided dimming off on every page; remembered on this browser. */
export function AllBrightButton({ on, onChange }: { on: boolean; onChange: (on: boolean) => void }) {
  return <button className="bar-button" aria-pressed={on} data-testid="all-bright" title="Show every area fully bright, without the step-by-step guide" onClick={() => onChange(!on)}>All bright</button>;
}

interface PlanProps {
  /** Short description after the "Plan" label, such as "pseudocode". */
  sub: string;
  open: boolean;
  onOpen: (open: boolean) => void;
  allBright: boolean;
  onAllBright: (on: boolean) => void;
  /** Buttons shown before All bright (Combined: Focus on a step). */
  before?: ReactNode;
  /** Shown after the label while the plan is locked (Advanced). */
  locked?: boolean;
  className?: string;
  children: ReactNode;
}

/** The Plan region at the top of the code side: the same bar and buttons on every page. */
export function PlanRegion({ sub, open, onOpen, allBright, onAllBright, before, locked, className = "", children }: PlanProps) {
  return <section className={`plan-region focus-region ${className}`} aria-labelledby="plan-heading" data-open={open} data-locked={locked === undefined ? undefined : String(locked)} data-focus-region="plan" data-focus-cue="Next: click here for the plan" data-testid="plan-region">
    <div className="region-bar">
      <h2 id="plan-heading" className="region-label">Plan <span className="region-sub">{sub}</span>{locked && <span className="lock-note">· locked</span>}</h2>
      <span className="spacer" />
      {before}
      <AllBrightButton on={allBright} onChange={onAllBright} />
      <button className="bar-button" aria-expanded={open} aria-controls="plan-body" onClick={() => onOpen(!open)}>{open ? "Hide plan" : "Show plan"}</button>
    </div>
    <div className="plan-body" id="plan-body" hidden={!open}>{children}</div>
  </section>;
}

interface CodeMenuProps {
  /** Replaces the learner's code with the starter. Asked for confirmation first. */
  onReset: () => void;
  /** Present when the code from before the last reset can be put back. */
  onRestore?: () => void;
  disabled?: boolean;
}

/**
 * The "⋯" menu in the Code bar of Basics and Advanced, with the same items and wording as Combined.
 * Both actions replace the code in the editor, so each one asks first; Restore undoes a Reset.
 */
export function CodeMenu({ onReset, onRestore, disabled }: CodeMenuProps) {
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState<"reset" | "restore" | null>(null);
  const button = useRef<HTMLButtonElement>(null), list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    requestAnimationFrame(() => list.current?.querySelector<HTMLElement>("button:not(:disabled)")?.focus());
    const outside = (event: PointerEvent) => { if (!list.current?.parentElement?.contains(event.target as Node)) { setOpen(false); setConfirm(null); } };
    document.addEventListener("pointerdown", outside); return () => document.removeEventListener("pointerdown", outside);
  }, [open]);
  const close = () => { setOpen(false); setConfirm(null); button.current?.focus(); };
  const ask = (action: "reset" | "restore") => { setConfirm(action); requestAnimationFrame(() => list.current?.querySelector<HTMLElement>("[data-confirm]")?.focus()); };
  return <div className="more-menu" onKeyDown={(event) => { if (event.key === "Escape" && open) close(); }}>
    <button ref={button} className="more-button" data-testid="code-options" aria-label="More code options" aria-haspopup="true" aria-expanded={open} disabled={disabled} onClick={() => { setOpen((v) => !v); setConfirm(null); }}>⋯</button>
    {open && <div ref={list} className="more-menu-list" aria-label="Code options">
      {confirm === null ? <>
        <button onClick={() => ask("reset")}>Reset code<small>Back to the starter code.</small></button>
        {onRestore && <button onClick={() => ask("restore")}>Restore code from before reset<small>Undo the last reset.</small></button>}
      </> : <div className="menu-confirm" role="group" aria-label={confirm === "reset" ? "Confirm reset" : "Confirm restore"}>
        <p>{confirm === "reset" ? "Replace your code with the starter code? You can restore it afterwards." : "Put back the code from before the last reset? The code now in the editor is replaced."}</p>
        <button data-confirm data-testid="confirm-code-action" onClick={() => { (confirm === "reset" ? onReset : onRestore!)(); close(); }}>{confirm === "reset" ? "Reset code" : "Restore code"}</button>
        <button onClick={close}>Keep my code</button>
      </div>}
    </div>}
  </div>;
}

export interface ResultsTab { id: string; label: ReactNode; content: ReactNode }

/** Results tabs in a bar: arrow keys move between tabs; a tab also expands a collapsed area. */
export function ResultsTabList({ tabs, tab, onTab, prefix }: { tabs: readonly { id: string; label: ReactNode }[]; tab: string; onTab: (id: string) => void; prefix: string }) {
  return <div className="results-tablist" role="tablist" aria-label="Results">
    {tabs.map((t, i) => <button key={t.id} role="tab" id={`${prefix}-tab-${t.id}`} aria-selected={tab === t.id} aria-controls={`${prefix}-${t.id}`} tabIndex={tab === t.id ? 0 : -1} data-testid={`results-tab-${t.id}`} onClick={() => onTab(t.id)} onKeyDown={(event) => {
      if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
      const next = tabs[(i + (event.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length].id;
      onTab(next); requestAnimationFrame(() => document.getElementById(`${prefix}-tab-${next}`)?.focus());
    }}>{t.label}</button>)}
  </div>;
}

/** Collapse / Expand at the right of every results bar. */
export function CollapseButton({ open, onToggle, controls }: { open: boolean; onToggle: () => void; controls: string }) {
  return <button className="bar-button" aria-expanded={open} aria-controls={controls} onClick={onToggle} data-testid="results-toggle">{open ? "Collapse" : "Expand"} <Chevron direction={open ? "down" : "up"} /></button>;
}

/** Next problem after completing, in the results bar of every page. */
export function NextProblem({ title, onNext, href }: { title: string | null; onNext?: () => void; href?: string }) {
  const label = <>Next problem <Chevron direction="right" />{title && <span className="sr-only">: {title}</span>}</>;
  return href ? <Link className="next-problem" href={href} title={title ?? undefined} data-testid="next-problem">{label}</Link>
    : <button className="next-problem" onClick={onNext} title={title ?? undefined} data-testid="next-problem">{label}</button>;
}
