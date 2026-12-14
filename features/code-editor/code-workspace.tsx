"use client";
import { BoundaryFeedback } from "../teaching-errors/boundary-feedback";
import { Chevron } from "../ui/chevron";
import { sameAssessmentSnapshot } from "../../lib/assessment/correlation";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { PythonEditor, type PythonEditorHandle, type EditorZones } from "./python-editor";
import { NextStepPanel } from "../next-step/next-step-panel";
import type { ProblemDefinition } from "../../content/schema/problem";
import type { StepHighlight } from "../../lib/contracts/next-step-flow";
import { PythonWorkerClient, initialRuntimeState } from "../runtime/worker-client";
import { parsePython } from "../../lib/parser/python-parser";
import type { CodeAnalysis } from "../../lib/contracts/analysis";
import type { ExecutionMode } from "../../lib/contracts/runtime";
import type { ProblemAssessment } from "../../lib/contracts/assessment";
import { assessmentFor } from "../../content/variables/workspace-profiles";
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
import { traceHover, type TraceHoverState } from "../debugger/trace-hover";
import type { SessionContinue } from "../session/workspace-handoff";
import { traceDecoration } from "../debugger/trace-decoration";
import { TeachingErrorSession } from "../teaching-errors/session";
import type { TeachingErrorResult } from "../../lib/contracts/teaching-error";
import { isTeachingResultCurrent } from "../../lib/teaching-errors/explain";
import { TeachingErrorPanel } from "../teaching-errors/teaching-error-panel";
import { errorDecoration } from "../teaching-errors/error-decoration";
import { RawErrorReport } from "../teaching-errors/raw-error-report";
import { firstReplayLine, runtimeView, showRunAssessment } from "../../lib/presentation/runtime-view";
import type { LearnerEvidenceSnapshot } from "../../lib/contracts/learner-inspection";
import type { WorkspaceFindingsReader } from "../../lib/contracts/workspace-findings";
import { bridgeWorkspaceFindings } from "../../lib/evidence/workspace-findings";
import { cloudRunStarted, cloudRuntimeFindings } from "../../lib/persistence/cloud/browser-session";
import { PanelSplitter } from "../problem/panel-splitter";
import { CollapseButton, NextProblem } from "../problem/workspace-parts";
import { recordRunOutcome } from "../practice/review-log";
import { runOutcome } from "../../lib/report/run-outcome";
import { capturedStdout } from "../../lib/debugger/stdout-progress";

