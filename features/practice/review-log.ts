import { openPracticeStore } from "../../lib/persistence/practice-store";
import { withMistake, withSolution, type ReviewTier } from "../../lib/report/review-record";
import type { RunOutcome } from "../../lib/report/run-outcome";

/**
 * Saves one run's outcome to the local review record (decision 0009). Best effort: when local
 * storage is unavailable nothing is saved and the page carries on. It never affects completion.
 */
export function recordRunOutcome(key: { problemId: string; version: number; tier: ReviewTier }, outcome: RunOutcome) {
  if (!outcome) return;
  void openPracticeStore()
    .then(async (store) => {
      try { await store.changeReview((r) => outcome.kind === "solution" ? withSolution(r, key, outcome.files) : withMistake(r, key, outcome.mistake)); }
      finally { store.close(); }
    })
    .catch(() => { /* Optional: the report simply has less to show. */ });
}
