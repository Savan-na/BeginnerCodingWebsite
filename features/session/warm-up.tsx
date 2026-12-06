"use client";
import { useEffect, useRef, useState } from "react";
import type { TaskState } from "../../lib/contracts/session";
import { warmUpItems } from "../../content/interactions/warm-up";
import { Chevron } from "../ui/chevron";

/**
 * The Warm-up (decision 0013 §1, amended 6 December 2026): a right tap briefly shows why and advances
 * to the next question. A wrong tap shows why, highlights the card, and leaves retry/navigation available.
 * The first answer to each question is kept in the practice record. No score, timer or streak.
 */
export function WarmUp({ itemIds, state, onDraft, onSubmit, onSolvedLast }: { itemIds: readonly string[]; state: TaskState; onDraft: (draft: Pick<TaskState, "fields">) => void; onSubmit: (data: Pick<TaskState, "response" | "correct">) => void; onSolvedLast?: () => void }) {
  const items = itemIds.map((id) => warmUpItems.find((w) => w.id === id)!);
  // The submitted answers win over the last draft, which holds one answer fewer.
  const first = (state.response && !Array.isArray(state.response) ? state.response : undefined) ?? state.fields ?? {};
  const [answers, setAnswers] = useState<Record<string, string>>(first);
  const [tried, setTried] = useState<Record<string, string[]>>(() => Object.fromEntries(Object.entries(first).map(([id, v]) => [id, [v]])));
  const [index, setIndex] = useState(() => Math.min(Object.keys(first).length, items.length - 1));
  const [effect, setEffect] = useState<"idle" | "wrong" | "shake" | "right">("idle");
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const question = useRef<HTMLHeadingElement>(null), done = state.status === "submitted" || state.status === "finished";
  const item = items[index], picks = tried[item.id] ?? [], solved = picks.includes(item.answer), answered = picks.length > 0;
  const last = index === items.length - 1;

  const clearTimers = () => { timers.current.forEach(clearTimeout); timers.current = []; };
  useEffect(() => () => { timers.current.forEach(clearTimeout); }, []);
  const move = (to: number) => {
    clearTimers(); setEffect("idle"); setIndex(to);
    requestAnimationFrame(() => question.current?.focus());
  };

  const tap = (choice: string) => {
    if (solved || picks.includes(choice)) return;
    clearTimers();
    setTried({ ...tried, [item.id]: [...picks, choice] });
    if (choice === item.answer) {
      setEffect("right");
      if (last) onSolvedLast?.();
      else timers.current.push(setTimeout(() => move(index + 1), 1600));
    } else {
      setEffect("wrong");
      timers.current.push(setTimeout(() => {
        setEffect("shake");
        timers.current.push(setTimeout(() => setEffect("idle"), 360));
      }, 3000));
    }
    if (item.id in answers) return; // Only the first answer is recorded.
    const recorded = { ...answers, [item.id]: choice }; setAnswers(recorded);
    if (Object.keys(recorded).length === items.length) onSubmit({ response: recorded, correct: items.every((w) => recorded[w.id] === w.answer) });
    else onDraft({ fields: recorded });
  };
  return <section className="warm" data-testid="warm-up" aria-labelledby="warm-question">
    <ol className="warm-dots" aria-label={`Question ${index + 1} of ${items.length}`}>{items.map((w, i) =>
      <li key={w.id} data-state={i === index ? "current" : w.id in answers ? "done" : "ahead"} />)}</ol>
    <div className="warm-row">
    {index > 0 ? <button type="button" className="warm-chevron" aria-label="Previous question" onClick={() => move(index - 1)}><Chevron direction="left" /></button> : <span className="warm-chevron-space" aria-hidden="true" />}
    <div key={item.id} className="warm-card" data-testid="warm-question" data-item={item.id} data-effect={effect} data-last={last}>
      <p className="warm-count">Question {index + 1} of {items.length}</p>
      <h2 ref={question} tabIndex={-1} id="warm-question" className="qt-question">{item.question}</h2>
      {item.code && <pre className="warm-code">{item.code}</pre>}
      <div className="warm-choices" role="group" aria-label="Answers">{item.choices.map((c) => {
        const mark = picks.includes(c) ? (c === item.answer ? "right" : "wrong") : solved ? "off" : undefined;
        return <button key={c} type="button" className="qt-choice warm-choice" data-value={c} data-mark={mark} aria-pressed={picks.includes(c)} disabled={solved && c !== item.answer} onClick={() => tap(c)}>{c}</button>;
      })}</div>
      {answered && <div role="status" className="qt-feedback" data-correct={solved} data-testid="warm-feedback">
        <strong>{solved ? "Right" : "Not quite"}</strong> <span>{item.why}</span>
        {!solved && <p className="retry-note">Tap another answer, or use the right chevron to move on.</p>}
      </div>}
    </div>
    {index < items.length - 1 ? <button type="button" className="warm-chevron" aria-label="Next question" disabled={!answered} onClick={() => move(index + 1)}><Chevron direction="right" /></button> : <span className="warm-chevron-space" aria-hidden="true" />}
    </div>
    {last && done && <div className="warm-nav"><p className="warm-done">Warm-up done. Use the right chevron to continue.</p></div>}
  </section>;
}
