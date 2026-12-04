import type { ProblemAssessment } from "../../lib/contracts/assessment";

// Plain-language presentation (decision 0006, D5). Statuses and their meaning are unchanged.
const functionalLabels = { pass: "It works", fail: "Not yet: the output is different", "not-run": "Not checked yet", stale: "Run again to check this version", unavailable: "Not available" };
const conceptLabels = { pass: "You used the idea", fail: "Not practised yet", uncertain: "Not sure yet", unavailable: "Not available" };

/** Presentation of two independent typed findings; no grading or completion policy here. */
export function AssessmentResults({ value }: { value: ProblemAssessment | null }) {
  if (!value) return <p role="status">Preparing the program checks…</p>;
  const { functional, concept } = value;
  return <div className="assessment-results">
    <section className="output-comparison" aria-labelledby="output-comparison-heading" data-testid="output-comparison">
      <h3 id="output-comparison-heading">Expected vs your output</h3>
      <div><span>Expected</span><pre>{functional.expectedStdout ?? "No verified output contract."}</pre></div>
      <div><span>Your program printed</span><pre>{functional.observedStdout === null ? "No completed Run result." : functional.observedStdout || "(empty)"}</pre></div>
    </section>
    <section aria-labelledby="functional-result-heading" tabIndex={0} data-testid="functional-result" data-status={functional.status}>
      <h3 id="functional-result-heading">Output check</h3>
      <p role="status" aria-live="polite" aria-atomic="true"><strong>{functionalLabels[functional.status]}</strong></p>
      <details><summary>Why?</summary><p>{functional.reason}</p>
        <p className="note">This task compares output exactly, including the final newline. Spaces, extra lines and extra messages count.</p>
      </details>
    </section>
    <section aria-labelledby="concept-result-heading" tabIndex={0} data-testid="concept-result" data-status={concept.status}>
      <h3 id="concept-result-heading">Concept check</h3>
      <p role="status" aria-live="polite" aria-atomic="true"><strong>{conceptLabels[concept.status]}</strong></p>
      {concept.status === "pass" ? <details><summary>Why?</summary><p>{concept.reason}</p></details> : <p className="result-reason">{concept.reason}</p>}
    </section>
  </div>;
}
