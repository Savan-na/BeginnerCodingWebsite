"use client";
import Link from "next/link";
import { useSyncExternalStore } from "react";
import { ContinuePractice } from "../session/continue-practice";
import { combinedHref, readPracticeNav } from "../practice/practice-nav";
import { validatedPracticePath } from "../practice/practice-content";
import { basicsOf, combinedOf } from "../../lib/practice/practice-policy";

const noSubscribe = () => () => {};
const navKey = () => { const n = readPracticeNav(); return `${n.basicId ?? ""}|${n.combinedId ?? ""}`; };

/**
 * The homepage's continue links in the top bar (decision 0011 §3): the last Quick Practice and the last Basics and
 * Combined problems opened on this browser. It is hidden when there is nothing to continue.
 */
export function ContinueStrip() {
  const key = useSyncExternalStore(noSubscribe, navKey, () => "|");
  const [basicId, combinedId] = key.split("|");
  const basic = basicsOf(validatedPracticePath).find((p) => p.id === basicId);
  const combined = combinedOf(validatedPracticePath).find((c) => c.id === combinedId);
  return <nav className="home-continue" aria-label="Continue where you left off">
    <ContinuePractice className="continue-practice" />
    {basic && <Link className="continue-practice" href={`/practice-path?problem=${encodeURIComponent(basic.id)}`}>Resume Basics <span>· {basic.title}</span></Link>}
    {combined && <Link className="continue-practice" href={combinedHref(combined.href)}>Resume Combined <span>· {combined.title}</span></Link>}
  </nav>;
}
