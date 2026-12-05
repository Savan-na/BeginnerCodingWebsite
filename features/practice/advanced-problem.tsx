"use client";
import { useEffect, useRef, useState } from "react";
import type { AdvancedProblem } from "../../content/schema/advanced";
import type { ExecutionResult, ModuleFile, RuntimeState } from "../../lib/contracts/runtime";
import { parsePythonStructure } from "../../lib/parser/python-parser";
import { checkArrangement, initialArrangement } from "../../lib/practice/arrange-check";
import { checkConcept, combineConcepts, type ConceptCheckResult } from "../../lib/practice/concept-check";
import { buildIterationTable, locateGivenData, withEdgeValue, type IterationTable } from "../../lib/practice/run-check";
import { judgeAdvanced, type EdgeRun, type EdgeState } from "../../lib/practice/practice-policy";
import { PythonEditor } from "../code-editor/python-editor";
import { PythonRules } from "../hints/python-rules";
import { PanelSplitter } from "../problem/panel-splitter";
import { useAllBright, useGuidedFocus } from "../problem/guided-focus";
import { CodeMenu, NextProblem, PlanRegion } from "../problem/workspace-parts";
import { PythonWorkerClient, initialRuntimeState } from "../runtime/worker-client";
import { ArrangeBoard } from "./arrange-board";
import { ResultsDock } from "./results-dock";
import { recordRunOutcome } from "./review-log";
import { runOutcome } from "../../lib/report/run-outcome";
import type { Arrangement } from "../../lib/practice/arrange-check";

interface Props {
  problem: AdvancedProblem;
  status: "not-started" | "completed" | "completed-with-answer";
  onComplete: (problem: AdvancedProblem, answerViewed: boolean) => void;
  nextTitle: string | null;
  onNext: () => void;
}
type Files = Record<string, string>;
interface Checked { files: Files; execution: ExecutionResult; concept: ConceptCheckResult; table: IterationTable }

const LETTERS = ["A", "B", "C"];
const finalStatuses = new Set(["finished", "failed", "output_limit", "timeout", "stopped"]);
const outputOf = (r: ExecutionResult) => r.stdout + (r.error ? `${r.stdout && !r.stdout.endsWith("\n") ? "\n" : ""}${r.error.type}: ${r.error.message}${r.error.location && r.error.location.file !== "main.py" ? ` (${r.error.location.file}, line ${r.error.location.line})` : ""}` : "");
const trimmed = (text: string) => text.replace(/\n$/, "");
const sameFiles = (a: Files, b: Files) => Object.keys(a).length === Object.keys(b).length && Object.keys(a).every((k) => a[k] === b[k]);

/**
 * One Advanced problem (decision 0008 §3, specification Section 7.7): the problem, the human
 * solution as sentences to order (Think it through), the plan in pseudocode, then the learner's own code in one or more files.
 * Run checks the main data and every test case in the real worker. The reference answer can be
 * shown after at least one Run; it is never copied into the learner's code.
 */
