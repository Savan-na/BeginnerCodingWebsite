import Link from "next/link";
import { ContinueStrip } from "../features/homepage/continue-strip";
import { StageCarousel } from "../features/homepage/stage-carousel";
import { FeatureDemos } from "../features/homepage/feature-demos";
import { Roadmap } from "../features/homepage/roadmap";
import { SectionMotion } from "../features/homepage/section-motion";
import { OpenItems } from "../features/homepage/open-items";
import { QuickSceneDemos } from "../features/homepage/quick-scene-demos";
import { QuickShots } from "../features/homepage/quick-shots";

/**
 * Homepage (decision 0011 §3, revised in PROMPTS 42–48): Quick Start with a picture of the practice
 * page, the three training stages as a carousel, what each stage offers as short demos, then the road
 * through every topic, and at the bottom what is not finished yet (decision 0016). No scores.
 */
export default function Page() {
  return <main className="practice-page home-page">
    <SectionMotion />
    <header className="workspace-bar home-bar">
      <Link className="home-brand" href="/">Beginner Python</Link>
      <ContinueStrip />
      <a className="home-path-link" href="#practice-stages">Choose a stage</a>
    </header>
    <div className="home-inner">
      {/* The whole box opens Quick Practice: the Start link is stretched over it. */}
      <section className="quick-box" aria-labelledby="home-title" data-home-reveal="shown">
        <div className="quick-text">
          <h1 id="home-title">Learn Python by thinking in steps</h1>
          <p className="quick-sub">Start with 12 short questions to read and predict Python, then try a coding challenge.</p>
          <Link className="button primary quick-go" href="/session?new=1" data-testid="quick-start">Start Quick Practice</Link>
        </div>
        <QuickShots />
      </section>
      <StageCarousel />
      <QuickSceneDemos />
      <FeatureDemos />
      <section className="road-section" aria-labelledby="road-title" data-home-reveal="shown">
        <h2 id="road-title">Every topic, in order</h2>
        <Roadmap />
      </section>
      <OpenItems />
    </div>
  </main>;
}
