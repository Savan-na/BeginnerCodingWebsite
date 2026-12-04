import type { HintDefinition, HintReveal } from "./evidence";
import { hintLabels } from "./evidence";

/** Category descriptions are interface copy, not hint content; hint text is always authored. */
const describe: Record<HintDefinition["category"], string> = {
  tools: "Which Python features do this job?",
  variables: "What needs a name?",
  logic: "What must happen before what?",
  pseudocode: "The plan as plain sentences",
  structure: "How the code is organised",
};

export function HintPanel({ hints, selected, onReveal }: { hints: HintDefinition[]; selected: HintDefinition | null; evidence: HintReveal[]; onReveal: (hint: HintDefinition) => void }) {
  const ordered = [...hints].sort((a, b) => a.strength - b.strength);
  return <section className="hint-panel" aria-labelledby="hint-heading">
    <p className="help-private"><span aria-hidden="true">🔒</span><span>Only you see the help you use. Asking for help is a normal part of learning.</span></p>
    <h2 id="hint-heading">What kind of help?</h2>
    <p className="note">Hints explain. They never change your code.</p>
    <p className="hint-scale" aria-hidden="true"><span>Lighter</span><span>Stronger</span></p>
    <div className="hint-categories" role="group" aria-label="Hint categories">
      {ordered.map((hint) => <button key={hint.id} aria-label={hintLabels[hint.category]} aria-describedby={`hint-describe-${hint.id}`} aria-pressed={selected?.id === hint.id} onClick={() => onReveal(hint)}>
        <span>{hintLabels[hint.category]}</span>
        <span className="hint-describe" id={`hint-describe-${hint.id}`}>{describe[hint.category]} · strength {hint.strength} of 5</span>
        <span className="hint-strength" aria-hidden="true">{[1, 2, 3, 4, 5].map((n) => <i key={n} className={n <= hint.strength ? "on" : undefined} />)}</span>
      </button>)}
    </div>
    {selected && <div role="status" className="hint-content" data-testid="hint-content">
      <h3>{hintLabels[selected.category]}</h3><p>{selected.text}</p><details><summary>Learning goal</summary><p>{selected.learningGoal}</p></details>
    </div>}
  </section>;
}
