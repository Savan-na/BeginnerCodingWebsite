"use client";
import { useState } from "react";
import { pythonSyntaxRules } from "../../content/python/syntax-rules";
import { validateSyntaxRules, type SyntaxRule } from "../../content/schema/syntax-rules";

export const pythonRules = validateSyntaxRules(pythonSyntaxRules).rules;
const rules = pythonRules;
const topics = [...new Set(rules.map((r) => r.topic))];

/**
 * General Python rules (decision 0006 R6): one rule at a time, as plain words, symbols, correct
 * Python with its real output, and look-alike forms that are not Python. Documentation-level help:
 * it is the same for every task, never edits code, and is not recorded as a task hint.
 * Only the rule names show at first (R8); choosing one opens its card, choosing it again closes it.
 */
export function PythonRules() {
  const [id, setId] = useState<string | null>(null);
  const rule = rules.find((r) => r.id === id) ?? null;
  // The card opens below the chips; bring it into view so the choice has a visible result.
  const choose = (next: string | null) => {
    setId(next);
    if (next) requestAnimationFrame(() => document.getElementById("python-rule-card")?.scrollIntoView({ block: "nearest" }));
  };
  return <div className="help-split rules-split" data-testid="python-rules">
    <div className="help-list rule-list" role="group" aria-label="Python rules">
      {topics.map((topic) => <div key={topic} className="rule-group"><span className="rule-topic">{topic}</span>
        {rules.filter((r) => r.topic === topic).map((r) => <button key={r.id} aria-pressed={r.id === id} onClick={() => choose(r.id === id ? null : r.id)}>{r.title}</button>)}
      </div>)}
    </div>
    {rule && <RuleCard rule={rule} id="python-rule-card" />}
  </div>;
}

/** One rule as plain words, symbols, correct Python with its real output, and look-alikes that are not Python. */
export function RuleCard({ rule, id }: { rule: SyntaxRule; id?: string }) {
  return <article id={id} className="help-detail rule-card" aria-live="polite" data-testid="python-rule" data-rule-id={rule.id}>
    <h3>{rule.title}</h3>
    <p className="rule-idea">{rule.idea}</p>
    <div className="rule-grid">
      <div><p className="rule-label">In symbols</p><pre className="rule-symbol">{rule.symbol}</pre></div>
      <div><p className="rule-label rule-yes">✓ Python</p><pre>{rule.python}</pre></div>
      {rule.output !== undefined && <div><p className="rule-label">Prints</p><pre className="rule-output">{rule.output.replace(/\n$/, "")}</pre></div>}
      {rule.notPython.length > 0 && <div className="rule-not"><p className="rule-label rule-no">✗ Not Python</p>
        <ul>{rule.notPython.map((item) => <li key={item.code}><code>{item.code}</code><span>{item.why}</span></li>)}</ul>
      </div>}
    </div>
  </article>;
}
