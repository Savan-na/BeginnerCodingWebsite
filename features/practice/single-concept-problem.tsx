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
import { useAllBright, useGuidedFocus } from "../problem/guided-focus";
import { CodeMenu, NextProblem, PlanRegion } from "../problem/workspace-parts";
import { ResultsDock } from "./results-dock";
import { recordRunOutcome } from "./review-log";
import { runOutcome } from "../../lib/report/run-outcome";
import { PythonWorkerClient, initialRuntimeState } from "../runtime/worker-client";

interface Props {
  problem: SingleConceptProblem;
  rule: SyntaxRule;
  completed: boolean;
  onComplete: (problem: SingleConceptProblem) => void;
  nextTitle: string | null;
  onNext: () => void;
}

/**
 * One single-concept problem (decision 0007): prompt, starter in the real editor, Run/Stop in the
 * Python worker, then two separate results: output and rule. It never edits the learner's code on its own: Reset
 * and Restore in the Code bar's ⋯ menu are the learner's choice and ask first (decision 0010).
 */
export function SingleConceptProblemView({ problem, rule, completed, onComplete, nextTitle, onNext }: Props) {
  const [source, setSource] = useState(problem.starter);
  const [runtime, setRuntime] = useState<RuntimeState>(initialRuntimeState);
  const [checked, setChecked] = useState<{ source: string; verdict: PracticeVerdict } | null>(null);
  const client = useRef<PythonWorkerClient | null>(null);
  const runControl = useRef<HTMLButtonElement>(null);
  const completion = useRef(onComplete);
  const [allBright, setAllBright] = useAllBright();
  const guide = useGuidedFocus(["rules", "plan", "code"], allBright);
  const [planOpen, setPlanOpen] = useState(true);
  const [resultsOpen, setResultsOpen] = useState(true);
  const [resultsTab, setResultsTab] = useState("output");
  const [editor, setEditor] = useState(0);
  // The editor's starting text changes only when the code is replaced; passing the live source rebuilt the editor on every keystroke.
  const [start, setStart] = useState(problem.starter);
  const [beforeReset, setBeforeReset] = useState<string | null>(null);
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
          // The learning report's review record (decision 0009); it never affects completion.
          recordRunOutcome({ problemId: problem.id, version: problem.version, tier: "basic" }, runOutcome({
            files: [{ name: "main.py", source: result.source }], untouched: result.source === problem.starter,
            error: result.error, expected: problem.expectedStdout, printed: result.stdout, functional: verdict.functional,
            concept: verdict.concept.status === "pass" || verdict.concept.status === "fail" ? verdict.concept.status : "other", conceptReason: verdict.concept.missing.join(" "),
          }));
        });
    });
    return () => { current = false; client.current?.dispose(); client.current = null; };
  }, [problem]);

  const active = runtime.status === "loading" || runtime.status === "running";
  const result = runtime.result;
  const stale = checked !== null && checked.source !== source;
  const verdict = checked && !stale ? checked.verdict : null;
  const run = () => { if (!active) { setChecked(null); setResultsOpen(true); setBeforeReset(null); client.current?.run(source); } };
  const printed = result ? result.stdout + (result.error ? `${result.stdout && !result.stdout.endsWith("\n") ? "\n" : ""}${result.error.type}: ${result.error.message}${result.error.line ? ` (line ${result.error.line})` : ""}` : "") : "";
  // Reset and Restore replace the editor's code; Restore is offered only while the code is still the untouched starter.
  const replace = (next: string) => { setSource(next); setStart(next); setEditor((n) => n + 1); };
  const reset = () => { setBeforeReset(source); replace(problem.starter); };
  const restore = beforeReset !== null && source === problem.starter ? () => { replace(beforeReset); setBeforeReset(null); } : undefined;
  const mark = verdict ? (verdict.complete ? " ✓" : " ✗") : "";

  return <section className="practice-problem" aria-labelledby="practice-problem-title" data-testid="single-concept-problem" data-problem-id={problem.id} {...guide.props}>
    <aside className="practice-brief" aria-label="Problem and Python rules">
      <div className="region-bar"><h2 className="region-label">Problem</h2></div>
      <div className="brief-body">
        <section className="focus-region" data-focus-region="problem" aria-label="The problem">
          <p className="practice-prompt">{problem.prompt}</p>
          <div className="practice-expected"><p className="rule-label">Expected output</p><pre data-testid="practice-expected">{problem.expectedStdout.replace(/\n$/, "")}</pre></div>
        </section>
        <section className="rules-section practice-rules focus-region" aria-labelledby="practice-rules-heading" data-focus-region="rules" data-focus-cue="Next: click here to read the Python rule">
          <h3 id="practice-rules-heading" className="section-label">Python rules</h3>
          <PythonRules currentId={rule.id} ruleIds={rulesFor(problem.id) ?? [rule.id]} />
        </section>
      </div>
    </aside>
    <PanelSplitter kind="brief" label="Resize the problem column" />
    <div className="practice-code">
      <PlanRegion sub="pseudocode" open={planOpen} onOpen={setPlanOpen} allBright={allBright} onAllBright={setAllBright}>
        <pre className="practice-pseudocode" data-testid="practice-pseudocode" tabIndex={0}>{problem.pseudocode.replace(/\n$/, "")}</pre>
      </PlanRegion>
      <div className="focus-region practice-code-region" data-focus-region="code" data-focus-cue="Click to start writing code">
      <div className="region-bar code-bar"><h2 className="region-label">Code <span className="region-sub">main.py</span></h2><span className="spacer" /><CodeMenu onReset={reset} onRestore={restore} disabled={active} /></div>
      <div className="practice-editor"><PythonEditor key={`${problem.id}:${editor}`} initialSource={start} onChange={setSource} learner /></div>
      <div className="practice-toolbar">
        <button ref={runControl} className="primary" onClick={run} disabled={active} data-focus-to="results">Run</button>
        <button className="stop" disabled={!active} onClick={() => { client.current?.stop(); requestAnimationFrame(() => runControl.current?.focus()); }}>Stop</button>
        <span className="practice-runtime" role="status" data-state={runtime.status}>{runtime.status === "idle" ? "Write or fix the code, then Run." : runtime.message}</span>
      </div>
      </div>
      <ResultsDock shown={runtime.status !== "idle"} open={resultsOpen} onOpen={setResultsOpen} tab={resultsTab} onTab={setResultsTab}
        extra={completed && nextTitle && <NextProblem title={nextTitle} onNext={onNext} />}
        tabs={[
          { id: "output", label: "Output", content: <div className="practice-output"><pre data-testid="practice-output">{result ? printed || "(nothing printed)" : ""}</pre></div> },
          { id: "check", label: <>Check<span className="tab-mark" data-complete={verdict?.complete}>{mark}</span></>, content: <div className="practice-check">
            {stale && <p className="note" data-testid="practice-stale">You changed the code after this Run. Run again to check it.</p>}
            {verdict ? <div className="practice-verdict" role="status" data-testid="practice-verdict" data-complete={verdict.complete}>
              <p className="practice-summary">{verdict.summary}</p>
              <ul>
                <li data-testid="practice-functional" data-status={verdict.functional}>{verdict.functional === "pass" ? "✓ Output matches" : "✗ Output does not match yet"}</li>
                <li data-testid="practice-concept" data-status={verdict.concept.status}>{verdict.concept.status === "pass" ? "✓ Uses the rule"
                  : verdict.concept.status === "unavailable" ? "– Rule check waits until the program runs without an error"
                  : <>✗ {verdict.concept.missing.join(" ")}</>}</li>
              </ul>
            </div> : !stale && <p className="note">Run checks two things: the output, and whether the rule was used.</p>}
          </div> },
        ]} />
    </div>
  </section>;
}
