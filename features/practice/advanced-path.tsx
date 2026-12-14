"use client";
import { LayoutPicker } from "../problem/layout-picker";
import { useCallback, useEffect, useState } from "react";
import type { AdvancedProblem } from "../../content/schema/advanced";
import { completedWithAnswer, emptyPracticeRecord, isCompleted, openPracticeStore, withCompletion, type PracticeRecord } from "../../lib/persistence/practice-store";
import { validatedPracticePath } from "./practice-content";
import { CombinedLinks, SiteNav, readPracticeNav, rememberPracticeNav, useCombinedTarget } from "./practice-nav";
import { AdvancedProblemView } from "./advanced-problem";
import { ProblemTitle } from "../problem/workspace-parts";

type Storage = "loading" | "saved" | "unavailable";

/**
 * Practice path, Advanced (decision 0008 §3): harder problems with functions, dictionaries, classes
 * and several files.
 * Opens on the Advanced problem the learner was on last, or the first. Nothing is locked; the only
 * status is not started or completed, shared with Basics in the same local record.
 */
export function AdvancedPathView({ problems }: { problems: AdvancedProblem[] }) {
  const path = validatedPracticePath;
  const [record, setRecord] = useState<PracticeRecord>(emptyPracticeRecord);
  const [storage, setStorage] = useState<Storage>("loading");
  const [currentId, setCurrentId] = useState<string | null>(null);
  const combinedTarget = useCombinedTarget(path);

  useEffect(() => {
    let current = true;
    const remembered = readPracticeNav().advancedId;
    const start = remembered && problems.some((p) => p.id === remembered) ? remembered : problems[0].id;
    openPracticeStore().then(async (store) => { try { return await store.read(); } finally { store.close(); } })
      .then((stored) => { if (!current) return; setRecord(stored); setStorage("saved"); setCurrentId((id) => id ?? start); })
      .catch(() => { if (!current) return; setStorage("unavailable"); setCurrentId((id) => id ?? start); });
    return () => { current = false; };
  }, [problems]);

  const complete = useCallback((problem: AdvancedProblem, answerViewed: boolean) => {
    setRecord((r) => withCompletion(r, problem.id, problem.version, answerViewed));
    openPracticeStore().then(async (store) => { try { setRecord(await store.complete(problem.id, problem.version, answerViewed)); setStorage("saved"); } finally { store.close(); } })
      .catch(() => setStorage("unavailable"));
  }, []);
  const open = (id: string) => { setCurrentId(id); rememberPracticeNav({ advancedId: id }); };

  const problem = problems.find((p) => p.id === currentId) ?? null;
  const next = problem ? problems[problems.indexOf(problem) + 1] ?? null : null;
  const done = problems.filter((p) => isCompleted(record, p.id, p.version)).length;
  const groups = [...new Set(problems.map((p) => p.concepts[0]))];
  const statusOf = (p: AdvancedProblem) => completedWithAnswer(record, p.id, p.version) ? "completed-with-answer" as const : isCompleted(record, p.id, p.version) ? "completed" as const : "not-started" as const;

  return <div className="practice-shell">
    <header className="workspace-bar practice-bar">
      <SiteNav path={{ current: "advanced", combinedHrefValue: combinedTarget, title: "link", picker: <>
        {groups.map((g) => <section key={g} aria-label={`Advanced: ${g}`}>
          <h2>Advanced · {g}</h2>
          <ul>{problems.filter((p) => p.concepts[0] === g).map((p) => <li key={p.id}><button aria-current={p.id === currentId ? "true" : undefined} onClick={() => open(p.id)}>
            <span className="picker-status" data-done={isCompleted(record, p.id, p.version)} aria-hidden="true">{isCompleted(record, p.id, p.version) ? "✓" : "○"}</span>{p.title}
            <span className="picker-concepts">{p.concepts.slice(1).join(" + ")}</span>
            <span className="sr-only">{isCompleted(record, p.id, p.version) ? ", completed" : ", not started"}</span></button></li>)}</ul>
        </section>)}
        <CombinedLinks path={path} />
      </> }} />
      {problem && <ProblemTitle id="advanced-title" eyebrow={`Advanced · ${problem.concepts.join(" + ")}`} title={problem.title}
        status={statusOf(problem) !== "not-started" && <span className="practice-done" data-testid="practice-completed" data-answer-viewed={statusOf(problem) === "completed-with-answer"}>
          {statusOf(problem) === "completed" ? "✓ Completed" : "✓ Completed after viewing the reference answer"}</span>} />}
      <p className="practice-save" data-state={storage} role="status">{storage === "unavailable" ? "Progress is not saved on this browser." : storage === "saved" ? `${done} of ${problems.length} advanced done · saved on this browser` : ""}</p>
    </header>
    <LayoutPicker chooseOnEntry />
    {problem
      ? <AdvancedProblemView key={problem.id} problem={problem} status={statusOf(problem)} onComplete={complete}
          nextTitle={next?.title ?? null} onNext={() => next && open(next.id)} />
      : <p className="practice-loading" role="status">Finding your place…</p>}
  </div>;
}
