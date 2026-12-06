"use client";
import { useEffect, useRef, useState } from "react";
import { Chevron } from "../ui/chevron";

interface Props {
  busy: boolean;
  notice: string;
  onReport: () => void;
  onRaw: () => void;
}

/**
 * The footer's one Report & data button (decision 0009 §1). It opens a small panel with the
 * learning report and the raw learner export. Status messages appear inside the panel, so the
 * one-line footer never grows. Escape and a click outside close it.
 */
export function ReportDataMenu({ busy, notice, onReport, onRaw }: Props) {
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null), panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      if (event.target instanceof Node && !panel.current?.contains(event.target) && !toggle.current?.contains(event.target)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") { setOpen(false); toggle.current?.focus(); } };
    document.addEventListener("pointerdown", outside); document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("pointerdown", outside); document.removeEventListener("keydown", escape); };
  }, [open]);
  return <section aria-label="Your learning data" className="footer-data">
    <button ref={toggle} aria-expanded={open} aria-controls="report-data-panel" data-testid="report-data-toggle" onClick={() => setOpen((v) => !v)}>Report &amp; data <Chevron direction={open ? "up" : "down"} /></button>
    {open && <div ref={panel} id="report-data-panel" className="report-data-panel" role="group" aria-label="Report and data">
      <button disabled={busy} onClick={onReport} data-testid="download-report">Download learning report<small>Your mistakes, how you fixed them, and the rules to revisit. One page to print or keep.</small></button>
      <button disabled={busy} onClick={onRaw}>Download raw data (JSON)<small>Everything saved for you, to keep or move.</small></button>
      <p role="status" data-testid="learner-data-notice">{busy ? "Preparing…" : notice}</p>
    </div>}
  </section>;
}
