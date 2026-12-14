"use client";
import { LayoutPicker } from "../problem/layout-picker";
import { useCallback, useEffect, useState } from "react";
import type { PracticePath, SingleConceptProblem } from "../../content/schema/practice";
import { basicsOf, firstUnfinished, nextBasic } from "../../lib/practice/practice-policy";
import { emptyPracticeRecord, isCompleted, openPracticeStore, withCompletion, type PracticeRecord } from "../../lib/persistence/practice-store";
import { pythonRules } from "../hints/python-rules";
import { AdvancedLinks, CombinedLinks, SiteNav, readPracticeNav, rememberPracticeNav, useCombinedTarget } from "./practice-nav";
import { SingleConceptProblemView } from "./single-concept-problem";
import { ProblemTitle } from "../problem/workspace-parts";

type Storage = "loading" | "saved" | "unavailable";

/**
 * Practice path, Basics (decision 0007, Section 5.5). Opens on the problem the learner was last on,
 * or the first unfinished one. Combined is a link that opens a combined workspace directly.
 * Nothing is locked, and the only status is not started or completed.
 */
export function PracticePathView({ path }: { path: PracticePath }) {
  const basics = basicsOf(path);
  const [record, setRecord] = useState<PracticeRecord>(emptyPracticeRecord);
  const [storage, setStorage] = useState<Storage>("loading");
  const [currentId, setCurrentId] = useState<string | null>(null);
  const combinedTarget = useCombinedTarget(path);

  useEffect(() => {
    let current = true;
    // The homepage topic map links to a topic's first problem with ?problem= (decision 0011 §3).
    const all = basicsOf(path), asked = new URLSearchParams(window.location.search).get("problem");
    if (asked && all.some((p) => p.id === asked)) rememberPracticeNav({ basicId: asked });
    const remembered = readPracticeNav().basicId;
    const start = (stored: PracticeRecord) => remembered && all.some((p) => p.id === remembered) ? remembered : firstUnfinished(path, stored).id;
    openPracticeStore().then(async (store) => { try { return await store.read(); } finally { store.close(); } })
      .then((stored) => { if (!current) return; setRecord(stored); setStorage("saved"); setCurrentId((id) => id ?? start(stored)); })
      .catch(() => { if (!current) return; setStorage("unavailable"); setCurrentId((id) => id ?? start(emptyPracticeRecord)); });
    return () => { current = false; };
  }, [path]);

  const complete = useCallback((problem: SingleConceptProblem) => {
    setRecord((r) => withCompletion(r, problem.id, problem.version));
    openPracticeStore().then(async (store) => { try { setRecord(await store.complete(problem.id, problem.version)); setStorage("saved"); } finally { store.close(); } })
      .catch(() => setStorage("unavailable"));
  }, []);
  const open = (id: string) => { setCurrentId(id); rememberPracticeNav({ basicId: id }); };

  const problem = basics.find((p) => p.id === currentId) ?? null;
  const group = problem ? path.basics.find((g) => g.problems.some((p) => p.id === problem.id))! : null;
  const rule = problem ? pythonRules.find((r) => r.id === problem.ruleId)! : null;
  const next = problem ? nextBasic(path, problem.id) : null;
  const done = basics.filter((p) => isCompleted(record, p.id, p.version)).length;

  return <div className="practice-shell">
    <header className="workspace-bar practice-bar">
      <SiteNav path={{ current: "basics", combinedHrefValue: combinedTarget, title: "link", picker: <>
        {path.basics.map((g) => <section key={g.topic} aria-label={g.topic}>
          <h2>{g.topic}</h2>
          <ul>{g.problems.map((p) => <li key={p.id}><button aria-current={p.id === currentId ? "true" : undefined} onClick={() => open(p.id)}>
            <span className="picker-status" data-done={isCompleted(record, p.id, p.version)} aria-hidden="true">{isCompleted(record, p.id, p.version) ? "✓" : "○"}</span>{p.title}
            <span className="sr-only">{isCompleted(record, p.id, p.version) ? ", completed" : ", not started"}</span></button></li>)}</ul>
        </section>)}
        <CombinedLinks path={path} />
        <AdvancedLinks />
      </> }} />
      {problem && group && <ProblemTitle id="practice-problem-title" eyebrow={group.topic} title={problem.title}
        status={isCompleted(record, problem.id, problem.version) && <span className="practice-done" data-testid="practice-completed">✓ Completed</span>} />}
      <p className="practice-save" data-state={storage} role="status">{storage === "unavailable" ? "Progress is not saved on this browser." : storage === "saved" ? `${done} of ${basics.length} basics done · saved on this browser` : ""}</p>
    </header>
    <LayoutPicker chooseOnEntry />
    {problem && group && rule
      ? <SingleConceptProblemView key={problem.id} problem={problem} rule={rule} completed={isCompleted(record, problem.id, problem.version)}
          onComplete={complete} nextTitle={next?.title ?? null} onNext={() => next && open(next.id)} />
      : <p className="practice-loading" role="status">Finding your place…</p>}
  </div>;
}
