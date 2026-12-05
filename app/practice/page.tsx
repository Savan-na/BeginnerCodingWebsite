import Link from "next/link";

/** Orientation only: session creation still occurs through the existing session boundary. */
export default function Page() {
  return <main className="practice-entry">
    <Link className="quiet-link" href="/">← Back to home</Link>
    <section className="practice-intro" aria-labelledby="practice-title">
      <p className="eyebrow">Your next step</p><h1 id="practice-title">Quick Practice</h1>
      <p className="entry-description">You are about to start a short practice with 13 tasks.</p>
      <h2>In this practice, you may need to:</h2>
      <ul className="practice-checklist"><li>Choose an answer</li><li>Arrange code lines</li><li>Move indentation</li><li>Predict output</li><li>Write a short Python solution</li></ul>
      <p className="practice-reassurance">Each task will tell you exactly what to do.</p>
      <p className="note">Go at your own pace. You can use help, retry, and return to saved work. There is no countdown timer.</p>
      <Link className="button primary" href="/session?start=1">Start practice</Link>
      <p className="note">Prefer to go one rule at a time? <Link href="/practice-path">Open the practice path</Link>.</p>
    </section>
  </main>;
}
