import type { HintDefinition, HintReveal } from "./evidence";
import { hintLabels } from "./evidence";

export function HintPanel({ hints, selected, onReveal }: { hints: HintDefinition[]; selected: HintDefinition | null; evidence: HintReveal[]; onReveal: (hint: HintDefinition) => void }) {
  return <section className="hint-panel" aria-labelledby="hint-heading">
    <h2 id="hint-heading">Choose a kind of help</h2>
    <p className="note">Reasoning help · your code stays unchanged.</p>
    <div className="hint-categories" role="group" aria-label="Hint categories">
      {hints.map((hint) => <button key={hint.id} aria-pressed={selected?.id === hint.id} onClick={() => onReveal(hint)}>{hintLabels[hint.category]}</button>)}
    </div>
    {selected && <div role="status" className="hint-content" data-testid="hint-content">
      <h3>{hintLabels[selected.category]}</h3><p>{selected.text}</p><details><summary>Learning goal</summary><p>{selected.learningGoal}</p></details>
    </div>}
  </section>;
}
