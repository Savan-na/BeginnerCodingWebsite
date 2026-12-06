"use client";
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { validatedAdvancedProblems, validatedPracticePath } from "../practice/practice-content";
import { combinedHref } from "../practice/practice-nav";
import { combinedOf } from "../../lib/practice/practice-policy";
import { Chevron } from "../ui/chevron";
import { emptyPracticeRecord, isCompleted, openPracticeStore, type PracticeRecord } from "../../lib/persistence/practice-store";

/**
 * The homepage learning road (decision 0011 §3 revised): Quick Practice, every Basics topic in
 * learning order, then Combined and Advanced, drawn as one winding path. A topic lights up when all
 * its Basics problems are finished on this device; "next" marks the first topic that is not. There
 * are no percentages or scores.
 *
 * To make it livelier (PROMPTS 51): each stone shows a small piece of Python for its topic, the road
 * draws itself as the page scrolls, a traveller follows it, and each stop pops up as it is reached.
 * Hovering or focusing a stop shows one example line and its first problems. With reduced motion the
 * whole road is drawn at once and there is no traveller.
 */
interface Stop { id: string; label: string; href: string; mark: string; code?: string; items: string[]; kind: "start" | "topic" | "combined" | "advanced"; problems?: { id: string; version: number }[]; meta: string }

/** A short piece of Python on each topic's stone, and one example line for its card. */
const TOPIC_LOOK: Record<string, { mark: string; code: string }> = {
  Sequence: { mark: "1›2", code: "stars = 8\nprint(stars)" },
  Variables: { mark: "x =", code: "score = 0" },
  Numbers: { mark: "+ *", code: "print(2 + 3 * 4)" },
  "Output and text": { mark: "print", code: "print(\"Hi\", name)" },
  Lists: { mark: "[ ]", code: "nums = [3, 1, 4]" },
  Loops: { mark: "for", code: "for n in nums:" },
  Choices: { mark: "if", code: "if age >= 18:" },
  "More loops": { mark: "while", code: "while n > 0:" },
  "Text tools": { mark: ".up", code: "word.upper()" },
  Functions: { mark: "def", code: "def cheer(name):" },
  Collections: { mark: "{ }", code: "ages = {\"Ana\": 9}" },
  Programs: { mark: "try", code: "try:\n    x = int(text)" },
  Notes: { mark: "#", code: "# why this works" },
};

const path = validatedPracticePath;
const BASICS_COUNT = path.basics.reduce((n, g) => n + g.problems.length, 0);
const STOPS: Stop[] = [
  { id: "start", label: "Quick Practice", href: "/session?new=1", mark: "▶", items: ["12 distinct interactions"], kind: "start", meta: "12 tasks" },
  ...path.basics.map((g, i): Stop => ({ id: `topic-${i}`, label: g.topic, href: `/practice-path?problem=${encodeURIComponent(g.problems[0].id)}`, mark: TOPIC_LOOK[g.topic]?.mark ?? String(i + 1), code: TOPIC_LOOK[g.topic]?.code, items: g.problems.slice(0, 3).map((p) => p.title), kind: "topic", problems: g.problems.map((p) => ({ id: p.id, version: p.version })), meta: `${g.problems.length} ${g.problems.length === 1 ? "problem" : "problems"}` })),
  { id: "combined", label: "Combined", href: combinedHref(combinedOf(path)[0].href), mark: "◆", items: combinedOf(path).slice(0, 3).map((c) => c.title), kind: "combined", meta: `${combinedOf(path).length} problems` },
  { id: "advanced", label: "Advanced", href: "/practice-path/advanced", mark: "★", items: validatedAdvancedProblems.slice(0, 3).map((p) => p.title), kind: "advanced", problems: validatedAdvancedProblems.map((p) => ({ id: p.id, version: p.version })), meta: `${validatedAdvancedProblems.length} problems` },
];

/** Layout in a 1000-wide board: four stops per row, rows alternating direction. */
const COLS = 4, W = 1000, ROW = 150, TOP = 75;
const COL_X = [125, 375, 625, 875];
const points = STOPS.map((_, i) => { const row = Math.floor(i / COLS), col = i % COLS; return { x: COL_X[row % 2 ? COLS - 1 - col : col], y: TOP + row * ROW }; });
const H = TOP * 2 + (Math.ceil(STOPS.length / COLS) - 1) * ROW;
const road = points.map((p, i) => {
  if (i === 0) return `M ${p.x} ${p.y}`;
  const prev = points[i - 1];
  if (prev.y === p.y) return `L ${p.x} ${p.y}`;
  const out = prev.x > W / 2 ? 95 : -95;
  return `C ${prev.x + out} ${prev.y} ${p.x + out} ${p.y} ${p.x} ${p.y}`;
}).join(" ");

/** How far along the road (0–1) each stop sits, from the drawn path. */
function stopShares(el: SVGPathElement): number[] {
  const total = el.getTotalLength(), samples = 400;
  const along = Array.from({ length: samples + 1 }, (_, k) => { const at = (k / samples) * total; const pt = el.getPointAtLength(at); return { at, x: pt.x, y: pt.y }; });
  return points.map((p) => along.reduce((best, q) => Math.hypot(q.x - p.x, q.y - p.y) < Math.hypot(best.x - p.x, best.y - p.y) ? q : best).at / total);
}

