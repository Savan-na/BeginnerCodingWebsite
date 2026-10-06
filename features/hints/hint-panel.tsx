import type { HintDefinition, HintReveal } from "./evidence";
import { hintLabels } from "./evidence";

export function HintPanel({ hints, selected, evidence, onReveal }: { hints: HintDefinition[]; selected: HintDefinition | null; evidence: HintReveal[]; onReveal: (hint: HintDefinition) => void }) {
  return <section className="hint-panel" aria-labelledby="hint-heading">
    <h2 id="hint-heading">Choose a kind of help</h2>
    <p>Explore an idea, then decide what to write. Your code stays as you wrote it.</p>
    <div className="hint-categories" role="group" aria-label="Hint categories">
      {hints.map((hint) => <button key={hint.id} aria-pressed={selected?.id === hint.id} onClick={() => onReveal(hint)}>{hintLabels[hint.category]}</button>)}
    </div>
    {selected && <div role="status" className="hint-content" data-testid="hint-content">
      <h3>{hintLabels[selected.category]}</h3><p>{selected.learningGoal}</p><p>{selected.text}</p>
      <p className="note">{selected.band === "reference" ? "Reference help" : selected.band === "reasoning" ? "Reasoning help" : "Strong scaffold"} · Strength {selected.strength} of 5</p>
    </div>}
    <details><summary>Help used in this visit ({evidence.length})</summary>
      <p className="note">Includes saved help from earlier visits to this same attempt. Local-save status shows whether new help is saved.</p>
      <ol data-testid="hint-evidence">{evidence.map((event) => <li key={event.id} data-category={event.category} data-strength={event.strength} data-band={event.band} data-code-revealing={event.codeRevealing}>{hintLabels[event.category as HintDefinition["category"]]} · strength {event.strength} · {event.codeRevealing ? "Code revealed" : "No code revealed"}</li>)}</ol>
    </details>
  </section>;
}
