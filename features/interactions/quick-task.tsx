"use client";
import { useEffect, useMemo, useRef, useState, type DragEvent } from "react";
import type { TaskState } from "../../lib/contracts/session";
import type { MicroDefinition } from "../../content/schema/micro";
import { evaluateMicro, microFixtureSource } from "../../lib/content/evaluate-micro";
import { PythonWorkerClient, initialRuntimeState } from "../runtime/worker-client";
import { microCopy, microAnswer } from "../../lib/presentation/micro-copy";
import { fieldShapes, checksItself, type FieldShape } from "../../lib/presentation/quick-task-shape";
import { ExecutionStory } from "./execution-story";
import { Chevron } from "../ui/chevron";

/**
 * One Quick Practice short task (decision 0013 §2). Each authored shape gets its own action: tap,
 * sort into groups, click in the code, change a value in the code, type the output, or order cards.
 * The response, evaluation and evidence are exactly those of the authored item. Tasks without typed
 * answers check themselves as soon as every answer is given; nothing moves on by itself (§7.4).
 */
export function QuickTask({ item, state, onDraft, onSubmit }: { item: MicroDefinition; state: TaskState; onDraft: (draft: Pick<TaskState, "fields" | "order">) => void; onSubmit: (data: Pick<TaskState, "response" | "correct">) => void }) {
  const shapes = useMemo(() => fieldShapes(item), [item]), auto = checksItself(item, shapes), finished = state.status === "finished";
  const [fields, setFields] = useState<Record<string, string>>(() => state.fields ?? Object.fromEntries(item.fields.map((f) => [f.id, ""])));
  const [order, setOrder] = useState(() => state.order ?? item.fields.map((f) => f.id).reverse());
  const [feedback, setFeedback] = useState<ReturnType<typeof evaluateMicro> | null>(() => state.response ? evaluateMicro(item, state.response) : null);
  const [pending, setPending] = useState(false), [selected, setSelected] = useState<string | null>(null), [dragged, setDragged] = useState<string | null>(null), [over, setOver] = useState<string | null>(null);
  const [runtime, setRuntime] = useState(initialRuntimeState);
  const client = useRef<PythonWorkerClient | null>(null);
  const copy = microCopy(item), fixtureSource = microFixtureSource(item, fields);
  const running = runtime.status === "loading" || runtime.status === "running";
  const current = !!runtime.result && runtime.result.source === fixtureSource && (runtime.result.status === "finished" || runtime.result.status === "failed");
  const needsRun = !!item.fixture?.requiredForCheck;
  const complete = item.answer.kind === "order" || item.fields.every((f) => fields[f.id].trim() !== "");

  useEffect(() => {
    if (!item.fixture) return;
    const worker = new PythonWorkerClient(setRuntime); client.current = worker;
    return () => { worker.dispose(); client.current = null; };
  }, [item]);
  // A program that must be inspected runs for real by itself, and again whenever its value changes.
  useEffect(() => { if (needsRun && fixtureSource) client.current?.run(fixtureSource, "trace"); }, [needsRun, fixtureSource]);

  const check = (response: Record<string, string> | string[] = item.answer.kind === "order" ? order : fields) => {
    const result = evaluateMicro(item, response); setFeedback(result); setPending(false); onSubmit({ response, correct: result.correct });
    // A prediction is then shown running for real.
    if (!needsRun && item.fixture && fixtureSource && !current) client.current?.run(fixtureSource, "trace");
  };
  // Self-checking tasks: answer as soon as everything is given (and the program has run, when it must).
  useEffect(() => {
    if (!pending || !auto || !complete || finished || (needsRun && !current)) return;
    const timer = setTimeout(() => check(fields), 0);
    return () => clearTimeout(timer);
  });

  const set = (id: string, value: string) => {
    if (finished) return;
    const next = { ...fields, [id]: value }; setFields(next); onDraft({ fields: next }); setFeedback(null); setPending(true);
  };
  const move = (from: number, to: number) => {
    if (finished || to < 0 || to >= order.length) return;
    const next = [...order]; const [card] = next.splice(from, 1); next.splice(to, 0, card); setOrder(next); onDraft({ order: next }); setFeedback(null);
  };
  const label = (id: string) => item.fields.find((f) => f.id === id)!.label;
  const tapFields = item.fields.filter((f) => shapes[f.id].kind === "tap");
  const groupFields = item.fields.filter((f) => shapes[f.id].kind === "group");
  const textFields = item.fields.filter((f) => shapes[f.id].kind === "text" && item.answer.kind !== "order");
  const groups = groupFields.length ? (shapes[groupFields[0].id] as Extract<FieldShape, { kind: "group" }>).groups : [];
  const startGroupDrag = (id: string, event: DragEvent<HTMLButtonElement>) => {
    event.dataTransfer.setData("text/plain", id);
    event.dataTransfer.effectAllowed = "move";
    setDragged(id); setSelected(null);
  };
  const dropInGroup = (group: string, event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    const id = event.dataTransfer.getData("text/plain") || dragged;
    if (id && groupFields.some((field) => field.id === id)) set(id, group);
    setDragged(null); setOver(null); setSelected(null);
  };

  return <section className="qt" aria-labelledby="micro-heading" data-testid="micro-interaction" data-content-id={item.id} data-form={item.form}>
    <h2 id="micro-heading" className="qt-question">{copy?.scenario ?? item.prompt}</h2>
    {item.fixture && <CodeView item={item} shapes={shapes} fields={fields} onPick={set} disabled={finished} />}
    {needsRun && <RunResult runtime={runtime} current={current} running={running} />}

    {groupFields.length > 0 && <div className="qt-sort" data-testid="sort-board">
      <p className="qt-hint">Drag each phrase into its role. With a keyboard, choose a phrase, then choose its role.</p>
      <div className="qt-tray" role="group" aria-label="Cards to sort">{groupFields.filter((f) => !fields[f.id]).map((f) =>
        <button key={f.id} type="button" className="qt-card" data-card={f.id} data-dragging={dragged === f.id || undefined} draggable={!finished} onDragStart={(event) => startGroupDrag(f.id, event)} onDragEnd={() => { setDragged(null); setOver(null); }} aria-pressed={selected === f.id} disabled={finished} onClick={() => setSelected(selected === f.id ? null : f.id)}>{f.label}</button>)}
        {groupFields.every((f) => fields[f.id]) && <span className="qt-empty">All sorted.</span>}</div>
      <div className="qt-groups">{groups.map((g) => <div key={g} className="qt-group" data-group={g} data-over={over === g || undefined}
        onDragOver={(event) => { if (dragged || event.dataTransfer.types.includes("text/plain")) { event.preventDefault(); event.dataTransfer.dropEffect = "move"; if (over !== g) setOver(g); } }}
        onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node)) setOver(null); }}
        onDrop={(event) => dropInGroup(g, event)}>
        <button type="button" className="qt-drop" data-bucket={g} disabled={finished || !selected} aria-label={selected ? `Put ${label(selected)} in ${g}` : `${g} (choose a card first)`} onClick={() => { if (selected) { set(selected, g); setSelected(null); } }}>{g}</button>
        <ul>{groupFields.filter((f) => fields[f.id] === g).map((f) => <li key={f.id}><button type="button" className="qt-card placed" data-card={f.id} data-dragging={dragged === f.id || undefined} draggable={!finished} onDragStart={(event) => startGroupDrag(f.id, event)} onDragEnd={() => { setDragged(null); setOver(null); }} aria-pressed={selected === f.id} disabled={finished} aria-label={`${f.label}, in ${g}. Choose to move it`} onClick={() => setSelected(selected === f.id ? null : f.id)}>{f.label}</button></li>)}</ul>
      </div>)}</div>
    </div>}

    {tapFields.map((f) => <div key={f.id} className="qt-field">
      {(item.fields.length > 1 || !copy) && <p className="qt-label" aria-hidden="true">{f.label}</p>}
      <div className="qt-choices" role="group" aria-label={f.label}>{f.choices.map((c) =>
        <button key={c} type="button" className="qt-choice" data-field={f.id} data-value={c} data-code={/[()=[\]:._]/.test(c) || undefined} aria-pressed={fields[f.id] === c} disabled={finished}
          data-mark={feedback && fields[f.id] === c ? (feedback.correct ? "right" : "chosen") : undefined} onClick={() => set(f.id, c)}>{c}</button>)}</div>
    </div>)}

    {textFields.length > 0 && <form className="qt-console" onSubmit={(e) => { e.preventDefault(); if (complete && !finished && (!needsRun || current)) check(); }}>
      {textFields.map((f) => <label key={f.id} className="qt-console-line"><span className="qt-console-label">{f.label}</span><span className="qt-prompt" aria-hidden="true">›</span>
        <input maxLength={300} autoComplete="off" spellCheck={false} disabled={finished} data-field={f.id} value={fields[f.id]} onChange={(e) => { const next = { ...fields, [f.id]: e.target.value }; setFields(next); onDraft({ fields: next }); setFeedback(null); }} /></label>)}
      <button type="submit" className="primary micro-check" disabled={finished || !complete || running || (needsRun && !current)}>Check answer</button>
    </form>}

    {item.answer.kind === "order" && <>
      <ol className="qt-order" aria-label="Order of steps">{order.map((id, index) => <li key={id} draggable={!finished} data-card={id} data-dragging={dragged === id || undefined}
        onDragStart={() => setDragged(id)} onDragEnd={() => setDragged(null)} onDragOver={(e) => { e.preventDefault(); if (dragged && dragged !== id) move(order.indexOf(dragged), index); }}>
        <span className="qt-grip" aria-hidden="true">⠿</span><span className="qt-step">{label(id)}</span>
        <span className="qt-moves"><button type="button" className="qt-move" aria-label={`Move ${id} up`} disabled={index === 0 || finished} onClick={() => move(index, index - 1)}><Chevron direction="up" /></button>
          <button type="button" className="qt-move" aria-label={`Move ${id} down`} disabled={index === order.length - 1 || finished} onClick={() => move(index, index + 1)}><Chevron direction="down" /></button></span>
      </li>)}</ol>
      <button type="button" className="primary micro-check" disabled={finished} onClick={() => check()}>Check order</button>
    </>}

    {feedback && <div role="status" className="qt-feedback" data-testid="micro-feedback" data-correct={feedback.correct}>
      <strong data-testid="feedback-verdict">{feedback.correct ? "Right" : "Not quite"}</strong>
      {!feedback.correct && <p data-testid="feedback-answer"><span>{item.answer.kind === "order" ? "One valid order" : "Answer"}:</span> {microAnswer(item)}</p>}
      <p data-testid="feedback-explanation">{copy?.why ?? feedback.message}</p>
      {!feedback.correct && copy && <p className="qt-rule">{copy.rule}</p>}
      {!feedback.correct && !finished && <p className="retry-note" data-testid="retry-note">Change your answer to try again. Trying again is never a penalty.</p>}
    </div>}
    {!needsRun && item.fixture && feedback && runtime.status !== "idle" && <RunResult runtime={runtime} current={current} running={running} title="When it runs" />}
  </section>;
}

