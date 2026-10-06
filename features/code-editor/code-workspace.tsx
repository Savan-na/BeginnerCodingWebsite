"use client";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { PythonEditor, type PythonEditorHandle } from "./python-editor";
import { NextStepPanel } from "../next-step/next-step-panel";
import type { ProblemDefinition } from "../../content/schema/problem";
import type { StepHighlight } from "../../lib/contracts/next-step-flow";
import { PythonWorkerClient, initialRuntimeState } from "../runtime/worker-client";
import { parsePython } from "../../lib/parser/python-parser";
import type { CodeAnalysis } from "../../lib/contracts/analysis";
import type { ExecutionMode } from "../../lib/contracts/runtime";
import type { ProblemAssessment } from "../../lib/contracts/assessment";
import { additionAssessment } from "../../content/variables/add-two-numbers-assessment";
import { AssessmentSession } from "../assessment/session";
import { AssessmentResults } from "../assessment/assessment-results";
import type { HintReveal } from "../hints/evidence";
import type { NextStepEvent } from "../../lib/contracts/next-step-flow";
import type { AttemptClassification } from "../../lib/contracts/attempt-classification";
import { AttemptSession } from "../attempt/attempt-session";
import { AttemptResult } from "../attempt/attempt-result";
import { LocalSaveFeedback } from "../persistence/local-save-status";
import type { LocalSaveStatus, LocalAttemptRecord } from "../../lib/contracts/local-attempt";
import type { LocalAttemptSession } from "../persistence/local-attempt-session";
import { LocalDataControls } from "../persistence/local-data-controls";
import { TraceReplayController, initialReplayState, isTraceCurrent, traceLine, traceSteps } from "../../lib/debugger/replay";
import type { ReplayState } from "../../lib/contracts/trace-replay";
import type { SemanticRecognition } from "../../lib/contracts/semantic";
import { parsePythonStructure } from "../../lib/parser/python-parser";
import { recogniseProblem } from "../../lib/step-engine/recognise";
import { TracePanel } from "../debugger/trace-panel";
import { traceDecoration } from "../debugger/trace-decoration";
import { TeachingErrorSession } from "../teaching-errors/session";
import type { TeachingErrorResult } from "../../lib/contracts/teaching-error";
import { isTeachingResultCurrent } from "../../lib/teaching-errors/explain";
import { TeachingErrorPanel } from "../teaching-errors/teaching-error-panel";
import { errorDecoration } from "../teaching-errors/error-decoration";
import { RawErrorReport } from "../teaching-errors/raw-error-report";

