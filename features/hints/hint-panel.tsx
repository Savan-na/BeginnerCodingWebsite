import type { HintDefinition, HintReveal } from "./evidence";
import { hintLabels } from "./evidence";
import type { ReactNode } from "react";
import { Chevron } from "../ui/chevron";

/** Category descriptions are interface copy, not hint content; hint text is always authored. */
const describe: Record<HintDefinition["category"], string> = {
  tools: "Which Python features do this job?",
  variables: "What needs a name?",
  logic: "What must happen before what?",
  pseudocode: "The plan as plain sentences",
  structure: "How the code is organised",
};

/**
 * Hints pane (decision 0006 R6): the five authored categories in one row, with the chosen
 * hint's text directly below. General syntax lives in Python rules, in the problem column.
 */
export function HintPanel({ hints, selected, onReveal, children }: { hints: HintDefinition[]; selected: HintDefinition | null; evidence: HintReveal[]; onReveal: (hint: HintDefinition) => void; children?: ReactNode }) {
  const ordered = [...hints].sort((a, b) => a.strength - b.strength);
  return <section className="hint-panel" aria-labelledby="hint-heading">
    <h2 id="hint-heading" className="sr-only">Help</h2>
    <div className="help-split">
      <div className="help-list">
        <div className="hint-categories" role="group" aria-label="Hint categories">
          <span className="hint-scale" aria-hidden="true">Lighter <Chevron direction="right" /></span>
          {ordered.map((hint) => <button key={hint.id} aria-label={hintLabels[hint.category]} aria-describedby={`hint-describe-${hint.id}`} aria-pressed={selected?.id === hint.id} onClick={() => onReveal(hint)}>
            <span>{hintLabels[hint.category]}</span>
            <span className="hint-strength" aria-hidden="true">{[1, 2, 3, 4, 5].map((n) => <i key={n} className={n <= hint.strength ? "on" : undefined} />)}</span>
            <span className="hint-describe" id={`hint-describe-${hint.id}`}>{describe[hint.category]} · strength {hint.strength} of 5</span>
          </button>)}
          <span className="hint-scale" aria-hidden="true"><Chevron direction="right" /> Stronger</span>
          <span className="spacer" />{children}
        </div>
      </div>
      <div className="help-detail">
        {selected ? <div role="status" className="hint-content" data-testid="hint-content">
          <h3>{hintLabels[selected.category]} <span className="hint-question">{describe[selected.category]}</span></h3><p>{selected.text}</p><details><summary>Learning goal</summary><p>{selected.learningGoal}</p></details>
        </div> : <div className="help-empty"><p>Choose a kind of help above. Start light: stronger help gives more of the plan away.</p><p className="note">Hints explain. They never change your code. <span aria-hidden="true">🔒</span> Only you see the help you use.</p></div>}
      </div>
    </div>
  </section>;
}
