"use client";
import { useEffect, useRef, useState } from "react";
import type { SingleConceptProblem } from "../../content/schema/practice";
import type { SyntaxRule } from "../../content/schema/syntax-rules";
import type { RuntimeState } from "../../lib/contracts/runtime";
import { parsePythonStructure } from "../../lib/parser/python-parser";
import { checkConcept } from "../../lib/practice/concept-check";
import { judgeSingleConcept, type PracticeVerdict } from "../../lib/practice/practice-policy";
import { PythonEditor } from "../code-editor/python-editor";
import { PythonRules } from "../hints/python-rules";
import { rulesFor } from "../../content/python/problem-rules";
import { PanelSplitter } from "../problem/panel-splitter";
import { useGuidedFocus } from "../problem/guided-focus";
import { ResultsDock } from "./results-dock";
import { PythonWorkerClient, initialRuntimeState } from "../runtime/worker-client";

interface Props {
  problem: SingleConceptProblem;
  topic: string;
  rule: SyntaxRule;
  completed: boolean;
  onComplete: (problem: SingleConceptProblem) => void;
  nextTitle: string | null;
  onNext: () => void;
}

/**
 * One single-concept problem (decision 0007): prompt, starter in the real editor, Run/Stop in the
 * Python worker, then two separate results: output and rule. It never edits the learner's code.
 */
export function SingleConceptProblemView({ problem, topic, rule, completed, onComplete, nextTitle, onNext }: Props) {
  const [source, setSource] = useState(problem.starter);
  const [runtime, setRuntime] = useState<RuntimeState>(initialRuntimeState);
  const [checked, setChecked] = useState<{ source: string; verdict: PracticeVerdict } | null>(null);
  const client = useRef<PythonWorkerClient | null>(null);
  const runControl = useRef<HTMLButtonElement>(null);
  const completion = useRef(onComplete);
  const guide = useGuidedFocus(["rules", "code"]);
  const [resultsOpen, setResultsOpen] = useState(true);
  useEffect(() => { completion.current = onComplete; }, [onComplete]);

  useEffect(() => {
    let current = true;
    client.current = new PythonWorkerClient((next) => {
      if (!current) return;
      setRuntime(next);
      const result = next.result;
      if (!result) return;
      // The concept check reads the exact source that ran, never later edits.
      void parsePythonStructure(result.source)
        .then((snapshot) => checkConcept(snapshot, problem.requirements))
        .catch(() => ({ status: "unavailable" as const, missing: [] }))
        .then((concept) => {
          if (!current) return;
          const verdict = judgeSingleConcept(problem, result, concept);
          setChecked({ source: result.source, verdict });
          if (verdict.complete) completion.current(problem);
        });
    });
    return () => { current = false; client.current?.dispose(); client.current = null; };
  }, [problem]);

  const active = runtime.status === "loading" || runtime.status === "running";
  const result = runtime.result;
  const stale = checked !== null && checked.source !== source;
  const verdict = checked && !stale ? checked.verdict : null;
  const run = () => { if (!active) { setChecked(null); setResultsOpen(true); client.current?.run(source); } };
  const printed = result ? result.stdout + (result.error ? `${result.stdout && !result.stdout.endsWith("\n") ? "\n" : ""}${result.error.type}: ${result.error.message}${result.error.line ? ` (line ${result.error.line})` : ""}` : "") : "";

  return <section className="practice-problem" aria-labelledby="practice-problem-title" data-testid="single-concept-problem" data-problem-id={problem.id} {...guide.props}>
    <aside className="practice-brief" aria-label="Problem and Python rules">
      <div className="focus-region" data-focus-region="problem">
      <p className="eyebrow">{topic}</p>
      <h2 id="practice-problem-title">{problem.title}{completed && <span className="practice-done" data-testid="practice-completed"> ✓ Completed</span>}</h2>
      <p className="practice-prompt">{problem.prompt}</p>
      <p className="rule-label">Pseudocode</p>
      <pre className="practice-pseudocode" data-testid="practice-pseudocode">{problem.pseudocode.replace(/\n$/, "")}</pre>
      <div className="practice-expected"><p className="rule-label">Expected output</p><pre data-testid="practice-expected">{problem.expectedStdout.replace(/\n$/, "")}</pre></div>
      </div>
      <section className="rules-section practice-rules focus-region" aria-labelledby="practice-rules-heading" data-focus-region="rules" data-focus-cue="Next: click here to read the Python rule">
        <h3 id="practice-rules-heading" className="section-label">Python rules</h3>
        <PythonRules currentId={rule.id} ruleIds={rulesFor(problem.id) ?? [rule.id]} />
      </section>
    </aside>
    <PanelSplitter kind="brief" label="Resize the problem column" />
    <div className="practice-code">
      <div className="focus-region practice-code-region" data-focus-region="code" data-focus-cue="Click to start writing code">
      <div className="practice-editor"><PythonEditor key={problem.id} initialSource={problem.starter} onChange={setSource} learner /></div>
      <div className="practice-toolbar">
        <button ref={runControl} className="primary" onClick={run} disabled={active} data-focus-to="results">Run</button>
        <button className="stop" disabled={!active} onClick={() => { client.current?.stop(); requestAnimationFrame(() => runControl.current?.focus()); }}>Stop</button>
        <span className="practice-runtime" role="status" data-state={runtime.status}>{runtime.status === "idle" ? "Write or fix the code, then Run." : runtime.message}</span>
      </div>
      </div>
      <ResultsDock shown={runtime.status !== "idle"} open={resultsOpen} onToggle={() => setResultsOpen((v) => !v)}>
        <div className="practice-output"><p className="rule-label">Your output</p><pre data-testid="practice-output">{result ? printed || "(nothing printed)" : ""}</pre></div>
        <div className="practice-check">
          <p className="rule-label">Result</p>
          {stale && <p className="note" data-testid="practice-stale">You changed the code after this Run. Run again to check it.</p>}
          {verdict ? <div className="practice-verdict" role="status" data-testid="practice-verdict" data-complete={verdict.complete}>
            <p className="practice-summary">{verdict.summary}</p>
            <ul>
              <li data-testid="practice-functional" data-status={verdict.functional}>{verdict.functional === "pass" ? "✓ Output matches" : "✗ Output does not match yet"}</li>
              <li data-testid="practice-concept" data-status={verdict.concept.status}>{verdict.concept.status === "pass" ? "✓ Uses the rule"
                : verdict.concept.status === "unavailable" ? "– Rule check waits until the program runs without an error"
                : <>✗ {verdict.concept.missing.join(" ")}</>}</li>
            </ul>
            {verdict.complete && nextTitle && <button className="primary" onClick={onNext}>Next: {nextTitle} →</button>}
          </div> : !stale && <p className="note">Run checks two things: the output, and whether the rule was used.</p>}
        </div>
      </ResultsDock>
    </div>
  </section>;
}