export function AdvancedProblemView({ problem, status, onComplete, nextTitle, onNext }: Props) {
  const starters: Files = Object.fromEntries(problem.files.map((f) => [f.name, f.starter]));
  const [order, setOrder] = useState(() => initialArrangement(`${problem.id}:thinking`, problem.thinking, []));
  const [files, setFiles] = useState<Files>(starters);
  const [tab, setTab] = useState("main.py");
  const [runtime, setRuntime] = useState<RuntimeState>(initialRuntimeState);
  const [checked, setChecked] = useState<Checked | null>(null);
  const [tests, setTests] = useState<{ files: Files; state: EdgeState } | null>(null);
  const [ran, setRan] = useState(false);
  const [answerShown, setAnswerShown] = useState(false);
  const [answerViewed, setAnswerViewed] = useState(false);
  const client = useRef<PythonWorkerClient | null>(null);
  const testClient = useRef<{ client: PythonWorkerClient; settle: ((r: RuntimeState) => void) | null } | null>(null);
  const generation = useRef(0);
  const completion = useRef(onComplete);
  const [allBright, setAllBright] = useAllBright();
  const guide = useGuidedFocus(["thinking", "rules", "plan", "code"], allBright);
  const [planOpen, setPlanOpen] = useState(true);
  const [resultsOpen, setResultsOpen] = useState(true);
  const [resultsTab, setResultsTab] = useState("output");
  const [editor, setEditor] = useState(0);
  // Starting text for the editor, taken when the code is replaced or the file tab changes (not on every keystroke).
  const [shown, setShown] = useState<Files>(starters);
  const [beforeReset, setBeforeReset] = useState<Files | null>(null);
  useEffect(() => { completion.current = onComplete; }, [onComplete]);

  const modulesOf = (all: Files): ModuleFile[] => problem.files.slice(1).map((f) => ({ name: f.name, source: all[f.name] }));

  // Test cases run after the main data, against exactly the files that ran.
  const runTests = async (ranFiles: Files) => {
    const holder = testClient.current, mine = ++generation.current;
    if (!holder) return;
    const location = await parsePythonStructure(ranFiles["main.py"]).then((s) => locateGivenData(s, problem.givenData))
      .catch(() => ({ status: "missing" as const, message: "The code could not be read." }));
    if (mine !== generation.current) return;
    if (location.status !== "found") { setTests({ files: ranFiles, state: { status: "unavailable", message: location.message } }); return; }
    const done: EdgeRun[] = [];
    setTests({ files: ranFiles, state: { status: "running", done: [] } });
    for (const testCase of problem.edgeCases) {
      const result = await new Promise<RuntimeState>((resolve) => { holder.settle = resolve; holder.client.run(withEdgeValue(ranFiles["main.py"], location, testCase.value), "run", modulesOf(ranFiles)); });
      holder.settle = null;
      if (mine !== generation.current) return;
      const r = result.result;
      done.push({ value: testCase.value, why: testCase.why, expectedStdout: testCase.expectedStdout,
        stdout: r ? outputOf(r) : result.message, error: r?.error ? r.error.type : r ? null : result.status, pass: !!r && r.status === "finished" && r.stdout === testCase.expectedStdout });
      setTests({ files: ranFiles, state: { status: "running", done: [...done] } });
    }
    setTests({ files: ranFiles, state: { status: "done", results: done } });
  };
  const runTestsRef = useRef(runTests);
  useEffect(() => { runTestsRef.current = runTests; });
  const ranFilesRef = useRef<Files>(starters);

  useEffect(() => {
    let current = true;
    const generations = generation;
    client.current = new PythonWorkerClient((next) => {
      if (!current) return;
      setRuntime(next);
      const result = next.result;
      if (!result) return;
      const ranFiles = ranFilesRef.current;
      void Promise.all(problem.files.map(async (f) => {
        const snapshot = await parsePythonStructure(ranFiles[f.name]);
        return { name: f.name, snapshot, concept: checkConcept(snapshot, problem.requirements.filter((r) => (r.file ?? "main.py") === f.name)) };
      }))
        .then((parsed) => ({ concept: combineConcepts(parsed.map((p) => p.concept)), table: buildIterationTable(parsed[0].snapshot, result.trace, result.traceTruncated) }))
        .catch(() => ({ concept: { status: "unavailable" as const, missing: [] }, table: { status: "no-loop" as const } }))
        .then(({ concept, table }) => {
          if (!current) return;
          setChecked({ files: ranFiles, execution: result, concept, table });
          if (result.status === "finished") void runTestsRef.current(ranFiles);
          else setTests(null);
        });
    });
    const holder: { client: PythonWorkerClient; settle: ((r: RuntimeState) => void) | null } = { client: null!, settle: null };
    holder.client = new PythonWorkerClient((next) => { if (current && finalStatuses.has(next.status)) holder.settle?.(next); });
    testClient.current = holder;
    return () => { current = false; generations.current++; client.current?.dispose(); client.current = null; holder.client.dispose(); testClient.current = null; };
  }, [problem]);

  const active = runtime.status === "loading" || runtime.status === "running";
  const testsRunning = tests?.state.status === "running";
  const fresh = checked !== null && sameFiles(checked.files, files) ? checked : null;
  const stale = checked !== null && !fresh;
  const testState: EdgeState = tests && sameFiles(tests.files, files) ? tests.state : { status: "not-run" };
  const verdict = fresh ? judgeAdvanced(problem, fresh.execution, fresh.concept, testState) : null;
  const completeNow = verdict?.complete ?? false;
  useEffect(() => { if (completeNow) completion.current(problem, answerViewed); }, [completeNow, problem, answerViewed]);
  // The learning report's review record (decision 0009): once per checked run, after its test cases settle.
  const recorded = useRef<Checked | null>(null);
  const settled = fresh && (fresh.execution.status !== "finished" || testState.status === "done" || testState.status === "unavailable") ? fresh : null;
  const error = settled?.execution.error, failing = testState.status === "done" ? testState.results.find((r) => !r.pass) : undefined;
  const outcome = settled && verdict ? runOutcome({
    files: problem.files.map((f) => ({ name: f.name, source: settled.files[f.name] })),
    untouched: problem.files.every((f) => settled.files[f.name] === f.starter),
    error: error ? { type: error.type, message: error.message, file: error.location?.file ?? null, line: error.location?.line ?? error.line } : null,
    expected: problem.expectedStdout, printed: settled.execution.stdout, functional: verdict.functional,
    tests: testState.status === "done" ? (failing ? { value: failing.value, expected: failing.expectedStdout, printed: failing.stdout } : "pass") : "other",
    concept: verdict.concept.status === "pass" || verdict.concept.status === "fail" ? verdict.concept.status : "other", conceptReason: verdict.concept.missing.join(" "),
  }) : null;
  useEffect(() => {
    if (!settled || recorded.current === settled) return;
    recorded.current = settled;
    recordRunOutcome({ problemId: problem.id, version: problem.version, tier: "advanced" }, outcome);
  }, [settled, outcome, problem]);

  const inOrder = (state: Arrangement) => checkArrangement(problem.thinking, [], state, false).status === "pass";
  const orderCorrect = inOrder(order);
  // The plan unlocks, and comes forward, once the sentences are in order or restored.
  const arrange = (next: Arrangement) => { setOrder(next); if (!orderCorrect && inOrder(next)) { setPlanOpen(true); guide.focus("plan"); } };
  const run = () => {
    if (active || testsRunning) return;
    generation.current++;
    setTests(null);
    ranFilesRef.current = files;
    setRan(true);
    setResultsOpen(true);
    setBeforeReset(null);
    client.current?.run(files["main.py"], "trace", modulesOf(files));
  };
  const stop = () => { client.current?.stop(); generation.current++; testClient.current?.client.stop(); setTests(null); };
  const showAnswer = () => { setAnswerShown(true); setAnswerViewed(true); };
  // Reset and Restore replace every file; Restore is offered only while the files are still the untouched starters.
  const replace = (next: Files) => { setFiles(next); setShown(next); setEditor((n) => n + 1); };
  const reset = () => { setBeforeReset(files); replace(starters); };
  const restore = beforeReset !== null && sameFiles(files, starters) ? () => { replace(beforeReset); setBeforeReset(null); } : undefined;
  const table = fresh?.table ?? null;
  const results = testState.status === "done" ? testState.results : testState.status === "running" ? testState.done : [];
  const edgesMark = verdict?.edges === "pass" ? " ✓" : verdict?.edges === "fail" ? " ✗" : "";

  return <section className="practice-problem advanced-problem" aria-labelledby="advanced-title" data-testid="advanced-problem" data-problem-id={problem.id} {...guide.props}>
    <aside className="practice-brief" aria-label="Problem, think it through and Python rules">
      <div className="region-bar"><h2 className="region-label">Problem</h2></div>
      <div className="brief-body">
        <section className="focus-region" data-focus-region="problem" aria-label="The problem">
          <p className="practice-prompt">{problem.prompt}</p>
          <table className="five-examples"><caption className="rule-label">Examples</caption><thead><tr><th>Data</th><th>Prints</th></tr></thead>
            <tbody>{problem.examples.map((e) => <tr key={e.data}><td><code>{e.data}</code></td><td><pre className="example-output">{e.answer}</pre>{e.note && <span className="note">{e.note}</span>}</td></tr>)}</tbody></table>
          {problem.files.length > 1 && <p className="note">This program has {problem.files.length} files: {problem.files.map((f) => f.name).join(", ")}. main.py runs first.</p>}
        </section>

        <section className="think-section focus-region" aria-labelledby="thinking-heading" data-focus-region="thinking" data-focus-cue="Next: click here to put the solution in order">
          <h3 id="thinking-heading" className="section-label">Think it through <span className="section-sub">how a person would solve it</span></h3>
          <p className="five-intro">These sentences say what to keep, what to do and what to print. Put them in the order you would work.</p>
          <ArrangeBoard name="thinking" cards={problem.thinking} wrong={[]} withDepth={false} state={order} onChange={arrange}
            onRestore={() => arrange({ order: problem.thinking.map((c) => c.id), unused: [], depths: {} })} />
        </section>

        <section className="rules-section practice-rules focus-region" aria-labelledby="advanced-rules-heading" data-focus-region="rules" data-focus-cue="Next: click here for the Python rules">
          <h3 id="advanced-rules-heading" className="section-label">Python rules</h3>
          <PythonRules ruleIds={problem.rules} />
        </section>
      </div>
    </aside>
    <PanelSplitter kind="brief" label="Resize the problem column" />
    <div className="practice-code">
      <PlanRegion sub="pseudocode" open={planOpen} onOpen={setPlanOpen} allBright={allBright} onAllBright={setAllBright} locked={!orderCorrect} className="advanced-plan">
        {orderCorrect ? <pre className="advanced-pseudocode" data-testid="advanced-pseudocode" tabIndex={0}>{trimmed(problem.pseudocode)}</pre>
          : <div className="pseudocode-locked">
            <pre className="advanced-pseudocode" aria-hidden="true" inert>{trimmed(problem.pseudocode)}</pre>
            <p className="pseudocode-lock-message" data-testid="pseudocode-waiting">Put the sentences on the left in order, or choose Show the correct order, to unlock the plan.</p>
          </div>}
      </PlanRegion>
      <div className="focus-region practice-code-region" data-focus-region="code" data-focus-cue="Click to start writing code">
      <div className="region-bar code-bar">
        <h2 className="region-label">Code{problem.files.length === 1 && <span className="region-sub">main.py</span>}</h2>
        {problem.files.length > 1 && <div className="file-tabs" role="tablist" aria-label="Files">
          {problem.files.map((f) => <button key={f.name} role="tab" aria-selected={tab === f.name} onClick={() => { setShown(files); setTab(f.name); }}>{f.name}{files[f.name] !== f.starter && <span className="sr-only"> (edited)</span>}</button>)}
        </div>}
        <span className="spacer" /><CodeMenu onReset={reset} onRestore={restore} disabled={active || testsRunning} />
      </div>
      <div className="practice-editor"><PythonEditor key={`${problem.id}:${tab}:${editor}`} initialSource={shown[tab]} onChange={(source) => setFiles((all) => ({ ...all, [tab]: source }))} learner /></div>
      <div className="practice-toolbar">
        <button className="primary" onClick={run} disabled={active || testsRunning} data-focus-to="results">Run</button>
        <button className="stop" disabled={!active && !testsRunning} onClick={stop}>Stop</button>
        <span className="practice-runtime" role="status" data-state={runtime.status}>{testsRunning ? "Running the test cases…" : runtime.status === "idle" ? "Write the code, then Run. Keep the given-data line in main.py." : runtime.message}</span>
        {ran && !answerShown && <button className="answer-button" onClick={showAnswer} data-testid="show-answer">Show reference answer</button>}
      </div>
      </div>
      <ResultsDock shown={ran} open={resultsOpen} onOpen={setResultsOpen} tab={resultsTab} onTab={setResultsTab}
        extra={status !== "not-started" && nextTitle && <NextProblem title={nextTitle} onNext={onNext} />}
        tabs={[
          { id: "output", label: <>Output<span className="tab-mark" data-complete={verdict?.complete}>{verdict ? (verdict.complete ? " ✓" : " ✗") : ""}</span></>, content: <div className="output-tab">
            <div className="practice-output"><p className="rule-label">Your output</p><pre data-testid="practice-output">{runtime.result ? outputOf(runtime.result) || "(nothing printed)" : ""}</pre>
              <p className="rule-label">Expected</p><pre data-testid="practice-expected">{trimmed(problem.expectedStdout)}</pre></div>
            <div className="practice-check">
              <p className="rule-label">Result</p>
              {stale && <p className="note" data-testid="practice-stale">You changed the code after this Run. Run again to check it.</p>}
              {verdict ? <div className="practice-verdict" role="status" data-testid="practice-verdict" data-complete={verdict.complete}>
                <p className="practice-summary">{verdict.summary}</p>
                <ul>
                  <li data-testid="practice-functional" data-status={verdict.functional}>{verdict.functional === "pass" ? "✓ Main data: output matches" : "✗ Main data: output does not match yet"}</li>
                  <li data-testid="practice-edges" data-status={verdict.edges}>{verdict.edges === "pass" ? `✓ Test cases: all ${problem.edgeCases.length} pass`
                    : verdict.edges === "fail" ? `✗ Test cases: ${results.filter((r) => !r.pass).length} of ${problem.edgeCases.length} do not pass`
                    : verdict.edges === "unavailable" ? "– Test cases cannot run: see Test cases" : testsRunning ? "… Test cases are running" : "– Test cases run after the main data runs without an error"}</li>
                  <li data-testid="practice-concept" data-status={verdict.concept.status}>{verdict.concept.status === "pass" ? "✓ Uses the ideas this problem practises"
                    : verdict.concept.status === "unavailable" ? "– Idea check waits until the program runs without an error" : <>✗ {verdict.concept.missing.join(" ")}</>}</li>
                </ul>
              </div> : !stale && <p className="note">Run checks the main data, then every test case.</p>}
            </div>
          </div> },
          { id: "tests", label: <>Test cases<span className="tab-mark" data-complete={verdict?.edges === "pass"}>{edgesMark}</span></>, content: <div className="advanced-details">
            <p className="note">Each test replaces only the given data, <code>{problem.givenData.name} = …</code>, and runs your files again.</p>
            {testState.status === "unavailable" && <p role="status" className="note" data-testid="edges-unavailable">{testState.message}</p>}
            <ul className="five-edges" data-testid="five-edges">
              {problem.edgeCases.map((e, i) => { const r = results[i]; return <li key={e.value} data-status={r ? (r.pass ? "pass" : "fail") : "waiting"}>
                <code>{problem.givenData.name} = {e.value}</code> <span className="note">{e.why}</span>
                <span className="five-edge-result">{r ? <>{r.pass ? "✓" : "✗"} printed <code>{trimmed(r.stdout) || "(nothing)"}</code>, expected <code>{trimmed(e.expectedStdout)}</code></> : testsRunning ? "…" : ""}</span>
              </li>; })}
            </ul>
          </div> },
          { id: "passes", label: "Each pass", content: table?.status === "ready" && table.rows.length > 0 ? <div className="advanced-passes">
            <div className="five-trace-wrap"><table className="five-trace" data-testid="five-trace">
              <caption className="note">Values after each pass of the main loop, from the real run of main.py.</caption>
              <thead><tr><th scope="col">Pass</th>{table.loopVar && <th scope="col"><code>{table.loopVar}</code></th>}
                {table.conditions.map((c, i) => <th key={i} scope="col" title={c}>{LETTERS[i]}?</th>)}
                {table.variables.map((v) => <th key={v} scope="col"><code>{v}</code></th>)}</tr></thead>
              <tbody>{table.rows.map((r) => <tr key={r.pass}><th scope="row">{r.pass}</th>{table.loopVar && <td>{r.loopValue}</td>}
                {r.branches.map((b, i) => <td key={i} data-branch={b}>{b}</td>)}
                {table.variables.map((v) => <td key={v}>{r.values[v]}</td>)}</tr>)}</tbody>
            </table></div>
            {table.conditions.length > 0 && <ul className="five-legend">{table.conditions.map((c, i) => <li key={i}><strong>{LETTERS[i]}</strong> <code>{c}</code>: Yes means that if ran its lines in this pass.</li>)}</ul>}
            {table.unfinished && <p className="note">The run stopped before every pass finished, or the table reached its limit. Later passes are not shown.</p>}
          </div> : <p className="note" data-testid="passes-empty">{fresh ? "This run has no main loop to show pass by pass." : "Run the program to see the values after each pass of its main loop."}</p> },
        ]} />
      {answerShown && <section className="advanced-answer" aria-labelledby="answer-heading" data-testid="reference-answer">
        <div className="advanced-answer-head"><h3 id="answer-heading">Reference answer</h3><button onClick={() => setAnswerShown(false)}>Hide</button></div>
        <p className="note">One correct way to write it. Yours can differ and still be right. Finishing after viewing it is shown as Completed after viewing the reference answer, which is fine.</p>
        {problem.reference.map((f) => <div key={f.name}><p className="rule-label">{f.name}</p><pre>{trimmed(f.source)}</pre></div>)}
      </section>}
    </div>
  </section>;
}