export function CodeWorkspace({ initialSource, plan, help, problem, attemptId, hintEvidence, restoredSteps, localSaveStatus, continuity, lifecycleNotice, onLifecycleNotice, onRestoreAttempt, onSourceChange, onStepEvidence, onHint, onStep }: { initialSource: string; plan?: ReactNode; help?: ReactNode; problem?: ProblemDefinition; attemptId?: () => string; hintEvidence?: HintReveal[]; restoredSteps?: readonly NextStepEvent[]; localSaveStatus?: LocalSaveStatus; continuity?: LocalAttemptSession; lifecycleNotice?: string; onLifecycleNotice?: (message: string) => void; onRestoreAttempt?: (record: LocalAttemptRecord) => void; onSourceChange?: (source: string) => void; onStepEvidence?: (events: readonly NextStepEvent[]) => void; onHint?: (id: string | null) => void; onStep?: (id: string | null) => void }) {
  const [source, setSource] = useState(initialSource);
  const [runtime, setRuntime] = useState(initialRuntimeState);
  const [analysis, setAnalysis] = useState<CodeAnalysis | null>(null);
  const [parseStatus, setParseStatus] = useState("Parser loading…");
  const client = useRef<PythonWorkerClient | null>(null);
  const assessmentSession = useRef<AssessmentSession | null>(null);
  const [assessment, setAssessment] = useState<ProblemAssessment | null>(null);
  const attemptSession = useRef<AttemptSession | null>(null);
  const [classification, setClassification] = useState<AttemptClassification | null>(null);
  const currentFindings = useRef<{ assessment: ProblemAssessment | null; classification: AttemptClassification | null }>({ assessment: null, classification: null });
  const readFindings = useCallback(() => currentFindings.current, []);
  const liveRuntime = useRef({ state: initialRuntimeState, epoch: 0 });
  const [handle, setHandle] = useState<PythonEditorHandle | null>(null), [highlight, setHighlight] = useState<StepHighlight | null>(null), [nextBusy, setNextBusy] = useState(false);
  const [stepContext, setStepContext] = useState<HTMLDivElement | null>(null);
  const restoredEvidence = useRef({ hints: hintEvidence ?? [], steps: restoredSteps ?? [] });
  const replayController = useRef<TraceReplayController | null>(null);
  const [replay, setReplay] = useState<ReplayState>(initialReplayState);
  const [traceRecognition, setTraceRecognition] = useState<{ runId: string; revision: number; result: SemanticRecognition } | null>(null);
  const teachingSession = useRef<TeachingErrorSession | null>(null);
  const teachingDecoration = useRef<ReturnType<typeof errorDecoration> | null>(null);
  const [teachingError, setTeachingError] = useState<TeachingErrorResult | null>(null);
  const replayAction = useCallback((action: "previous" | "next" | "play" | "pause" | "tick", runId?: string) => {
    const controller = replayController.current;
    if (action === "previous" || action === "next") controller?.navigate(action === "previous" ? -1 : 1);
    else if (action === "tick") controller?.tick(runId ?? "");
    else controller?.[action]();
  }, []);
  const nextContext = useCallback(() => {
    if (!problem) throw new Error("Problem context unavailable");
    const { state, epoch } = liveRuntime.current;
    return { problem, runtimeEpoch: epoch, latestRuntime: state.result ? { problemId: problem.id, contentVersion: problem.version, result: state.result } : undefined };
  }, [problem]);
  const showHighlight = useCallback((next: StepHighlight | null) => { setHighlight(next); onStep?.(next?.stepId ?? null); }, [onStep]);
  useEffect(() => {
    const teaching: TeachingErrorSession | null = problem && attemptId ? new TeachingErrorSession(problem, { workspaceId: crypto.randomUUID(), attemptId: attemptId(), problemId: problem.id, contentVersion: problem.version, source: initialSource }, (value) => {
      setTeachingError(value);
      teachingDecoration.current?.show(teaching && isTeachingResultCurrent(value, teaching.currentContext()) ? value : null);
    }) : null;
    teachingSession.current = teaching;
    const replaySession = problem && attemptId ? new TraceReplayController({ attemptId: attemptId(), problemId: problem.id, contentVersion: problem.version, source: initialSource }, (value) => { setReplay(value); onStep?.(null); }) : null;
    replayController.current = replaySession;
    const attempt = problem && attemptId ? new AttemptSession({ attemptId: attemptId(), problemId: problem.id, contentVersion: problem.version }, (value) => { currentFindings.current.classification = value; setClassification(value); }) : null;
    attemptSession.current = attempt;
    attempt?.hintsReceived(restoredEvidence.current.hints);
    attempt?.nextStepsReceived(restoredEvidence.current.steps);
    const session: AssessmentSession | null = problem ? new AssessmentSession(problem, additionAssessment, initialSource, crypto.randomUUID(), (value) => {
      setAssessment(value);
      currentFindings.current.assessment = value;
      if (session) attempt?.assessmentChanged(value, session.sourceSnapshot(), session.latestRunId());
    }) : null;
    assessmentSession.current = session;
    session?.start();
    client.current = new PythonWorkerClient((next) => {
      const previous = liveRuntime.current.state;
      if (previous.runId !== next.runId || previous.result !== next.result) liveRuntime.current.epoch++;
      liveRuntime.current.state = next; setRuntime(next);
      replaySession?.runtimeChanged(next);
      teaching?.runtimeChanged(next, liveRuntime.current.epoch);
      session?.runtimeChanged(next);
    });
    return () => { client.current?.dispose(); client.current = null; session?.dispose(); assessmentSession.current = null; attempt?.dispose(); attemptSession.current = null; replayController.current = null; teaching?.dispose(); teachingSession.current = null; teachingDecoration.current?.show(null); };
  }, [problem, initialSource, attemptId, onStep]);
  useEffect(() => { if (hintEvidence) attemptSession.current?.hintsReceived(hintEvidence); }, [hintEvidence]);
  const stepEvidence = useCallback((events: NextStepEvent[]) => { attemptSession.current?.nextStepsReceived(events); onStepEvidence?.(events); }, [onStepEvidence]);
  const sourceChanged = useCallback((next: string) => {
    teachingSession.current?.sourceChanged(next);
    replayController.current?.sourceChanged(next);
    setSource(next);
    assessmentSession.current?.sourceChanged(next);
    onSourceChange?.(next);
  }, [onSourceChange]);
  useEffect(() => {
    if (!handle) return;
    const decoration = errorDecoration(handle), session = teachingSession.current;
    teachingDecoration.current = decoration;
    const value = session?.current();
    decoration.show(value && session && isTeachingResultCurrent(value, session.currentContext()) ? value : null);
    return () => { decoration.dispose(); teachingDecoration.current = null; };
  }, [handle]);
  useEffect(() => {
    const trace = replay.trace;
    if (!trace || !problem) return;
    let cancelled = false;
    void parsePythonStructure(trace.context.source).then((syntax) => {
      if (!cancelled) setTraceRecognition({ runId: trace.runId, revision: trace.context.revision, result: recogniseProblem(syntax, problem) });
    }).catch(() => { if (!cancelled) setTraceRecognition(null); });
    return () => { cancelled = true; };
  }, [replay.trace, problem]);
  useEffect(() => {
    if (!handle) return;
    const decoration = traceDecoration(handle);
    const event = replay.status === "ready" ? replay.trace?.events[replay.index] : undefined;
    decoration.show(event && replay.trace && replayController.current && isTraceCurrent(replay.trace, replayController.current.sourceContext()) ? traceLine(replay.trace.context.source, event) : null);
    return () => decoration.dispose();
  }, [handle, replay]);
  useEffect(() => {
    let stale = false;
    const timer = setTimeout(() => {
      void parsePython(source).then((result) => {
        if (stale) return;
        setAnalysis(result);
        setParseStatus(result.syntaxState === "parseable" ? "Python syntax tree available" : result.syntaxState === "empty" ? "Empty source" : "Partial syntax tree available · inspect diagnostics");
      }).catch(() => { if (!stale) { setAnalysis(null); setParseStatus("Parser unavailable or source too large. Reload to retry; Python Run remains available."); } });
    }, 150);
    return () => { stale = true; clearTimeout(timer); };
  }, [source]);
  const active = runtime.status === "loading" || runtime.status === "running";
  const run = (mode: ExecutionMode) => {
    if (!client.current || ["loading", "running"].includes(liveRuntime.current.state.status)) return;
    const captured = handle?.editor.getModel()?.getValue() ?? source;
    if (assessmentSession.current && !assessmentSession.current.captureRun(captured)) return;
    teachingSession.current?.captureRun(captured, mode);
    replayController.current?.begin(mode);
    client.current.run(captured, mode);
  };
  const currentTeaching = (value: TeachingErrorResult) => {
    const session = teachingSession.current;
    if (!session || handle?.editor.getModel()?.getValue() !== value.snapshot.source || !isTeachingResultCurrent(value, session.currentContext())) return null;
    const fresh = session.current();
    return isTeachingResultCurrent(fresh, session.currentContext()) ? fresh : null;
  };
  return <div className="workspace">
    <section className="panel" aria-labelledby="source-heading">
      {plan}
      {localSaveStatus && <LocalSaveFeedback value={localSaveStatus} />}
      <div className="panel-heading"><h2 id="source-heading">Python source</h2><span>{onSourceChange ? "Local progress status above" : "In memory · reload clears edits"}</span></div>
      <PythonEditor initialSource={initialSource} onChange={sourceChanged} onReady={setHandle} highlight={highlight} />
      {problem && attemptId && onHint && <NextStepPanel handle={handle} contextHost={stepContext} context={nextContext} attemptId={attemptId} onHint={onHint} onHighlight={showHighlight} onBusy={setNextBusy} onMapping={(id) => onStep?.(id)} onEvidence={stepEvidence} restoredHistory={restoredSteps} />}
      <div className="controls">
        <button className="primary" disabled={active || nextBusy} onClick={() => run("run")}>Run</button>
        <button disabled={!active} onClick={() => client.current?.stop()}>Stop</button>
        <button disabled={active || nextBusy} onClick={() => run("trace")}>{problem ? "Debug" : "Capture trace"}</button>
      </div>
      <p className="note">Run captures the current source. Editing during a run changes only the next run. Trace capture records execution; it does not pause Python.</p>
      {continuity && problem && localSaveStatus && onLifecycleNotice && onRestoreAttempt && <LocalDataControls session={continuity} problem={problem} handle={handle} readFindings={readFindings} status={localSaveStatus} disabled={active || nextBusy} notice={lifecycleNotice ?? ""} onNotice={onLifecycleNotice} onRestore={onRestoreAttempt} />}
    </section>
    <section className="panel" aria-labelledby="runtime-heading">
      {help}
      {problem && <div ref={setStepContext} data-testid="next-step-context" />}
      {problem && <AssessmentResults value={assessment} />}
      {problem && attemptId && <AttemptResult value={classification} />}
      {problem && <TracePanel state={replay} onAction={replayAction} problem={problem} onMapping={onStep} stepIds={replay.status === "ready" && replay.trace && replay.trace.context.source === source ? traceSteps(replay.trace, replay.trace.context, replay.trace.events[replay.index], traceRecognition?.runId === replay.trace.runId && traceRecognition.revision === replay.trace.context.revision ? traceRecognition.result : null, problem) : []} />}
      <div className="panel-heading"><h2 id="runtime-heading">Output &amp; errors</h2><span data-testid="runtime-state">{runtime.status}</span></div>
      <p role="status" aria-live="polite">{runtime.message}</p>
      {runtime.result && runtime.result.source !== source && <p className="note">These results belong to an earlier source snapshot.</p>}
      <h3>Standard output</h3><pre data-testid="stdout">{runtime.result?.stdout || "No output yet."}</pre>
      <h3>Standard error</h3><pre data-testid="stderr">{runtime.result?.stderr || "No standard-error output."}</pre>
      <RawErrorReport error={runtime.result?.error} learner={!!problem} stale={teachingError?.status === "stale"} />
      {problem && <TeachingErrorPanel value={teachingError} disabled={active || nextBusy} onDebug={(value) => {
        if (currentTeaching(value)?.actions.debugAvailable && !nextBusy) run("trace");
      }} onHint={(value) => {
        const fresh = currentTeaching(value);
        if (fresh?.actions.hint && !active && !nextBusy) onHint?.(fresh.actions.hint.id);
      }} />}
      {!problem && runtime.result?.mode === "trace" && <details open><summary>Execution trace · {runtime.result.trace.length} events{runtime.result.traceTruncated ? " · truncated" : ""}</summary><p className="note">Line events show variables before that line executes. A missing key means the variable does not exist yet; None is a value.</p><pre data-testid="trace">{JSON.stringify(runtime.result.trace.slice(0, 40), null, 2)}</pre><p className="note">Preview shows the first 40 captured events. Replay controls are available in the learning workspace.</p></details>}
    </section>
    <section className="panel parser-panel" aria-label="Parser inspection">
      <h2>Python syntax inspection</h2><p role="status" data-testid="parser-status">{parseStatus}</p>
      {analysis && analysis.source === source && <><p>{analysis.namedNodeCount} named syntax nodes · {analysis.diagnostics.length} diagnostics</p><ul>{analysis.diagnostics.map((item, i) => <li key={i}>Line {item.line}, column {item.column}: {item.message}</li>)}</ul><details><summary>Inspect syntax tree</summary><pre data-testid="syntax-tree">{analysis.rootExpression}</pre></details></>}
      <p className="note">A syntax tree is structural information. It does not prove that a program works or satisfies a learning objective.</p>
    </section>
  </div>;
}