export function CodeWorkspace({ helpOpen = false, onHelpOpen, hintControl, sessionContinue, nextProblem, initialSource, plan, help, problem, attemptId, hintEvidence, restoredSteps, localSaveStatus, continuity, lifecycleNotice, onLifecycleNotice, onRestoreAttempt, onSourceChange, onStepEvidence, onHint, onStep, onFindingsReader, zones }: { zones?: EditorZones | null; helpOpen?: boolean; onHelpOpen?: (open: boolean) => void; hintControl?: ReactNode; sessionContinue?: SessionContinue | null; nextProblem?: { href: string; title: string } | null; initialSource: string; plan?: ReactNode; help?: ReactNode; problem?: ProblemDefinition; attemptId?: () => string; hintEvidence?: HintReveal[]; restoredSteps?: readonly NextStepEvent[]; localSaveStatus?: LocalSaveStatus; continuity?: LocalAttemptSession; lifecycleNotice?: string; onLifecycleNotice?: (message: string) => void; onRestoreAttempt?: (record: LocalAttemptRecord) => void; onSourceChange?: (source: string) => void; onStepEvidence?: (events: readonly NextStepEvent[]) => void; onHint?: (id: string | null) => void; onStep?: (id: string | null) => void; onFindingsReader?:(reader:WorkspaceFindingsReader|null)=>void }) {
  const [source, setSource] = useState(initialSource);
  const [runtime, setRuntime] = useState(initialRuntimeState);
  const [requestedMode, setRequestedMode] = useState<ExecutionMode | null>(null);
  const runControl = useRef<HTMLButtonElement>(null);
  const inspectionHost = useRef<HTMLDivElement>(null);
  const inspectedSteps = useRef<readonly NextStepEvent[]>(restoredSteps ?? []);
  const inspectedHints = useRef(hintEvidence ?? []);
  useEffect(() => { inspectedHints.current = hintEvidence ?? []; }, [hintEvidence]);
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
  const runDuration=useRef<{id:string|null;started:number;duration:number|null}>({id:null,started:0,duration:null});
  useEffect(()=>{
    if(!problem||!onFindingsReader)return;
    const read:WorkspaceFindingsReader=async()=>{
      const captured=structuredClone(currentFindings.current),result=liveRuntime.current.state.result;
      let recognition:SemanticRecognition|null=null;
      if(problem.id==="collection_boundary_repair"&&captured.assessment)try{recognition=recogniseProblem(await parsePythonStructure(captured.assessment.functional.snapshot.source),problem);}catch{/* No diagnosis without actual parse evidence. */}
      if(captured.assessment&&(!currentFindings.current.assessment||!sameAssessmentSnapshot(captured.assessment.functional.snapshot,currentFindings.current.assessment.functional.snapshot)||captured.assessment.functional.runId!==currentFindings.current.assessment.functional.runId))return null;
      if(JSON.stringify(captured.classification)!==JSON.stringify(currentFindings.current.classification))return null;
      return bridgeWorkspaceFindings(captured,problem,recognition,result);
    };
    onFindingsReader(read);return()=>onFindingsReader(null);
  },[problem,onFindingsReader]);
  const [handle, setHandle] = useState<PythonEditorHandle | null>(null), [highlight, setHighlight] = useState<StepHighlight | null>(null), [nextBusy, setNextBusy] = useState(false);
  const [stepContext, setStepContext] = useState<HTMLDivElement | null>(null);
  const restoredEvidence = useRef({ hints: hintEvidence ?? [], steps: restoredSteps ?? [] });
  const replayController = useRef<TraceReplayController | null>(null);
  const [replay, setReplay] = useState<ReplayState>(initialReplayState);
  const [pane, setPane] = useState<"output" | "trace">("output");
  const [paneOpen, setPaneOpen] = useState(false);
  // Decision 0010: once the results area has appeared, collapsing it keeps its bar, so it can be expanded again.
  const [paneShown, setPaneShown] = useState(false);
  if ((paneOpen || helpOpen) && !paneShown) setPaneShown(true);
  const [statusHost, setStatusHost] = useState<HTMLDivElement | null>(null);
  const hoverState = useRef<TraceHoverState | null>(null);
  const [traceRecognition, setTraceRecognition] = useState<{ runId: string; revision: number; result: SemanticRecognition } | null>(null);
  const teachingSession = useRef<TeachingErrorSession | null>(null);
  const teachingDecoration = useRef<ReturnType<typeof errorDecoration> | null>(null);
  const [teachingError, setTeachingError] = useState<TeachingErrorResult | null>(null);
  useEffect(() => {
    const host = inspectionHost.current;
    if (!host || !problem) return;
    Object.defineProperty(host, "readLearningEvidence", { configurable: true, value: (): LearnerEvidenceSnapshot => structuredClone({ ...currentFindings.current, hints: inspectedHints.current, nextSteps: inspectedSteps.current, teachingError: teachingSession.current?.current() ?? null }) });
    return () => { Reflect.deleteProperty(host, "readLearningEvidence"); };
  }, [problem]);
  const replayAction = useCallback((action: "previous" | "next" | "play" | "pause" | "tick", runId?: string) => {
    const controller = replayController.current;
    if (action === "previous" || action === "next") controller?.navigate(action === "previous" ? -1 : 1);
    else if (action === "tick") controller?.tick(runId ?? "");
    else controller?.[action]();
  }, []);
  const nextContext = useCallback(() => {
    if (!problem) throw new Error("Problem context unavailable");
    const { state, epoch } = liveRuntime.current;
    const f=assessmentSession.current?.current().functional;
    const currentBoundaryRuntime=problem.id!=="collection_boundary_repair" || !!(f?.evidenceSnapshot && sameAssessmentSnapshot(f.snapshot,f.evidenceSnapshot));
    return { problem, runtimeEpoch: epoch, latestRuntime: state.result && currentBoundaryRuntime ? { problemId: problem.id, contentVersion: problem.version, result: state.result } : undefined };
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
    const session: AssessmentSession | null = problem ? new AssessmentSession(problem, assessmentFor(problem), initialSource, crypto.randomUUID(), (value) => {
      setAssessment(value);
      currentFindings.current.assessment = value;
      if (session) attempt?.assessmentChanged(value, session.sourceSnapshot(), session.latestRunId());
    }) : null;
    assessmentSession.current = session;
    session?.start();
    let openedTrace: string | null = null;
    client.current = new PythonWorkerClient((next) => {
      const previous = liveRuntime.current.state;
      if(next.status==="running")runDuration.current={id:next.runId,started:performance.now(),duration:null};
      else if(next.result&&runDuration.current.id===next.runId&&runDuration.current.duration===null)runDuration.current.duration=performance.now()-runDuration.current.started;
      if (previous.runId !== next.runId || previous.result !== next.result) liveRuntime.current.epoch++;
      liveRuntime.current.state = next; setRuntime(next);
      replaySession?.runtimeChanged(next);
      const captured = replaySession?.current();
      if (captured?.status === "ready" && captured.trace && captured.trace.runId !== openedTrace) {
        openedTrace = captured.trace.runId;
        // Start on an actual pre-line event, retaining every earlier captured event.
        for (let index = 0; index < firstReplayLine(captured.trace); index++) replaySession?.navigate(1);
      }
      teaching?.runtimeChanged(next, liveRuntime.current.epoch);
      session?.runtimeChanged(next);
    });
    return () => { client.current?.dispose(); client.current = null; session?.dispose(); assessmentSession.current = null; attempt?.dispose(); attemptSession.current = null; replayController.current = null; teaching?.dispose(); teachingSession.current = null; teachingDecoration.current?.show(null); };
  }, [problem, initialSource, attemptId, onStep]);
  useEffect(() => { if (hintEvidence) attemptSession.current?.hintsReceived(hintEvidence); }, [hintEvidence]);
  const stepEvidence = useCallback((events: NextStepEvent[]) => { inspectedSteps.current = events; attemptSession.current?.nextStepsReceived(events); onStepEvidence?.(events); }, [onStepEvidence]);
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
    decoration.show(event?.event === "line" && replay.trace && replayController.current && isTraceCurrent(replay.trace, replayController.current.sourceContext()) ? traceLine(replay.trace.context.source, event) : null);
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
  // Decision 0006 D2: hover values follow the current replay step for the exact current source only.
  useEffect(() => {
    const trace = replay.trace, event = replay.status === "ready" ? trace?.events[replay.index] : undefined;
    hoverState.current = trace && event && replayController.current && isTraceCurrent(trace, replayController.current.sourceContext()) ? { trace, event } : null;
  }, [replay]);
  useEffect(() => {
    if (!handle || !problem) return;
    const hover = traceHover(handle, () => hoverState.current);
    return () => hover.dispose();
  }, [handle, problem]);
  const seek = useCallback((index: number) => {
    const controller = replayController.current, state = controller?.current();
    if (!controller || !state || state.status !== "ready") return;
    const steps = index - state.index, direction = steps < 0 ? -1 : 1;
    for (let moved = 0; moved < Math.abs(steps); moved++) controller.navigate(direction);
  }, []);
  const active = runtime.status === "loading" || runtime.status === "running";
  useEffect(()=>{
    if(!continuity||!problem||!runtime.result||!assessment)return;
    if(assessment.functional.runId!==runtime.result.runId||assessment.functional.status==="stale"||assessment.functional.status==="not-run")return;
    cloudRuntimeFindings(continuity.snapshot(),problem,runtime.result,assessment,classification,runDuration.current.id===runtime.result.runId?runDuration.current.duration:null);
  },[runtime.result,assessment,classification,continuity,problem]);
  // The learning report's review record (decision 0009): once per Run, after both checks have settled.
  // It is not evidence and never changes the assessment, classification or completion.
  const reviewed = useRef<string | null>(null);
  useEffect(()=>{
    const result=runtime.result;
    if(!problem||!result||!assessment||result.mode!=="run"||assessment.functional.runId!==result.runId||reviewed.current===result.runId)return;
    const functional=assessment.functional.status, concept=assessment.concept.status;
    if(!result.error&&(functional==="stale"||functional==="not-run"||(functional==="pass"&&concept==="unavailable")))return;
    reviewed.current=result.runId;
    recordRunOutcome({problemId:problem.id,version:problem.version,tier:"combined"},runOutcome({
      files:[{name:"main.py",source:result.source}],untouched:result.source===problem.execution.starterSource,
      error:result.error,expected:problem.functionalTests[0].expectedStdout,printed:result.stdout,
      functional:functional==="pass"||functional==="fail"?functional:"other",
      concept:concept==="pass"||concept==="fail"?concept:"other",conceptReason:assessment.concept.reason,
    }));
  },[runtime.result,assessment,problem]);
  const run = (mode: ExecutionMode) => {
    if (!client.current || ["loading", "running"].includes(liveRuntime.current.state.status)) return;
    const captured = handle?.editor.getModel()?.getValue() ?? source;
    if (assessmentSession.current && !assessmentSession.current.captureRun(captured)) return;
    if(continuity&&problem)cloudRunStarted(continuity.snapshot(),problem,captured,mode);
    setRequestedMode(mode);
    // Spec 8.9: the context pane follows the learner's action.
    setPane(mode === "trace" ? "trace" : "output"); setPaneOpen(true); if (helpOpen) onHelpOpen?.(false);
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
  const view = runtimeView(requestedMode, assessment);
  const currentRun = view === "run" && showRunAssessment(assessment, runtime);
  const output = <>
    <h3>Standard output</h3><pre data-testid="stdout">{runtime.result?.stdout || "No output yet."}</pre>
    {(!problem || runtime.result?.stderr) && <><h3>Standard error</h3><pre data-testid="stderr">{runtime.result?.stderr || "No standard-error output."}</pre></>}
    <RawErrorReport error={runtime.result?.error} learner={!!problem} stale={teachingError?.status === "stale"} />
  </>;
  const explanation = problem && <TeachingErrorPanel value={teachingError} disabled={active || nextBusy} onDebug={(value) => {
    if (currentTeaching(value)?.actions.debugAvailable && !nextBusy) run("trace");
  }} onHint={(value) => {
    const fresh = currentTeaching(value);
    if (fresh?.actions.hint && !active && !nextBusy) onHint?.(fresh.actions.hint.id);
  }} />;
  const executionControls = <div className="controls">
    <button ref={runControl} title={problem ? "Run Python (Shift+Enter in the editor)" : undefined} className="primary" disabled={active || nextBusy} onClick={() => run("run")} data-focus-to="results">Run{problem && <kbd aria-hidden="true">Shift + Enter</kbd>}</button>
    <button className={problem ? "stop" : undefined} disabled={!active} onClick={() => { client.current?.stop(); if (problem) requestAnimationFrame(() => runControl.current?.focus()); }}>Stop</button>
    <button disabled={active || nextBusy} onClick={() => run("trace")}>{problem ? "Step Through" : "Capture trace"}</button>
  </div>;
  if (problem) {
    const tab = helpOpen ? "help" : pane;
    const choose = (next: "output" | "trace" | "help") => { if (next === "help") onHelpOpen?.(true); else { setPaneOpen(true); onHelpOpen?.(false); setPane(next); } };
    const tabs: Array<["output" | "trace" | "help", string]> = [["output", "Output"], ["trace", "Step Through"], ["help", "Hints"]];
    const bothPass = currentRun && assessment?.functional.status === "pass" && assessment.concept.status === "pass";
    // Refinement R2: the results area appears with the learner's first Run, Step Through or Hint.
    // Decision 0010: it then stays, expanded or collapsed to its bar.
    const paneVisible = paneOpen || helpOpen;
    // Real stdout captured up to this replay step (absent rather than guessed when not captured).
    const printedSoFar = replay.status === "ready" && replay.trace && runtime.result?.runId === replay.trace.runId ? capturedStdout(runtime.result, replay.index) : null;
    const togglePane = () => { if (paneVisible) { setPaneOpen(false); onHelpOpen?.(false); } else setPaneOpen(true); };
    return <div className="workspace workspace-main" ref={inspectionHost} data-testid="learner-inspection" data-tab={tab}>
      {plan}
      <PanelSplitter kind="plan" label="Resize the plan" />
      <section className="panel code-column focus-region" aria-label="Code" data-focus-region="code" data-focus-cue="Click to start writing code">
        <div className="editor-card" onKeyDownCapture={(event) => {
          if (event.key !== "Enter" || !event.shiftKey || event.ctrlKey || event.metaKey || event.altKey ||
              event.nativeEvent.isComposing || !(event.target instanceof Element) ||
              !event.target.closest(".monaco-editor")) return;
          event.preventDefault();
          event.stopPropagation();
          if (!event.repeat) runControl.current?.click();
        }}>
          <div className="region-bar"><h2 id="source-heading" className="region-label">Code <span className="region-sub">main.py</span></h2><span className="spacer" />
            {continuity && localSaveStatus && onLifecycleNotice && onRestoreAttempt && <LocalDataControls statusHost={statusHost} session={continuity} problem={problem} handle={handle} readFindings={readFindings} status={localSaveStatus} disabled={active || nextBusy} notice={lifecycleNotice ?? ""} onNotice={onLifecycleNotice} onRestore={onRestoreAttempt} />}
          </div>
          <PythonEditor initialSource={initialSource} onChange={sourceChanged} onReady={setHandle} highlight={highlight} zones={zones} learner />
          <div className="editor-toolbar">
            {executionControls}
            <span className="spacer" />
            {hintControl}
            {attemptId && onHint && <NextStepPanel handle={handle} contextHost={stepContext} context={nextContext} attemptId={attemptId} onHint={onHint} onHighlight={showHighlight} onBusy={setNextBusy} onMapping={(id) => onStep?.(id)} onEvidence={stepEvidence} restoredHistory={restoredSteps} />}
          </div>
          <div ref={setStepContext} data-testid="next-step-context" />
          <div className="lifecycle-row" ref={setStatusHost} />
        </div>
      </section>
      <PanelSplitter kind="panel" label="Resize the results panel" />
      <section className="panel context-pane focus-region" aria-label="Results and help" hidden={!paneShown} data-open={paneVisible} data-testid="context-pane" data-focus-region="results">
        <div className="region-bar pane-tabs" role="tablist" aria-label="Results and help">
          {tabs.map(([id, label]) => <button key={id} role="tab" id={`pane-tab-${id}`} aria-selected={tab === id} aria-controls={`pane-${id}`} tabIndex={tab === id ? 0 : -1} onClick={() => choose(id)} onKeyDown={(event) => {
            if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
            const at = tabs.findIndex(([value]) => value === id), next = tabs[(at + (event.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length][0];
            choose(next); requestAnimationFrame(() => document.getElementById(`pane-tab-${next}`)?.focus());
          }}>{label}</button>)}
          <span className="spacer" />
          <span className="runtime-state" data-testid="runtime-state">{runtime.status}</span>
          {bothPass && nextProblem && <NextProblem title={nextProblem.title} href={nextProblem.href} />}
          <CollapseButton open={paneVisible} onToggle={togglePane} controls="pane-body" />
        </div>
        <div className="pane-body" id="pane-body" hidden={!paneVisible}>
          <div role="tabpanel" id="pane-help" aria-labelledby="pane-tab-help" hidden={tab !== "help"}>{help}</div>
          <div role="tabpanel" id="pane-trace" aria-labelledby="pane-tab-trace" hidden={tab !== "trace"}>
            {replay.status === "idle" && <div className="pane-empty"><strong>Watch your program run, one line at a time.</strong><p>Press Step Through under the editor. Python runs your code once and records each step. Then you can move through it.</p></div>}
            <TracePanel state={replay} onAction={replayAction} onSeek={seek} problem={problem} onMapping={onStep} printed={printedSoFar} stepIds={replay.status === "ready" && replay.trace && replay.trace.context.source === source ? traceSteps(replay.trace, replay.trace.context, replay.trace.events[replay.index], traceRecognition?.runId === replay.trace.runId && traceRecognition.revision === replay.trace.context.revision ? traceRecognition.result : null, problem) : []} />
          </div>
          <div role="tabpanel" id="pane-output" aria-labelledby="pane-tab-output" hidden={tab !== "output"} data-testid="runtime-view" data-state={view}>
            <h2 id="runtime-heading" className="sr-only">Output and errors</h2>
            {view === "idle" ? <div className="pane-empty"><strong>Nothing run yet.</strong><p role="status">Run your code to see the result. Real Python runs your code and what it prints shows here.</p></div> : view === "changed" ? <>
              <p role="status">Code changed — Run again to check this version.</p>
              {runtime.result && <details><summary>Earlier result</summary>{output}{explanation}</details>}
            </> : <>
              {runtime.result && <div className="output-primary">{output}</div>}
              <p role="status" aria-live="polite">{runtime.message}</p>
              {explanation}
              {teachingError && (teachingError.status === "explained" || teachingError.status === "unsupported") && <p className="error-reassurance">Errors are normal. They tell you what to check next.</p>}
              {currentRun && problem.id==="collection_boundary_repair" && <BoundaryFeedback problem={problem} source={source} result={runtime.result} />}
              {currentRun && <><AssessmentResults value={assessment} />{attemptId && <AttemptResult value={classification} />}</>}
              {bothPass && sessionContinue && <button className="primary continue-action" disabled={sessionContinue.busy} onClick={sessionContinue.run}>{sessionContinue.last ? "Finish the session" : "Continue to the next task"} <Chevron direction="right" /></button>}
            </>}
          </div>
        </div>
      </section>
    </div>;
  }
  // Infrastructure preview (no problem): unchanged inspection layout.
  return <div className="workspace" ref={inspectionHost}>
    <section className="panel" aria-labelledby="source-heading">
      <div className="panel-heading"><h2 id="source-heading">Python source</h2><span>In memory · reload clears edits</span></div>
      <PythonEditor initialSource={initialSource} onChange={sourceChanged} onReady={setHandle} highlight={highlight} learner={false} />
      {localSaveStatus && <LocalSaveFeedback value={localSaveStatus} />}
      {executionControls}
      <p className="note">Run captures the current source. Editing during a run changes only the next run. Trace capture records execution; it does not pause Python.</p>
    </section>
    <section className="panel" aria-labelledby="runtime-heading">
      {help}
      <div className="panel-heading"><h2 id="runtime-heading">Output &amp; errors</h2><span data-testid="runtime-state">{runtime.status}</span></div>
      <>{output}<p role="status" aria-live="polite">{runtime.message}</p>{runtime.result && runtime.result.source !== source && <p className="note">These results belong to an earlier source snapshot.</p>}</>
      {runtime.result?.mode === "trace" && <details open><summary>Execution trace · {runtime.result.trace.length} events{runtime.result.traceTruncated ? " · truncated" : ""}</summary><p className="note">Line events show variables before that line executes. A missing key means the variable does not exist yet; None is a value.</p><pre data-testid="trace">{JSON.stringify(runtime.result.trace.slice(0, 40), null, 2)}</pre><p className="note">Preview shows the first 40 captured events. Replay controls are available in the learning workspace.</p></details>}
    </section>
    <section className="panel parser-panel" aria-label="Parser inspection">
      <h2>Python syntax inspection</h2><p role="status" data-testid="parser-status">{parseStatus}</p>
      {analysis && analysis.source === source && <><p>{analysis.namedNodeCount} named syntax nodes · {analysis.diagnostics.length} diagnostics</p><ul>{analysis.diagnostics.map((item, i) => <li key={i}>Line {item.line}, column {item.column}: {item.message}</li>)}</ul><details><summary>Inspect syntax tree</summary><pre data-testid="syntax-tree">{analysis.rootExpression}</pre></details></>}
      <p className="note">A syntax tree is structural information. It does not prove that a program works or satisfies a learning objective.</p>
    </section>
  </div>;
}
