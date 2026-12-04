"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { demoStages, stageAt, mappedCards, mappedPhrase, demoFrame, type DemoExample, type DemoStage } from "../../lib/homepage/demo";
import { changeArrangement } from "../../lib/content/code-arrange";
import type { CardPosition } from "../../lib/contracts/code-arrange";
import { CodeArrangeSession, type LabExecution } from "../interactions/code-arrange-session";
import { DemoCodeCards } from "./demo-code-cards";
import { generateSource } from "../../lib/content/code-arrange";
import { DemoUnderstanding } from "./demo-understanding";
import { DemoExecution } from "./demo-execution";

export function InteractiveProgrammingExplainer({ example }: { example: DemoExample }) {
  const [stage, setStage] = useState<DemoStage>("READ"), [cards, setCards] = useState<CardPosition[]>(example.arrangement.initial);
  const [mappingId, setMappingId] = useState(example.problem.mappings[0].id), [execution, setExecution] = useState<LabExecution | null>(null), [announcement, setAnnouncement] = useState("");
  const session = useRef<CodeArrangeSession | null>(null), liveCards = useRef(cards), tabs = useRef<Array<HTMLButtonElement | null>>([]);
  useEffect(() => {
    // This adapter has no storage, timing, assistance or learning-event dependencies.
    const adapter = new CodeArrangeSession(example.arrangement, liveCards.current, setExecution, undefined, false);
    session.current = adapter;
    const leave = () => session.current?.dispose();
    // Stop before Next changes the URL; passive unmount cleanup can run after the new page is visible.
    const enterPractice = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href="/practice"]') : null;
      if (!link || (link.target && link.target !== "_self")) return;
      session.current?.action("pause");
      session.current?.stop();
    };
    const restore = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      session.current = new CodeArrangeSession(example.arrangement, liveCards.current, setExecution, undefined, false);
      setExecution(null);
    };
    window.addEventListener("pagehide", leave);
    window.addEventListener("pageshow", restore);
    document.addEventListener("click", enterPractice, true);
    return () => { window.removeEventListener("pagehide", leave); window.removeEventListener("pageshow", restore); document.removeEventListener("click", enterPractice, true); session.current?.dispose(); session.current = null; };
  }, [example]);
  useEffect(() => {
    const replay = execution?.replay;
    if (!replay?.playing || !replay.trace) return;
    const interval = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 2000 : 1500;
    const timer = setInterval(() => session.current?.action("tick", replay.trace!.runId), interval);
    return () => clearInterval(timer);
  }, [execution?.replay]);
  const chooseStage = (next: DemoStage) => { session.current?.action("pause"); if (next !== "RUN") session.current?.stop(); setStage(next); };
  const move = (id: string, action: "up" | "down" | "indent" | "outdent") => {
    const next = changeArrangement(example.arrangement, liveCards.current, id, action);
    liveCards.current = next; session.current?.rearrange(next); setCards(next);
    const index = next.findIndex(c => c.id === id); setAnnouncement(`${id} line: position ${index + 1}, indentation depth ${next[index].depth}.`);
  };
  const reset = () => { const next = example.arrangement.initial.map(c => ({ ...c })); liveCards.current = next; session.current?.rearrange(next); setCards(next); setStage("READ"); setMappingId(example.problem.mappings[0].id); setAnnouncement("Demo reset. Your learning history has not changed."); };
  const mapping = example.problem.mappings.find(m => m.id === mappingId)!;
  const linked = mappedCards(example, mappingId), frame = demoFrame(example, cards, execution);
  const promptParts: Array<{ text: string; id?: string }> = [];
  let cursor = 0;
  for (const item of [...example.problem.mappings].sort((a, b) => example.problem.prompt.indexOf(a.exactPhrase) - example.problem.prompt.indexOf(b.exactPhrase))) {
    const start = example.problem.prompt.indexOf(item.exactPhrase);
    promptParts.push({ text: example.problem.prompt.slice(cursor, start) }, { text: item.exactPhrase, id: item.id }); cursor = start + item.exactPhrase.length;
  }
  promptParts.push({ text: example.problem.prompt.slice(cursor) });
  return <section id="how-it-works" tabIndex={-1} className="programming-demo" data-asset-slot="hero" data-testid="programming-demo" data-stage={stage} aria-labelledby="demo-title">
    <p className="eyebrow">Explore an example · No score, no saved activity</p><h2 id="demo-title">From words to working Python</h2>
    <div className="demo-stepper" role="tablist" aria-label="Programming demonstration stages">{demoStages.map((s, index) => <button key={s} ref={el => { tabs.current[index] = el; }} role="tab" aria-label={s} id={`demo-tab-${s}`} aria-controls="demo-panel" aria-selected={stage === s} tabIndex={stage === s ? 0 : -1} onClick={() => chooseStage(s)} onKeyDown={e => {
      if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
      e.preventDefault(); const next = e.key === "Home" ? demoStages[0] : e.key === "End" ? demoStages[3] : stageAt(index + (e.key === "ArrowRight" ? 1 : -1));
      chooseStage(next); tabs.current[demoStages.indexOf(next)]?.focus();
    }}><span aria-hidden="true">{index + 1}</span>{s}{stage === s && <span className="sr-only">Current stage</span>}</button>)}</div>
    <div id="demo-panel" role="tabpanel" tabIndex={0} aria-labelledby={`demo-tab-${stage}`}>
      {stage === "READ" && <><p className="demo-action">Read the problem. Select a phrase to see what it means in code.</p><p className="demo-prompt">{promptParts.map((part, i) => part.id ? <button key={part.id} aria-pressed={mappingId === part.id} onFocus={() => setMappingId(part.id!)} onClick={() => setMappingId(part.id!)}>{part.text}</button> : <span key={i}>{part.text}</span>)}</p><div className="demo-mapping"><div aria-live="polite"><span className="demo-role">{mapping.role}</span><p data-testid="demo-meaning">{mapping.meaning}</p><p className="note">{example.problem.pseudocode.filter(p => mapping.pseudocodeIds.includes(p.id)).map(p => p.text).join(" ")}</p></div><DemoCodeCards example={example} cards={example.arrangement.cards.map(c => ({ id: c.id, depth: c.depth }))} highlighted={linked} onSelect={id => { const phrase = mappedPhrase(example, id); if (phrase) setMappingId(phrase); }}/></div><button className="primary" onClick={() => chooseStage("ARRANGE")}>Try arranging the lines</button></>}
      {stage === "ARRANGE" && <><p className="demo-action">Put the lines in the correct order. Then indent the line that belongs inside the loop.</p><DemoCodeCards example={example} cards={cards} onMove={move}/><p className="note">Try any order. Python will show what happens when you run it.</p><button className="primary" onClick={() => chooseStage("RUN")}>See it run</button></>}
      {stage === "RUN" && <><DemoExecution example={example} cards={cards} execution={execution} onRun={() => { session.current?.rearrange(liveCards.current); session.current?.play(); }} onStop={() => session.current?.stop()} onReplay={action => action === "play" ? session.current?.play() : session.current?.action(action)}/><button className="button secondary" onClick={() => chooseStage("UNDERSTAND")}>Connect the whole idea</button></>}
      {stage === "UNDERSTAND" && <><p className="demo-action">A problem becomes code. Running the code shows how values change.</p><DemoUnderstanding source={generateSource(example.arrangement, cards).source} result={frame?.result ?? null} currentLine={frame?.line?.line ?? null}/><Link className="button primary" href="/practice">Start Quick Practice</Link></>}
    </div><button className="quiet demo-reset" onClick={reset}>Reset demo</button><span role="status" className="sr-only" aria-live="polite">{announcement}</span>
  </section>;
}
