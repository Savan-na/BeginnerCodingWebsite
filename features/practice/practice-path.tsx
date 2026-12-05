"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { CombinedEntry, PracticePath, SingleConceptProblem } from "../../content/schema/practice";
import { basicsOf, combinedOf, firstUnfinished, nextBasic } from "../../lib/practice/practice-policy";
import { emptyPracticeRecord, isCompleted, openPracticeStore, withCompletion, type PracticeRecord } from "../../lib/persistence/practice-store";
import { pythonRules } from "../hints/python-rules";
import { SingleConceptProblemView } from "./single-concept-problem";

type Mode = "basics" | "combined";
type Storage = "loading" | "saved" | "unavailable";

/**
 * Practice path surface (decision 0007, Section 5.5). Opens on the first unfinished single-concept
 * problem. A Basics / Combined switch and a picker that closes after a choice. Nothing is locked,
 * and the only status is not started or completed.
 */
export function PracticePathView({ path }: { path: PracticePath }) {
  const basics = basicsOf(path), combined = combinedOf(path);
  const [mode, setMode] = useState<Mode>("basics");
  const [record, setRecord] = useState<PracticeRecord>(emptyPracticeRecord);
  const [storage, setStorage] = useState<Storage>("loading");
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [combinedId, setCombinedId] = useState(combined[0].id);
  const [pickerOpen, setPickerOpen] = useState(false);
  const pickerToggle = useRef<HTMLButtonElement>(null);
  const pickerPanel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let current = true;
    openPracticeStore().then(async (store) => { try { return await store.read(); } finally { store.close(); } })
      .then((stored) => { if (!current) return; setRecord(stored); setStorage("saved"); setCurrentId((id) => id ?? firstUnfinished(path, stored).id); })
      .catch(() => { if (!current) return; setStorage("unavailable"); setCurrentId((id) => id ?? basicsOf(path)[0].id); });
    return () => { current = false; };
  }, [path]);

  useEffect(() => {
    if (!pickerOpen) return;
    const outside = (event: PointerEvent) => {
      if (event.target instanceof Node && !pickerPanel.current?.contains(event.target) && !pickerToggle.current?.contains(event.target)) setPickerOpen(false);
    };
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") { setPickerOpen(false); pickerToggle.current?.focus(); } };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("pointerdown", outside); document.removeEventListener("keydown", escape); };
  }, [pickerOpen]);

  const complete = useCallback((problem: SingleConceptProblem) => {
    setRecord((r) => withCompletion(r, problem.id, problem.version));
    openPracticeStore().then(async (store) => { try { setRecord(await store.complete(problem.id, problem.version)); setStorage("saved"); } finally { store.close(); } })
      .catch(() => setStorage("unavailable"));
  }, []);

  const closePicker = () => { setPickerOpen(false); pickerToggle.current?.focus(); };
  const chooseBasic = (id: string) => { setMode("basics"); setCurrentId(id); closePicker(); };
  const chooseCombined = (id: string) => { setMode("combined"); setCombinedId(id); closePicker(); };

  const problem = basics.find((p) => p.id === currentId) ?? null;
  const group = problem ? path.basics.find((g) => g.problems.some((p) => p.id === problem.id))! : null;
  const rule = problem ? pythonRules.find((r) => r.id === problem.ruleId)! : null;
  const next = problem ? nextBasic(path, problem.id) : null;
  const entry = combined.find((c) => c.id === combinedId) ?? combined[0];
  const done = basics.filter((p) => isCompleted(record, p.id, p.version)).length;

  return <div className="practice-shell">
    <header className="practice-bar">
      <Link className="practice-home" href="/">← Home</Link>
      <h1>Practice path</h1>
      <div className="mode-switch" role="group" aria-label="Problem type">
        <button aria-pressed={mode === "basics"} onClick={() => setMode("basics")}>Basics <span className="mode-note">one rule</span></button>
        <button aria-pressed={mode === "combined"} onClick={() => setMode("combined")}>Combined <span className="mode-note">two or more</span></button>
      </div>
      <div className="picker">
        <button ref={pickerToggle} aria-expanded={pickerOpen} aria-controls="problem-picker" onClick={() => setPickerOpen(!pickerOpen)}>Choose problem ▾</button>
        {pickerOpen && <div ref={pickerPanel} id="problem-picker" className="picker-panel" data-testid="problem-picker">
          {mode === "basics" ? path.basics.map((g) => <section key={g.topic} aria-label={g.topic}>
            <h2>{g.topic}</h2>
            <ul>{g.problems.map((p) => <li key={p.id}><button aria-current={p.id === currentId ? "true" : undefined} onClick={() => chooseBasic(p.id)}>
              <span className="picker-status" data-done={isCompleted(record, p.id, p.version)} aria-hidden="true">{isCompleted(record, p.id, p.version) ? "✓" : "○"}</span>{p.title}
              <span className="sr-only">{isCompleted(record, p.id, p.version) ? ", completed" : ", not started"}</span></button></li>)}</ul>
          </section>) : path.combined.map((g) => <section key={g.topic} aria-label={g.topic}>
            <h2>{g.topic}</h2>
            <ul>{g.problems.map((c) => <li key={c.id}><button aria-current={c.id === entry.id ? "true" : undefined} onClick={() => chooseCombined(c.id)}>
              {c.title}<span className="picker-concepts">{c.concepts.join(" + ")}</span></button></li>)}</ul>
          </section>)}
        </div>}
      </div>
      <p className="practice-save" data-state={storage} role="status">{storage === "unavailable" ? "Progress is not saved on this browser." : storage === "saved" ? `${done} of ${basics.length} basics done · saved on this browser` : ""}</p>
    </header>
    {mode === "basics" ? (problem && group && rule
      ? <SingleConceptProblemView key={problem.id} problem={problem} topic={group.topic} rule={rule} completed={isCompleted(record, problem.id, problem.version)}
          onComplete={complete} nextTitle={next?.title ?? null} onNext={() => next && setCurrentId(next.id)} />
      : <p className="practice-loading" role="status">Finding your place…</p>)
      : <CombinedView entry={entry} />}
  </div>;
}

function CombinedView({ entry }: { entry: CombinedEntry }) {
  return <section className="practice-combined" aria-labelledby="combined-title" data-testid="combined-problem">
    <p className="eyebrow">Combined problem</p>
    <h2 id="combined-title">{entry.title}</h2>
    <ul className="concept-chips" aria-label="Uses">{entry.concepts.map((c) => <li key={c}>{c}</li>)}</ul>
    <p>This problem opens in the full workspace: the problem and its anatomy, a plan from words to code, the editor, Step Through and hints.</p>
    <Link className="button primary" href={entry.href}>Open problem →</Link>
  </section>;
}
