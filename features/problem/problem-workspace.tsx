"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ProblemDefinition } from "../../content/schema/problem";
import { CodeWorkspace } from "../code-editor/code-workspace";
import { HintPanel } from "../hints/hint-panel";
import { recordHintReveal, type HintDefinition, type HintReveal } from "../hints/evidence";
import { promptSegments, reverseMappings } from "./mapping";
import { LocalAttemptSession } from "../persistence/local-attempt-session";
import { LocalSaveFeedback } from "../persistence/local-save-status";
import type { LocalAttemptRecord, LocalSaveStatus } from "../../lib/contracts/local-attempt";
import type { NextStepEvent } from "../../lib/contracts/next-step-flow";

export function ProblemWorkspace({ problem }: { problem: ProblemDefinition }) {
  const [boot, setBoot] = useState<{ record: LocalAttemptRecord; session: LocalAttemptSession; generation: number } | null>(null);
  const [notice, setNotice] = useState("");
  const [status, setStatus] = useState<LocalSaveStatus>({ state: "loading", message: "Opening local progress…" });
  useEffect(() => {
    let active = true;
    const session = new LocalAttemptSession(problem, (value) => { if (active) setStatus(value); });
    void session.start().then((record) => { if (active) setBoot({ record, session, generation: 0 }); });
    const flush = () => { void session.flush(); };
    const hidden = () => { if (document.visibilityState === "hidden") flush(); };
    window.addEventListener("pagehide", flush); document.addEventListener("visibilitychange", hidden);
    return () => { active = false; window.removeEventListener("pagehide", flush); document.removeEventListener("visibilitychange", hidden); void session.dispose(); };
  }, [problem]);
  const restored = useCallback((record: LocalAttemptRecord) => {
    setBoot((old) => old ? { ...old, record, generation: old.generation + 1 } : old);
    requestAnimationFrame(() => requestAnimationFrame(() => document.querySelector<HTMLButtonElement>('[data-testid="start-new-attempt"]')?.focus()));
  }, []);
  return boot ? <ActiveProblemWorkspace key={boot.generation} problem={problem} record={boot.record} continuity={boot.session} status={status} notice={notice} onNotice={setNotice} onRestore={restored} /> : <><LocalSaveFeedback value={status} /><p>Opening your workspace. The problem and reasoning structure will be available before you start coding.</p></>;
}
function ActiveProblemWorkspace({ problem, record, continuity, status, notice, onNotice, onRestore }: { problem: ProblemDefinition; record: LocalAttemptRecord; continuity: LocalAttemptSession; status: LocalSaveStatus; notice: string; onNotice: (message: string) => void; onRestore: (record: LocalAttemptRecord) => void }) {
  const [selection, setSelection] = useState<string[]>([]);
  const [advancedStep, setAdvancedStep] = useState<string | null>(null);
  const [hintsOpen, setHintsOpen] = useState(false);
  const [hint, setHint] = useState<HintDefinition | null>(null);
  const [evidence, setEvidence] = useState<HintReveal[]>(record.hints);
  const currentEvidence = useRef(record.hints);
  const hintEntry = useRef<HTMLButtonElement>(null);
  const related = problem.mappings.filter((mapping) => advancedStep && mapping.stepIds.includes(advancedStep)).map((m) => m.id);
  const selectedIds = [...selection, ...related];
  const selected = problem.mappings.filter((mapping) => selectedIds.includes(mapping.id));
  const ensureAttemptId = useCallback(() => record.attemptId, [record.attemptId]);
  const sourceChanged = useCallback((source: string) => continuity.sourceChanged(source), [continuity]);
  const stepEvidence = useCallback((events: readonly NextStepEvent[]) => continuity.stepsReceived(events), [continuity]);
  const selectReverse = (kind: "logicNodeIds" | "pseudocodeIds", id: string) => setSelection(reverseMappings(problem, kind, id).map((mapping) => mapping.id));
  const reveal = (hint: HintDefinition) => {
    const event = recordHintReveal(problem, hint, ensureAttemptId(), crypto.randomUUID(), new Date().toISOString());
    currentEvidence.current = [...currentEvidence.current, event];
    setEvidence(currentEvidence.current); continuity.hintsReceived(currentEvidence.current); setHint(hint);
  };
  const plan = <div className="reasoning">
    <h2>Programming logic</h2><p className="note">Select an operation to find the words it comes from.</p>
    <ol className="logic-list">{problem.logicNodes.map((node) => <li key={node.id}>
      <button data-testid={node.id} aria-pressed={selected.some((m) => m.logicNodeIds.includes(node.id))} onFocus={() => selectReverse("logicNodeIds", node.id)} onClick={() => selectReverse("logicNodeIds", node.id)}>{node.operation}</button>
      <p className="note">{node.dependsOn.length ? `Needs: ${node.dependsOn.map((id) => problem.logicNodes.find((item) => item.id === id)!.operation).join(" + ")}` : "Starting value · either input can come first"}</p>
    </li>)}</ol>
    <details open><summary>Pseudocode · a plan in words</summary>
      <ol className="plan-list">{problem.pseudocode.map((item) => <li key={item.id}><button data-testid={item.id} aria-pressed={selected.some((m) => m.pseudocodeIds.includes(item.id))} onFocus={() => selectReverse("pseudocodeIds", item.id)} onClick={() => selectReverse("pseudocodeIds", item.id)}>{item.text}</button></li>)}</ol>
    </details>
    <details><summary>Plan for your code</summary><p className="note">These intentions guide your writing. They do not mark completed actions in your source.</p>
      <ul className="plan-list">{problem.mappings.map((mapping) => <li key={mapping.id}><button data-testid={`intention-${mapping.id}`} aria-pressed={selectedIds.includes(mapping.id)} onFocus={() => setSelection([mapping.id])} onClick={() => setSelection([mapping.id])}>{mapping.codeIntention}</button></li>)}</ul>
    </details>
    <div className="controls"><button ref={hintEntry} aria-expanded={hintsOpen} aria-controls="workspace-hints" onClick={() => {
      setHintsOpen((open) => !open);
      if (!hintsOpen) requestAnimationFrame(() => document.querySelector<HTMLButtonElement>("#workspace-hints button")?.focus());
    }}>Hint</button></div>
    <p className="note">Start by deciding how to name the first fixed value. Keep the structure and help available while you write.</p>
  </div>;
  return <div className="learning-workspace" data-testid="local-attempt" data-attempt-id={record.attemptId}>
    <aside className="panel problem-pane" aria-label="Problem and meaning">
      <h2>Your problem</h2>
      <p className="mapped-prompt">{promptSegments(problem).map((segment, index) => segment.mapping ? <button key={segment.mapping.id} data-testid={segment.mapping.id} aria-pressed={selectedIds.includes(segment.mapping.id)} onFocus={() => setSelection([segment.mapping!.id])} onClick={() => setSelection([segment.mapping!.id])}>{segment.text}</button> : <span key={index}>{segment.text}</span>)}</p>
      <p className="note">Focus or select an underlined phrase to connect its meaning to the plan.</p>
      <div className="mapping-meaning" role="status" data-testid="mapping-meaning">{selected.length ? selected.map((m) => <div key={m.id}><p><strong>{m.exactPhrase}</strong><br />{m.meaning}</p><p>{m.codeIntention}</p></div>) : <p>Begin with the two inputs. What must you keep before you can calculate?</p>}</div>
      <h2>Problem Anatomy</h2><dl className="anatomy">{Object.entries(problem.anatomy).map(([field, entries]) => <div key={field}><dt>{field[0].toUpperCase() + field.slice(1)}</dt><dd>{entries.map((entry) => <p key={entry}>{entry}</p>)}</dd></div>)}</dl>
      <section aria-labelledby="execution-contract-heading"><h2 id="execution-contract-heading">Execution contract</h2><p data-testid="execution-contract">{problem.execution.description}</p></section>
    </aside>
    <CodeWorkspace initialSource={record.source} plan={plan} localSaveStatus={status} continuity={continuity} lifecycleNotice={notice} onLifecycleNotice={onNotice} onRestoreAttempt={onRestore} problem={problem} attemptId={ensureAttemptId} hintEvidence={evidence} restoredSteps={record.nextSteps} onSourceChange={sourceChanged} onStepEvidence={stepEvidence} onStep={setAdvancedStep} onHint={(id) => {
      const authored = problem.hints.find((entry) => entry.id === id);
      if (authored) { reveal(authored); setHintsOpen(true); }
    }} help={<div id="workspace-hints" hidden={!hintsOpen} onKeyDown={(event) => {
      if (event.key === "Escape") { setHintsOpen(false); hintEntry.current?.focus(); }
    }}><HintPanel hints={problem.hints} selected={hint} evidence={evidence} onReveal={reveal} /></div>} />
  </div>;
}
