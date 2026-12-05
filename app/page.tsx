import Link from "next/link";
import { ChooseExample, ArrangeExample, ObserveExample } from "../features/homepage/feature-examples";
import { ActivityIcon } from "../features/interactions/task-guidance";
import { InteractiveProgrammingExplainer } from "../features/homepage/interactive-programming-explainer";
import { homepageExample } from "../features/homepage/example";

export default function Page() {
  return <main className="landing-page">
    <header className="landing-hero">
      <div className="hero-copy">
        <p className="eyebrow">Beginner Python · Learn at your pace</p>
        <h1>Learn Python by thinking in steps</h1>
        <p className="hero-description">Short practice activities that help beginners understand what to do, what order to follow, and how code runs.</p>
        <div className="controls hero-actions">
          <Link className="button primary" href="/practice">Start Quick Practice</Link>
          <Link className="button secondary" href="/practice-path">Practise one rule at a time</Link>
          <a className="quiet-link" href="#how-it-works">See how it works</a>
        </div>
        <p className="note">No account needed. Help is available whenever you need it.</p>
      </div>
      <InteractiveProgrammingExplainer example={homepageExample()}/>
    </header>
    <section className="landing-section" aria-labelledby="activities-title">
      <p className="eyebrow">What you will do</p><h2 id="activities-title">Practise in a few different ways</h2>
      <div className="activity-cards">
        <article><div className="feature-visual" data-asset-slot="choose"><ActivityIcon kind="select"/></div><h3>Choose the next step</h3><p>Choose an answer and check your thinking.</p><ChooseExample/></article>
        <article><div className="feature-visual" data-asset-slot="arrange"><ActivityIcon kind="arrange"/></div><h3>Arrange the code</h3><p>Move code lines into order and place the loop body.</p><ArrangeExample/></article>
        <article><div className="feature-visual" data-asset-slot="observe"><ActivityIcon kind="observe"/></div><h3>Run and observe</h3><p>Run real Python and watch how values change.</p><ObserveExample/></article>
      </div>
    </section>
    <section className="before-start landing-section" aria-labelledby="before-title">
      <div><p className="eyebrow">Before you start</p><h2 id="before-title">A little practice, at your pace</h2></div>
      <ul><li>13 short tasks</li><li>Mixed task types</li><li>One full coding task</li><li>Help is available</li><li>No countdown timer</li></ul>
    </section>
  </main>;
}
