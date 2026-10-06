import type { AttemptClassification } from "../../lib/contracts/attempt-classification";
const labels = { incomplete: "Incomplete", independent: "Independent", "guided-independent": "Guided Independent", supported: "Supported" };

export function AttemptResult({ value }: { value: AttemptClassification | null }) {
  return <section className="attempt-result" aria-labelledby="attempt-result-heading" tabIndex={0} data-testid="attempt-result"
    data-status={value?.status ?? "incomplete"} data-revealing-requests={value?.revealingRequestCount ?? 0}>
    <h3 id="attempt-result-heading">Current attempt</h3>
    <p role="status" aria-live="polite" aria-atomic="true"><strong>{labels[value?.status ?? "incomplete"]}</strong></p><details><summary>About this attempt</summary><p>{value?.reason ?? "This attempt is still in progress."}</p><p className="note">This describes this attempt, not skill mastery. Help remains available.</p></details>
  </section>;
}
