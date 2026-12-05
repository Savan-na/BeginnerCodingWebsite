"use client";
import type { ReactNode } from "react";
import { PanelSplitter } from "../problem/panel-splitter";

interface Props {
  /** The results exist (after the first Run). Before that, nothing is shown. */
  shown: boolean;
  open: boolean;
  onToggle: () => void;
  className?: string;
  children: ReactNode;
}

/**
 * The results area under Run (decision 0008 §5, owner request PROMPTS 25). It appears with the
 * first Run. The learner can collapse it to its title bar, expand it again, or drag or use the
 * keyboard on its top border to change its height. Presentation only.
 */
export function ResultsDock({ shown, open, onToggle, className = "", children }: Props) {
  return <>
    {shown && open && <PanelSplitter kind="results" label="Resize the results" />}
    <section className="results-dock focus-region" aria-labelledby="results-heading" data-focus-region="results" data-open={open} hidden={!shown} data-testid="results-dock">
      <div className="results-bar">
        <h3 id="results-heading" className="section-label">Results</h3>
        <button className="bar-button" aria-expanded={open} aria-controls="results-body" onClick={onToggle} data-testid="results-toggle">{open ? "Collapse ▾" : "Expand ▴"}</button>
      </div>
      <div id="results-body" className={`practice-results ${className}`} hidden={!open}>{children}</div>
    </section>
  </>;
}
