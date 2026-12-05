"use client";
import type { ReactNode } from "react";
import { PanelSplitter } from "../problem/panel-splitter";
import { CollapseButton, ResultsTabList, type ResultsTab } from "../problem/workspace-parts";

interface Props {
  /** The results exist (after the first Run). Before that, nothing is shown. */
  shown: boolean;
  open: boolean;
  onOpen: (open: boolean) => void;
  tabs: readonly ResultsTab[];
  tab: string;
  onTab: (id: string) => void;
  /** Shown at the right of the bar, before Collapse (Next problem →). */
  extra?: ReactNode;
}

/**
 * The results area under Run on Basics and Advanced (decisions 0008 §5 and 0010). It appears with
 * the first Run and has tabs, like Combined. The learner can collapse it to its bar, expand it
 * again, or drag or use the keyboard on its top border to change its height. Presentation only.
 */
export function ResultsDock({ shown, open, onOpen, tabs, tab, onTab, extra }: Props) {
  return <>
    {shown && open && <PanelSplitter kind="results" label="Resize the results" />}
    <section className="results-dock focus-region" aria-label="Results" data-focus-region="results" data-open={open} hidden={!shown} data-testid="results-dock">
      <div className="region-bar pane-tabs">
        <ResultsTabList tabs={tabs} tab={tab} onTab={(id) => { onTab(id); onOpen(true); }} prefix="results" />
        <span className="spacer" />
        {extra}
        <CollapseButton open={open} onToggle={() => onOpen(!open)} controls="results-body" />
      </div>
      <div id="results-body" className="practice-results" hidden={!open}>
        {tabs.map((t) => <div key={t.id} role="tabpanel" id={`results-${t.id}`} aria-labelledby={`results-tab-${t.id}`} hidden={tab !== t.id}>{t.content}</div>)}
      </div>
    </section>
  </>;
}
