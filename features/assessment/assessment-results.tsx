import type { ProblemAssessment } from "../../lib/contracts/assessment";

const functionalLabels = { pass: "Pass", fail: "Not yet", "not-run": "Not checked yet", stale: "Needs a new Run", unavailable: "Not available" };
const conceptLabels = { pass: "Demonstrated", fail: "Not yet", uncertain: "Not certain", unavailable: "Not available" };

/** Presentation of two independent typed findings; no grading or completion policy here. */
export function AssessmentResults({ value }: { value: ProblemAssessment | null }) {
  if (!value) return <p role="status">Preparing the program checks…</p>;
  const { functional, concept } = value;
  return <div className="assessment-results">
    <section className="output-comparison" aria-labelledby="output-comparison-heading" data-testid="output-comparison">
      <h3 id="output-comparison-heading">Expected vs Observed</h3>
      <div><span>Expected standard output</span><pre>{functional.expectedStdout ?? "No verified output contract."}</pre></div>
      <div><span>Observed standard output</span><pre>{functional.observedStdout === null ? "No completed Run result." : functional.observedStdout || "(empty)"}</pre></div>
    </section>
    <section aria-labelledby="functional-result-heading" tabIndex={0} data-testid="functional-result" data-status={functional.status}>
      <h3 id="functional-result-heading">Functional result</h3>
      <p role="status" aria-live="polite" aria-atomic="true"><strong>{functionalLabels[functional.status]}</strong></p>
      <details><summary>About this functional result</summary><p>{functional.reason}</p>
        <p className="note">This task compares output exactly, including the final newline. Spaces, extra lines and extra messages are significant.</p>
      </details>
    </section>
    <section aria-labelledby="concept-result-heading" tabIndex={0} data-testid="concept-result" data-status={concept.status}>
      <h3 id="concept-result-heading">Concept result</h3>
      <p role="status" aria-live="polite" aria-atomic="true"><strong>{conceptLabels[concept.status]}</strong></p><details><summary>About this concept result</summary><p>{concept.reason}</p></details>
    </section>
  </div>;
}
