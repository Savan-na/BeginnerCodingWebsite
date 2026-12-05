"use client";
import type { SessionRecord } from "../../lib/contracts/session";
import { ActivityIcon, plainTitle, type ActivityKind } from "../interactions/task-guidance";

/**
 * The stepping-stone trail (decision 0011 §2): one stone per task with its task-type icon.
 * Finished stones light up and the current one rises. It shows only where the learner is: no
 * score, percentage or streak. A stone opens only when every earlier task is finished, which is
 * the session's own navigation rule. `deal` plays the opening deal once for a new practice.
 */
export function QuickTrail({ record, kinds, deal, onOpen }: { record: SessionRecord; kinds: ActivityKind[]; deal: boolean; onOpen: (index: number) => void }) {
  const firstOpen = record.tasks.findIndex((t) => t.status !== "finished");
  const reachable = (i: number) => firstOpen === -1 || i <= firstOpen;
  return <nav className="quick-trail" aria-label="Practice trail" data-deal={deal || undefined} data-testid="quick-trail">
    <ol>
      {record.tasks.map((t, i) => {
        const done = t.status === "finished", current = i === record.index;
        const state = current ? "current" : done ? "done" : "ahead";
        return <li key={i} style={{ "--i": i } as React.CSSProperties} data-state={state}>
          <button type="button" className="stone" data-kind={kinds[i]} disabled={!reachable(i) || current} aria-current={current ? "step" : undefined}
            aria-label={`Task ${i + 1} of ${record.tasks.length}: ${plainTitle(kinds[i])}${done ? ", finished" : current ? ", current" : ""}`} onClick={() => onOpen(i)}>
            <span className="stone-face stone-back" aria-hidden="true" />
            <span className="stone-face stone-front"><ActivityIcon kind={kinds[i]} /></span>
          </button>
        </li>;
      })}
    </ol>
  </nav>;
}
