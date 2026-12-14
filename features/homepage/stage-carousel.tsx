"use client";
import Image from "next/image";
import Link from "next/link";
import { useRef, useState, type KeyboardEvent, type UIEvent } from "react";
import { Chevron } from "../ui/chevron";

/**
 * "Staged training" (decision 0011 §3, PROMPTS 46–48): pictures of the real Basics, Combined and
 * Advanced pages. Swipe or scroll sideways, use the arrows or dots, or press ← and → while it has
 * focus. Like Quick Start, the main button on the left opens the stage shown; the picture opens it too.
 */
const SLIDES = [
  { id: "basics", name: "Basics", who: "Practise one Python rule at a time.", href: "/practice-path", src: "/home/basics.jpg" },
  { id: "combined", name: "Combined", who: "Combine familiar rules to solve a problem, with help when needed.", href: "/problem/add-two-numbers?from=path", src: "/home/combined.jpg" },
  { id: "advanced", name: "Advanced", who: "Solve a longer problem and check it with different inputs.", href: "/practice-path/advanced", src: "/home/advanced.jpg" },
];

export function StageCarousel() {
  const [active, setActive] = useState(0);
  const track = useRef<HTMLDivElement>(null);
  // While a button or key scrolls the track, its passing positions must not change the stage shown,
  // or the main button could briefly open the wrong stage.
  const target = useRef<{ index: number; until: number | null } | null>(null);
  const go = (i: number) => {
    const next = (i + SLIDES.length) % SLIDES.length;
    const el = track.current;
    target.current = el && Math.abs(el.scrollLeft - next * el.clientWidth) >= 2 ? { index: next, until: null } : null;
    if (el) el.scrollTo({ left: next * el.clientWidth, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    setActive(next);
  };
  const onScroll = (e: UIEvent<HTMLDivElement>) => {
    const el = track.current;
    if (!el || !el.clientWidth) return;
    const at = Math.round(el.scrollLeft / el.clientWidth), moving = target.current;
    if (moving) moving.until ??= e.timeStamp + 1500;
    if (moving && e.timeStamp < moving.until!) { if (at === moving.index && Math.abs(el.scrollLeft - at * el.clientWidth) < 2) target.current = null; return; }
    target.current = null;
    setActive(at);
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === "ArrowRight") { e.preventDefault(); go(active + 1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); go(active - 1); }
  };
  const current = SLIDES[active];
  return <section id="practice-stages" tabIndex={-1} className="stages-box" aria-roledescription="carousel" aria-labelledby="stages-title" onKeyDown={onKey} data-testid="stage-carousel" data-home-reveal="shown">
    <div className="stages-text">
      <p className="quick-kicker">Staged training</p>
      <h2 id="stages-title">Basics, Combined, Advanced</h2>
      <div className="stages-tabs" role="group" aria-label="Choose a stage">
        {SLIDES.map((s, i) => <button key={s.id} type="button" aria-pressed={i === active} onClick={() => go(i)}>{s.name}</button>)}
      </div>
      <p className="stages-who" aria-live="polite">{current.who}</p>
      <Link className="button primary stages-go" href={current.href} data-testid="stage-open">Open {current.name}</Link>
    </div>
    <div className="stages-side">
      <div className="stages-view">
        <button type="button" className="stages-arrow" data-side="prev" aria-label="Previous stage" onClick={() => go(active - 1)}><Chevron direction="left" /></button>
        {/* Not a Tab stop: the stage buttons and arrows move it (browsers would otherwise focus the scroller itself). */}
        <div className="stages-track" ref={track} onScroll={onScroll} tabIndex={-1}>
          {SLIDES.map((s, i) => <Link key={s.id} href={s.href} className="stages-slide" aria-roledescription="slide" aria-label={`${s.name}: ${s.who} Open ${s.name}`} data-on={i === active || undefined} tabIndex={-1}>
            <span className="stages-shot"><Image unoptimized src={s.src} alt="" width={1440} height={900} sizes="(max-width: 960px) 100vw, 680px" priority={i === 0} /></span>
          </Link>)}
        </div>
        <button type="button" className="stages-arrow" data-side="next" aria-label="Next stage" onClick={() => go(active + 1)}><Chevron direction="right" /></button>
      </div>
      <div className="stages-dots" aria-hidden="true">{SLIDES.map((s, i) => <span key={s.id} data-on={i === active || undefined} />)}</div>
    </div>
  </section>;
}