export function Roadmap() {
  const [record, setRecord] = useState<PracticeRecord>(emptyPracticeRecord);
  const [reached, setReached] = useState(STOPS.length);
  const board = useRef<HTMLDivElement>(null);
  const line = useRef<SVGPathElement>(null);
  const traveller = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    let live = true;
    openPracticeStore().then(async (store) => { try { const r = await store.read(); if (live) setRecord(r); } finally { store.close(); } }).catch(() => { /* the road still works without saved progress */ });
    return () => { live = false; };
  }, []);
  // The road follows the scroll, so it is fully drawn by the end of the page.
  useEffect(() => {
    const box = board.current, road = line.current, dot = traveller.current;
    if (!box || !road || !dot || window.matchMedia("(prefers-reduced-motion: reduce)").matches || !window.matchMedia("(min-width: 761px)").matches) return;
    const shares = stopShares(road), total = road.getTotalLength();
    let frame = 0;
    const update = () => {
      frame = 0;
      // From the board's top reaching 85% of the screen to its end reaching 85%, or the page's end if that comes first.
      const r = box.getBoundingClientRect(), view = window.innerHeight, y = window.scrollY;
      const start = y + r.top - view * 0.85, maxY = document.documentElement.scrollHeight - view;
      const end = Math.min(y + r.bottom - view * 0.85, maxY);
      const p = end <= start ? 1 : Math.max(0, Math.min(1, (y - start) / (end - start)));
      box.style.setProperty("--p", p.toFixed(4));
      const pt = road.getPointAtLength(p * total);
      dot.style.left = `${(pt.x / W) * 100}%`; dot.style.top = `${(pt.y / H) * 100}%`;
      setReached(shares.filter((sh) => sh <= p + 0.002).length);
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    box.dataset.live = "true";
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => { window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); cancelAnimationFrame(frame); delete box.dataset.live; };
  }, []);
  const done = (s: Stop) => !!s.problems && s.problems.every((p) => isCompleted(record, p.id, p.version));
  const started = record.completed.length > 0;
  const next = started ? STOPS.findIndex((s) => s.kind === "topic" && !done(s)) : 0;
  const doneCount = (s: Stop) => s.problems?.filter((p) => isCompleted(record, p.id, p.version)).length ?? 0;
  /** The small line under a stop: its size, or how much of it is finished on this device. Plain counts, no percentages. */
  const metaOf = (s: Stop) => {
    const n = doneCount(s), total = s.problems?.length ?? 0;
    return total && n === total ? `✓ all ${total} done` : n ? `${n} of ${total} done` : s.meta;
  };
  const nextStop = next >= 0 ? STOPS[next] : null;
  return <div className="roadmap" data-testid="roadmap">
    <div className="road-info" data-testid="road-info">
      <p className="road-facts">
        <span><b>{path.basics.length}</b> Basics topics</span>
        <span><b>{BASICS_COUNT}</b> Basics problems</span>
        <span><b>{combinedOf(path).length}</b> Combined</span>
        <span><b>{validatedAdvancedProblems.length}</b> Advanced</span>
      </p>
      <p className="road-legend">
        <span><i className="legend-done" aria-hidden="true" />Finished on this device</span>
        <span><i className="legend-next" aria-hidden="true" />Next</span>
        <span>Nothing is locked: start at any stop.</span>
      </p>
      {nextStop && <Link className="road-next" href={nextStop.href} data-testid="road-next">{started ? `Next: ${nextStop.label}` : "Start with Quick Practice"}<Chevron direction="right" /></Link>}
    </div>
    <div className="road-board" ref={board} style={{ "--road-ratio": `${W} / ${H}` } as CSSProperties}>
      <svg className="road-svg" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <path className="road-bed" d={road} />
        <path className="road-line" ref={line} d={road} pathLength={1} />
      </svg>
      <span className="road-traveller" ref={traveller} aria-hidden="true" />
      <ol className="road-stops">
        {STOPS.map((s, i) => {
          const p = points[i], col = COL_X.indexOf(p.x);
          return <li key={s.id} className="road-stop" data-kind={s.kind} data-done={done(s) || undefined} data-next={i === next || undefined} data-reached={i < reached || undefined} data-edge={col === 0 ? "left" : col === COLS - 1 ? "right" : undefined}
            style={{ left: `${(p.x / W) * 100}%`, top: `${(p.y / H) * 100}%`, "--i": i } as CSSProperties}>
            <Link href={s.href} className="stop-link">
              <span className="stop-stone" aria-hidden="true">{s.mark}{s.kind === "topic" && <span className="stop-num">{i}</span>}</span>
              <span className="stop-label">{s.label}{done(s) && <span className="sr-only"> (finished)</span>}{i === next && <span className="sr-only"> (next)</span>}</span>
              <span className="stop-meta">{metaOf(s)}</span>
            </Link>
            <div className="stop-card">
              <p className="stop-card-head"><strong>{s.label}</strong> · {s.meta}</p>
              {s.code &&<pre className="stop-code" aria-hidden="true">{s.code}</pre>}
              <ul aria-label={`${s.label} includes`}>{s.items.map((t) => <li key={t}>{t}</li>)}</ul>
            </div>
          </li>;
        })}
      </ol>
    </div>
  </div>;
}