function RunResult({ runtime, current, running, title = "Output" }: { runtime: typeof initialRuntimeState; current: boolean; running: boolean; title?: string }) {
  return <div className="qt-run" data-testid="micro-execution" data-current={current}>
    <p className="qt-run-title">{title}{running && <span role="status" data-testid="micro-runtime"> · {runtime.status === "loading" ? "Loading Python…" : "Running…"}</span>}</p>
    {runtime.result && current ? <>
      <pre className="qt-output">{runtime.result.stdout || "(nothing printed)"}{runtime.result.error && <span className="qt-error">{"\n"}{runtime.result.error.type}: {runtime.result.error.message}</span>}</pre>
      <details className="qt-story"><summary>What happened, step by step</summary><ExecutionStory result={runtime.result} /></details>
    </> : !running && runtime.status === "failed" ? <p>{runtime.message}</p> : null}
  </div>;
}

/** The task's program. Line numbers, pieces of code and the editable value can be chosen right here. */
function CodeView({ item, shapes, fields, onPick, disabled }: { item: MicroDefinition; shapes: Record<string, FieldShape>; fields: Record<string, string>; onPick: (field: string, value: string) => void; disabled: boolean }) {
  const source = item.fixture!.source, edit = item.fixture!.editableValue;
  const lineField = item.fields.find((f) => shapes[f.id].kind === "line");
  const fragmentField = item.fields.find((f) => shapes[f.id].kind === "fragment");
  const spans = fragmentField ? Object.entries((shapes[fragmentField.id] as Extract<FieldShape, { kind: "fragment" }>).spans) : [];
  const texts = source.split("\n");
  const lines = texts.map((text, i) => ({ n: i + 1, text, start: texts.slice(0, i).reduce((sum, t) => sum + t.length + 1, 0) }));
  const renderLine = (text: string, start: number) => {
    const parts: React.ReactNode[] = []; let at = 0;
    const marks = [...spans.filter(([, [s, e]]) => s >= start && e <= start + text.length).map(([value, [s, e]]) => ({ s: s - start, e: e - start, value, kind: "fragment" as const })),
      ...(edit && text.includes(edit.token) ? [{ s: text.indexOf(edit.token), e: text.indexOf(edit.token) + edit.token.length, value: "", kind: "edit" as const }] : [])].sort((a, b) => a.s - b.s);
    for (const m of marks) {
      if (m.s > at) parts.push(text.slice(at, m.s));
      if (m.kind === "fragment") parts.push(<button key={`f${m.s}`} type="button" className="qt-fragment" data-field={fragmentField!.id} data-value={m.value} aria-pressed={fields[fragmentField!.id] === m.value} disabled={disabled} onClick={() => onPick(fragmentField!.id, m.value)}>{text.slice(m.s, m.e)}</button>);
      else { const field = item.fields.find((f) => f.id === edit!.fieldId)!;
        parts.push(<span key="edit" className="qt-edit" role="group" aria-label={field.label}>{field.choices.map((c) => <button key={c} type="button" data-field={field.id} data-value={c} aria-pressed={fields[field.id] === c} disabled={disabled} onClick={() => onPick(field.id, c)}>{c}</button>)}</span>); }
      at = m.e;
    }
    if (at < text.length) parts.push(text.slice(at));
    return parts.length ? parts : " ";
  };
  return <div className="qt-code-wrap">
    {(lineField || fragmentField) && <p className="qt-hint">{lineField ? "Click the line in the code." : "Click the piece of code."}</p>}
    <ol className="qt-code" data-testid="micro-source" aria-label="Program">{lines.map(({ n, text, start }) => <li key={n}>
      <span className="qt-ln" aria-hidden="true">{n}</span>
      {lineField && lineField.choices.includes(String(n)) ? <button type="button" className="qt-line" data-field={lineField.id} data-value={String(n)} aria-pressed={fields[lineField.id] === String(n)} disabled={disabled} aria-label={`Line ${n}: ${text}`} onClick={() => onPick(lineField.id, String(n))}><code>{renderLine(text, start)}</code></button>
        : <code>{renderLine(text, start)}</code>}
    </li>)}</ol>
  </div>;
}
