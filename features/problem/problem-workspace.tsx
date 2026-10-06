"use client";
import { useCallback, useRef, useState } from "react";
import type { ProblemDefinition } from "../../content/schema/problem";
import { CodeWorkspace } from "../code-editor/code-workspace";
import { HintPanel } from "../hints/hint-panel";
import { recordHintReveal, type HintDefinition, type HintReveal } from "../hints/evidence";
import { promptSegments, reverseMappings } from "./mapping";

export function ProblemWorkspace({ problem }: { problem: ProblemDefinition }) {
  const [selection, setSelection] = useState<string[]>([]);
  const [advancedStep, setAdvancedStep] = useState<string | null>(null);
  const [hintsOpen, setHintsOpen] = useState(false);
  const [hint, setHint] = useState<HintDefinition | null>(null);
  const [evidence, setEvidence] = useState<HintReveal[]>([]);
  const attemptId = useRef<string | null>(null);
  const hintEntry = useRef<HTMLButtonElement>(null);
  const related = problem.mappings.filter((mapping) => advancedStep && mapping.stepIds.includes(advancedStep)).map((m) => m.id);
  const selectedIds = [...selection, ...related];
  const selected = problem.mappings.filter((mapping) => selectedIds.includes(mapping.id));
  const ensureAttemptId = useCallback(() => { attemptId.current ??= crypto.randomUUID(); return attemptId.current; }, []);
  const selectReverse = (kind: "logicNodeIds" | "pseudocodeIds", id: string) => setSelection(reverseMappings(problem, kind, id).map((mapping) => mapping.id));
  const reveal = (hint: HintDefinition) => {
    const event = recordHintReveal(problem, hint, ensureAttemptId(), crypto.randomUUID(), new Date().toISOString());
    setEvidence((previous) => [...previous, event]); setHint(hint);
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
  return <div className="learning-workspace">
    <aside className="panel problem-pane" aria-label="Problem and meaning">
      <h2>Your problem</h2>
      <p className="mapped-prompt">{promptSegments(problem).map((segment, index) => segment.mapping ? <button key={segment.mapping.id} data-testid={segment.mapping.id} aria-pressed={selectedIds.includes(segment.mapping.id)} onFocus={() => setSelection([segment.mapping!.id])} onClick={() => setSelection([segment.mapping!.id])}>{segment.text}</button> : <span key={index}>{segment.text}</span>)}</p>
      <p className="note">Focus or select an underlined phrase to connect its meaning to the plan.</p>
      <div className="mapping-meaning" role="status" data-testid="mapping-meaning">{selected.length ? selected.map((m) => <div key={m.id}><p><strong>{m.exactPhrase}</strong><br />{m.meaning}</p><p>{m.codeIntention}</p></div>) : <p>Begin with the two inputs. What must you keep before you can calculate?</p>}</div>
      <h2>Problem Anatomy</h2><dl className="anatomy">{Object.entries(problem.anatomy).map(([field, entries]) => <div key={field}><dt>{field[0].toUpperCase() + field.slice(1)}</dt><dd>{entries.map((entry) => <p key={entry}>{entry}</p>)}</dd></div>)}</dl>
      <section aria-labelledby="execution-contract-heading"><h2 id="execution-contract-heading">Execution contract</h2><p data-testid="execution-contract">{problem.execution.description}</p></section>
    </aside>
    <CodeWorkspace initialSource={problem.execution.starterSource} plan={plan} problem={problem} attemptId={ensureAttemptId} hintEvidence={evidence} onStep={setAdvancedStep} onHint={(id) => {
      const authored = problem.hints.find((entry) => entry.id === id);
      if (authored) { reveal(authored); setHintsOpen(true); }
    }} help={<div id="workspace-hints" hidden={!hintsOpen} onKeyDown={(event) => {
      if (event.key === "Escape") { setHintsOpen(false); hintEntry.current?.focus(); }
    }}><HintPanel hints={problem.hints} selected={hint} evidence={evidence} onReveal={reveal} /></div>} />
  </div>;
}
