"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore, type MouseEvent, type ReactNode } from "react";
import { z } from "zod";
import type { PracticePath } from "../../content/schema/practice";
import { combinedOf } from "../../lib/practice/practice-policy";
import { validatedAdvancedProblems, validatedPracticePath } from "./practice-content";
import { Chevron } from "../ui/chevron";

/**
 * Practice path navigation (decision 0007, Section 5.5 and Amendment A; owner plan PROMPTS 15–16).
 * Remembers the last Basics, Combined and Advanced problem on this browser. That is a navigation
 * preference like panel sizes, not learning evidence.
 */
const NAV_KEY = "beginner-coding-practice-nav-v1";
const navSchema = z.strictObject({ basicId: z.string().optional(), combinedId: z.string().optional(), advancedId: z.string().optional() });
export type PracticeNav = z.infer<typeof navSchema>;

export function readPracticeNav(): PracticeNav {
  try { const parsed = navSchema.safeParse(JSON.parse(localStorage.getItem(NAV_KEY) ?? "{}")); return parsed.success ? parsed.data : {}; } catch { return {}; }
}
export function rememberPracticeNav(change: PracticeNav) {
  try { localStorage.setItem(NAV_KEY, JSON.stringify({ ...readPracticeNav(), ...change })); } catch { /* optional */ }
}
/** Combined problems open their workspace with ?from=path, which shows the way back. */
export const combinedHref = (href: string) => `${href}?from=path`;
/** The combined problem the learner opened last, or the first one. */
export function combinedTarget(path: PracticePath, nav: PracticeNav = readPracticeNav()): string {
  const all = combinedOf(path);
  return combinedHref((all.find((c) => c.id === nav.combinedId) ?? all[0]).href);
}
const navSubscribe = (change: () => void) => { window.addEventListener("storage", change); return () => window.removeEventListener("storage", change); };
/** The Combined link target: first combined problem on the server, the last opened one in the browser. */
export function useCombinedTarget(path: PracticePath) {
  return useSyncExternalStore(navSubscribe, () => combinedTarget(path), () => combinedTarget(path, {}));
}

export type PracticeMode = "basics" | "combined" | "advanced";
export const ADVANCED_HREF = "/practice-path/advanced";

/** Basics | Combined | Advanced as links: switching opens that kind of problem directly. */
export function ModeSwitch({ current, combinedHrefValue }: { current: PracticeMode; combinedHrefValue: string }) {
  return <nav className="mode-switch" aria-label="Problem type">
    <Link href="/practice-path" aria-current={current === "basics" ? "page" : undefined} data-testid="mode-basics">Basics <span className="mode-note">one rule</span></Link>
    <Link href={combinedHrefValue} aria-current={current === "combined" ? "page" : undefined} data-testid="mode-combined">Combined <span className="mode-note">two or more</span></Link>
    <Link href={ADVANCED_HREF} aria-current={current === "advanced" ? "page" : undefined} data-testid="mode-advanced">Advanced <span className="mode-note">functions, classes, files</span></Link>
  </nav>;
}

/** Choose problem opens a list; any choice inside it, Escape or a click outside closes it. */
export function PickerMenu({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null), panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      if (event.target instanceof Node && !panel.current?.contains(event.target) && !toggle.current?.contains(event.target)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") { setOpen(false); toggle.current?.focus(); } };
    document.addEventListener("pointerdown", outside); document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("pointerdown", outside); document.removeEventListener("keydown", escape); };
  }, [open]);
  const chosen = (event: MouseEvent) => {
    if (event.target instanceof Element && event.target.closest("a, button")) { setOpen(false); toggle.current?.focus(); }
  };
  return <div className="picker">
    <button ref={toggle} aria-expanded={open} aria-controls="problem-picker" onClick={() => setOpen(!open)}>Choose problem <Chevron direction={open ? "up" : "down"} /></button>
    {open && <div ref={panel} id="problem-picker" className="picker-panel" data-testid="problem-picker" onClick={chosen}>{children}</div>}
  </div>;
}

