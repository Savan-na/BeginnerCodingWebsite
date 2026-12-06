"use client";
import type { SessionRecord } from "../../lib/contracts/session";
import { plainTitle, type ActivityKind } from "../interactions/task-guidance";

/**
 * Progress (decision 0013 §3): a thin bar of segments, one per task, and "Task 5 of 13". Finished
 * segments fill and the current one is marked. A segment opens only when every earlier task is
 * finished, which is the session's own navigation rule. It shows only where the learner is: no score,
 * percentage or streak. `deal` fills the bar in once for a new practice.
 */
export function QuickTrail({ record, kinds, labels, deal, onOpen }: { record: SessionRecord; kinds: ActivityKind[]; labels?: readonly string[]; deal: boolean; onOpen: (index: number) => void }) {
  const firstOpen = record.tasks.findIndex((t) => t.status !== "finished");
  const reachable = (i: number) => firstOpen === -1 || i <= firstOpen;
  return <nav className="quick-trail" aria-label="Practice progress" data-deal={deal || undefined} data-testid="quick-trail">
    <p className="quick-step" data-testid="session-progress">Task {record.index + 1} of {record.tasks.length}<span> · {labels?.[record.index]??plainTitle(kinds[record.index])}</span></p>
    <ol>
      {record.tasks.map((t, i) => {
        const done = t.status === "finished", current = i === record.index;
        return <li key={i} style={{ "--i": i } as React.CSSProperties} data-state={current ? "current" : done ? "done" : "ahead"}>
          <button type="button" className="stone" data-kind={kinds[i]} disabled={!reachable(i) || current} aria-current={current ? "step" : undefined}
            aria-label={`Task ${i + 1} of ${record.tasks.length}: ${labels?.[i]??plainTitle(kinds[i])}${done ? ", finished" : current ? ", current" : ""}`} onClick={() => onOpen(i)} />
        </li>;
      })}
    </ol>
  </nav>;
}
