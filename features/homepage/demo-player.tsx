"use client";
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";

/**
 * The homepage's feature demos (decision 0011 §3, PROMPTS 46–48): a scripted timeline of beats and a
 * pretend mouse pointer. A demo plays once when it scrolls into view, pauses while it is off screen
 * and can be replayed. With reduced motion it shows its final state with numbered step markers.
 * Demos are pictures of the real pages: nothing in them is typed, run or recorded.
 */
export interface Beat {
  /** The `data-at` name of the element the pointer moves to; omitted keeps it where it is. */
  to?: string;
  /** The pointer clicks when it arrives. */
  click?: boolean;
  /** How long this beat lasts before the next one starts. */
  ms: number;
}

const motionQuery = "(prefers-reduced-motion: reduce)";
const subscribeMotion = (onChange: () => void) => {
  const query = window.matchMedia(motionQuery);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};
export function useReducedMotion(): boolean {
  return useSyncExternalStore(subscribeMotion, () => window.matchMedia(motionQuery).matches, () => false);
}

/** A step marker (①②③) that appears only in the still, reduced-motion picture. */
export const Mark = ({ n }: { n: number }) => <span className="demo-mark" aria-hidden="true">{"①②③④⑤"[n - 1]}</span>;

export function DemoStage({ beats, name, children }: { beats: Beat[]; name: string; children: (pos: number) => ReactNode }) {
  const still = useReducedMotion();
  const last = beats.length - 1;
  const [pos, setPos] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [visible, setVisible] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const pointer = useRef<HTMLSpanElement>(null);
  const started = useRef(false);

  // Start the first time the demo is half in view; pause whenever it leaves the screen.
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const seen = new IntersectionObserver(([entry]) => {
      setVisible(entry.isIntersecting);
      if (entry.isIntersecting && !started.current) { started.current = true; setPlaying(true); }
    }, { threshold: 0.5 });
    seen.observe(el);
    return () => seen.disconnect();
  }, []);

  useEffect(() => {
    if (still || !playing || !visible) return;
    const timer = window.setTimeout(() => {
      if (pos >= last) setPlaying(false);
      else setPos(pos + 1);
    }, beats[pos].ms);
    return () => window.clearTimeout(timer);
  }, [still, playing, visible, pos, last, beats]);

  // Move the pointer to this beat's target. Targets are measured after the beat has been drawn.
  useLayoutEffect(() => {
    const box = stage.current, hand = pointer.current;
    if (!box || !hand) return;
    const target = beats[pos].to;
    const el = target ? box.querySelector<HTMLElement>(`[data-at="${target}"]`) : null;
    const outer = box.getBoundingClientRect();
    if (el) {
      const r = el.getBoundingClientRect();
      hand.style.translate = `${Math.round(r.left - outer.left + Math.min(r.width / 2, 40))}px ${Math.round(r.top - outer.top + r.height / 2)}px`;
    } else if (pos === 0) {
      hand.style.translate = `${Math.round(outer.width * 0.82)}px ${Math.round(outer.height * 0.85)}px`;
    }
  }, [pos, beats]);

  const shown = still ? last : pos;
  const replay = () => { setPos(0); setPlaying(true); };
  return <div className="demo">
    <div className="demo-stage" ref={stage} data-still={still || undefined} data-playing={(playing && !still) || undefined} aria-hidden="true">
      {children(shown)}
      <span className="demo-pointer" ref={pointer}>
        <svg viewBox="0 0 24 24" width="24" height="24"><path d="M5 3l14 8.2-6.3 1.4 3.6 6.9-2.6 1.3-3.5-6.9L5 18.2z" /></svg>
        {beats[pos].click && !still && <span key={pos} className="demo-ripple" />}
      </span>
    </div>
    {!still && <button type="button" className="demo-replay" onClick={replay} disabled={playing} aria-label={`Replay: ${name}`}>↻ Replay</button>}
  </div>;
}