/** Combined problems as links, grouped by topic. */
export function CombinedLinks({ path, currentHref }: { path: PracticePath; currentHref?: string }) {
  return <>{path.combined.map((g) => <section key={g.topic} aria-label={`Combined: ${g.topic}`}>
    <h2>Combined · {g.topic}</h2>
    <ul>{g.problems.map((c) => <li key={c.id}><Link href={combinedHref(c.href)} aria-current={c.href === currentHref ? "page" : undefined} onClick={() => rememberPracticeNav({ combinedId: c.id })}>
      {c.title}<span className="picker-concepts">{c.concepts.join(" + ")}</span></Link></li>)}</ul>
  </section>)}</>;
}

/** Advanced problems as links from the other pickers; choosing one opens it on the Advanced page. */
export function AdvancedLinks() {
  return <section aria-label="Advanced problems">
    <h2>Advanced</h2>
    <ul>{validatedAdvancedProblems.map((p) => <li key={p.id}><Link href={ADVANCED_HREF} onClick={() => rememberPracticeNav({ advancedId: p.id })}>
      {p.title}<span className="picker-concepts">{p.concepts.join(" + ")}</span></Link></li>)}</ul>
  </section>;
}

const noSubscribe = () => () => {};
const arrivedFromPath = () => new URLSearchParams(window.location.search).get("from") === "path";

const HomeIcon = () => <svg aria-hidden="true" viewBox="0 0 16 16" width="14" height="14"><path d="M8 2 2 7v7h4v-4h4v4h4V7z" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" /></svg>;

/**
 * The shared left end of every learner title bar (owner review, PROMPTS 17): Home, then Practice path,
 * Basics | Combined | Advanced and Choose problem, always in this order and position. `path` is omitted when a
 * page has no practice path context; Home alone is then shown.
 */
export function SiteNav({ path }: { path?: { current: PracticeMode; combinedHrefValue: string; picker: ReactNode; title: "heading" | "link" } }) {
  return <nav className="site-nav" aria-label="Site">
    <Link className="nav-home" href="/"><HomeIcon />Home</Link>
    {path && <div className="practice-path-bar" data-testid="practice-path-bar">
      {path.title === "heading" ? <h1 className="nav-path">Practice path</h1> : <Link className="nav-path" href="/practice-path">Practice path</Link>}
      <ModeSwitch current={path.current} combinedHrefValue={path.combinedHrefValue} />
      <PickerMenu>{path.picker}</PickerMenu>
    </div>}
  </nav>;
}

/** The workspace's left end: Home always; the practice path controls when the learner came from it. */
export function WorkspaceNav() {
  const path = validatedPracticePath, href = usePathname();
  const fromPath = useSyncExternalStore(noSubscribe, arrivedFromPath, () => false);
  const entry = combinedOf(path).find((c) => c.href === href);
  useEffect(() => { if (fromPath && entry) rememberPracticeNav({ combinedId: entry.id }); }, [fromPath, entry]);
  return <SiteNav path={fromPath ? { current: "combined", combinedHrefValue: combinedHref(href), picker: <><CombinedLinks path={path} currentHref={href} /><AdvancedLinks /></>, title: "link" } : undefined} />;
}

/**
 * Next problem on a Combined workspace opened from the practice path (decision 0010): the next
 * Combined problem in path order, or null outside the path or on the last one.
 */
export function useNextCombined(): { href: string; title: string } | null {
  const href = usePathname();
  const fromPath = useSyncExternalStore(noSubscribe, arrivedFromPath, () => false);
  if (!fromPath) return null;
  const all = combinedOf(validatedPracticePath), at = all.findIndex((c) => c.href === href);
  const next = at === -1 ? undefined : all[at + 1];
  return next ? { href: combinedHref(next.href), title: next.title } : null;
}
