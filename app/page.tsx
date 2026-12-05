import Image from "next/image";
import Link from "next/link";
import { ContinueStrip } from "../features/homepage/continue-strip";
import { StageCarousel } from "../features/homepage/stage-carousel";
import { FeatureDemos } from "../features/homepage/feature-demos";
import { Roadmap } from "../features/homepage/roadmap";

/**
 * Homepage (decision 0011 §3, revised in PROMPTS 42–48): Quick Start with a picture of the practice
 * page, the three training stages as a carousel, what each stage offers as short demos, then the road
 * through every topic. No scores.
 */
export default function Page() {
  return <main className="practice-page home-page">
    <header className="workspace-bar home-bar">
      <Link className="home-brand" href="/">Beginner Python</Link>
      <ContinueStrip />
      <Link className="home-path-link" href="/practice-path">Practice path</Link>
    </header>
    <div className="home-inner">
      {/* The whole box opens Quick Practice: the Start link is stretched over it. */}
      <section className="quick-box" aria-labelledby="home-title">
        <div className="quick-text">
          <p className="quick-kicker">Quick Start</p>
          <h1 id="home-title">Learn Python by thinking in steps</h1>
          <p className="quick-sub">13 short tasks, one idea at a time. About ten minutes.</p>
          <Link className="button primary quick-go" href="/session?new=1" data-testid="quick-start">Start Quick Practice</Link>
        </div>
        <div className="quick-shot"><Image src="/home/quick.jpg" alt="" width={1000} height={830} sizes="(max-width: 760px) 90vw, 560px" priority /></div>
      </section>
      <StageCarousel />
      <FeatureDemos />
      <section className="road-section" aria-labelledby="road-title">
        <h2 id="road-title">Every topic, in order</h2>
        <Roadmap />
      </section>
    </div>
  </main>;
}
