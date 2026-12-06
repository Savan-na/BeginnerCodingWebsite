import type { SessionRecord } from "../../lib/contracts/session";
import { finishTask, navigateTask, submitTask } from "../../lib/session/state";
import { warmUpItems } from "../../content/interactions/warm-up";

/** One answer per Warm-up question of the current task: the right one, or the `nth` other choice. */
export function warmUpAnswers(r: SessionRecord, nth = -1): Record<string, string> {
  if(r.plan.tasks[r.index].kind==="scene")return {answer:nth<0?"store":["print","reverse"][nth%2]};
  return Object.fromEntries(r.plan.tasks[r.index].itemIds!.map((id) => {
    const w = warmUpItems.find((x) => x.id === id)!;
    return [id, nth < 0 ? w.answer : w.choices.filter((c) => c !== w.answer)[nth % 2]];
  }));
}

/** Answers and finishes the Warm-up (task 1 in policy v2), then opens the first short task. */
export function pastWarmUp(r: SessionRecord, now: string): SessionRecord {
  return navigateTask(finishTask(submitTask(r, { correct: true, response: warmUpAnswers(r) }, now), now), 1, now);
}
