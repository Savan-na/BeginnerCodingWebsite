import type { AttemptClassification } from "../../lib/contracts/attempt-classification";
// Plain-language label first, internal evidence label second (decision 0006, D5). Classification policy is unchanged.
const labels = { incomplete: "Incomplete", independent: "Independent", "guided-independent": "Guided Independent", supported: "Supported" };
const plain = {
  incomplete: ["Not finished yet", "Finishing means the output check and the concept check both pass."],
  independent: ["Solved on your own", "No code was shown to you in this attempt."],
  "guided-independent": ["Solved with a little help", "Code was shown to you once in this attempt. Next time, try it on your own."],
  supported: ["Solved with help", "Code was shown to you more than once. That is fine; a similar task later lets you practise with less help."],
} as const;

export function AttemptResult({ value }: { value: AttemptClassification | null }) {
  const status = value?.status ?? "incomplete";
  return <section className="attempt-result" aria-labelledby="attempt-result-heading" tabIndex={0} data-testid="attempt-result"
    data-status={status} data-revealing-requests={value?.revealingRequestCount ?? 0}>
    <h3 id="attempt-result-heading">This attempt</h3>
    <p role="status" aria-live="polite" aria-atomic="true"><strong>{plain[status][0]}</strong> · {labels[status]}</p>
    <p className="attempt-plain">{plain[status][1]}</p>
    <details><summary>About this attempt</summary><p>{value?.reason ?? "This attempt is still in progress."}</p><p className="note">This describes this attempt, not skill mastery. Help remains available.</p></details>
  </section>;
}
