"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ProblemDefinition } from "../../content/schema/problem";
import { CodeWorkspace } from "../code-editor/code-workspace";
import { HintPanel } from "../hints/hint-panel";
import { recordHintReveal, type HintDefinition, type HintReveal } from "../hints/evidence";
import { promptSegments, reverseMappings } from "./mapping";
import { LocalAttemptSession } from "../persistence/local-attempt-session";
import { LocalSaveFeedback } from "../persistence/local-save-status";
import type { LocalAttemptRecord, LocalSaveStatus } from "../../lib/contracts/local-attempt";
import type { NextStepEvent } from "../../lib/contracts/next-step-flow";
import { presentationFor } from "../../content/variables/workspace-profiles";
import { validateLearnerPresentation } from "../../content/schema/learner-presentation";
import { AverageFlow } from "./average-flow";
import { WorkspaceHandoff, type SessionContinue } from "../session/workspace-handoff";
import { AnatomyAnnotation } from "./anatomy-annotation";
import type { WorkspaceFindingsReader } from "../../lib/contracts/workspace-findings";
import { openLearningEvidenceStore } from "../../lib/persistence/learning-evidence-store";
import { scaffoldForWorkspace } from "../../lib/evidence/learning-state";
import { parsePythonStructure } from "../../lib/parser/python-parser";
import { recogniseProblem } from "../../lib/step-engine/recognise";
import type { SemanticRecognition } from "../../lib/contracts/semantic";
import { planProgress } from "../../lib/presentation/plan-progress";

export function ProblemWorkspace({ problem, topic }: { problem: ProblemDefinition; topic: string }) {
  const findingsReader=useRef<WorkspaceFindingsReader|null>(null);
  const onFindingsReader=useCallback((reader:WorkspaceFindingsReader|null)=>{findingsReader.current=reader;},[]);
  const readFindings=useCallback(()=>findingsReader.current?.()??Promise.resolve(null),[]);
  const [boot, setBoot] = useState<{ record: LocalAttemptRecord; session: LocalAttemptSession; generation: number } | null>(null);
  const [notice, setNotice] = useState("");
  const [status, setStatus] = useState<LocalSaveStatus>({ state: "loading", message: "Opening local progress…" });
  const [sessionContinue, setSessionContinue] = useState<SessionContinue | null>(null);
  useEffect(() => {
    let active = true;
    const session = new LocalAttemptSession(problem, (value) => { if (active) setStatus(value); });
    void (async()=>{
      let evidence:Awaited<ReturnType<typeof openLearningEvidenceStore>>|null=null;
      let level:ReturnType<typeof scaffoldForWorkspace>="guided";
      try{evidence=await openLearningEvidenceStore();level=scaffoldForWorkspace((await evidence.read()).rows,problem.id,problem.patternId);}catch{/* Unavailable or incompatible evidence starts conservatively. */}finally{evidence?.close();}
      if(!active)return;
      const record=await session.start(level);if(active)setBoot({record,session,generation:0});
    })();
    const flush = () => { void session.flush(); };
    const hidden = () => { if (document.visibilityState === "hidden") flush(); };
    window.addEventListener("pagehide", flush); document.addEventListener("visibilitychange", hidden);
    return () => { active = false; window.removeEventListener("pagehide", flush); document.removeEventListener("visibilitychange", hidden); void session.dispose(); };
  }, [problem]);
  const restored = useCallback((record: LocalAttemptRecord) => {
    setBoot((old) => old ? { ...old, record, generation: old.generation + 1 } : old);
    requestAnimationFrame(() => requestAnimationFrame(() => document.querySelector<HTMLButtonElement>('[data-testid="more-options"]')?.focus()));
  }, []);
  const title = <div className="workspace-title"><p className="eyebrow">{topic}</p><h1>{problem.title}</h1></div>;
  return <div className="workspace-shell">
    <header className="workspace-bar">
      {title}
      {boot && <WorkspaceHandoff problemId={problem.id} attemptId={boot.record.attemptId} continuity={boot.session} readFindings={readFindings} onContinue={setSessionContinue} />}
      <LocalSaveFeedback value={status} />
    </header>
    {boot ? <ActiveProblemWorkspace key={boot.generation} problem={problem} record={boot.record} continuity={boot.session} status={status} notice={notice} onNotice={setNotice} onRestore={restored} onFindingsReader={onFindingsReader} sessionContinue={sessionContinue} />
      : <p className="pane-empty">Opening your workspace. The problem and reasoning structure will be available before you start coding.</p>}
  </div>;
}

const showsStructure = (scaffold: string) => scaffold === "guided" || scaffold === "supported";

function ActiveProblemWorkspace({ problem, record, continuity, status, notice, onNotice, onRestore, onFindingsReader, sessionContinue }: { problem: ProblemDefinition; record: LocalAttemptRecord; continuity: LocalAttemptSession; status: LocalSaveStatus; notice: string; onNotice: (message: string) => void; onRestore: (record: LocalAttemptRecord) => void; onFindingsReader:(reader:WorkspaceFindingsReader|null)=>void; sessionContinue: SessionContinue | null }) {
  const presentation = validateLearnerPresentation(presentationFor(problem), problem);
  const [selection, setSelection] = useState<string[]>([]);
  const [advancedStep, setAdvancedStep] = useState<string | null>(null);
  const [hintsOpen, setHintsOpen] = useState(false);
  const [moreStructure,setMoreStructure]=useState(false);
  const [focusMode,setFocusMode]=useState(false);
  const [hint, setHint] = useState<HintDefinition | null>(null);
  const [evidence, setEvidence] = useState<HintReveal[]>(record.hints);
  const currentEvidence = useRef(record.hints);
  const hintEntry = useRef<HTMLButtonElement>(null);
  const scaffold=moreStructure?"guided":record.scaffoldLevelStart??"guided";
  const [planOpen,setPlanOpen]=useState(showsStructure(scaffold));
  // Decision 0006 D4: presentation-only plan progress from high-confidence recognition of the exact current source.
  const [source,setSource]=useState(record.source);
  const [recognition,setRecognition]=useState<SemanticRecognition|null>(null);
  useEffect(()=>{
    let stale=false;
    const timer=setTimeout(()=>{void parsePythonStructure(source).then((syntax)=>{if(!stale)setRecognition(recogniseProblem(syntax,problem));}).catch(()=>{if(!stale)setRecognition(null);});},250);
    return()=>{stale=true;clearTimeout(timer);};
  },[source,problem]);
  const progress=planProgress(problem,recognition,source);
  const goalStepId=advancedStep??progress.suggestedStepId;
  const goalStep=problem.steps.find(s=>s.id===goalStepId)??null;
  const focusStep=focusMode?goalStep??problem.steps[0]:null;
  const related = problem.mappings.filter((mapping) => (advancedStep || focusStep?.id) && mapping.stepIds.includes(advancedStep??focusStep!.id)).map((m) => m.id);
  const selectedIds = [...selection, ...related];
  const selected = problem.mappings.filter((mapping) => selectedIds.includes(mapping.id));
  const ensureAttemptId = useCallback(() => record.attemptId, [record.attemptId]);
  const sourceChanged = useCallback((next: string) => { setSource(next); continuity.sourceChanged(next); }, [continuity]);
  const stepEvidence = useCallback((events: readonly NextStepEvent[]) => continuity.stepsReceived(events), [continuity]);
  const selectReverse = (kind: "logicNodeIds" | "pseudocodeIds", id: string) => setSelection(reverseMappings(problem, kind, id).map((mapping) => mapping.id));
  const reveal = (hint: HintDefinition) => {
    const event = recordHintReveal(problem, hint, ensureAttemptId(), crypto.randomUUID(), new Date().toISOString());
    currentEvidence.current = [...currentEvidence.current, event];
    setEvidence(currentEvidence.current); continuity.hintsReceived(currentEvidence.current); setHint(hint);
  };
  const openHelp=(open:boolean)=>{
    setHintsOpen(open);
    if(open)requestAnimationFrame(() => document.querySelector<HTMLButtonElement>("#workspace-hints button")?.focus());
  };
  const done=(logicId:string)=>progress.completedLogicNodeIds.includes(logicId);
  const node=(item:typeof presentation.flow[number])=><button className={`flow-node flow-${item.role}`} data-testid={item.id} data-recognised={done(item.logicNodeId)} aria-pressed={selected.some((m) => m.logicNodeIds.includes(item.logicNodeId))} onFocus={() => selectReverse("logicNodeIds", item.logicNodeId)} onClick={() => selectReverse("logicNodeIds", item.logicNodeId)}><span className="flow-role">{item.role}</span><span>{item.label}</span>{done(item.logicNodeId)&&<span className="flow-done">✓ in your code</span>}</button>;
  const plan = <section className="plan-card reasoning" aria-labelledby="plan-heading" data-open={planOpen}>
    <div className="plan-head">
      <h2 id="plan-heading">Your plan</h2><p className="note">Problem → logic → steps in words</p>
      <button aria-pressed={focusMode} onClick={()=>setFocusMode(v=>!v)}>{focusMode?"Show full workspace":"Focus on a step"}</button>
      <button aria-expanded={planOpen} aria-controls="plan-body" onClick={()=>setPlanOpen(v=>!v)}>{planOpen?"Hide plan":"Show plan"}</button>
    </div>
    <div className="plan-body" id="plan-body" hidden={!planOpen}>
      {problem.patternId==="builtin_average_store_output" ? <AverageFlow presentation={presentation} node={node} /> : <ol className="logic-flow" aria-label="Programming logic">{presentation.flow.map((item, index) => <li key={item.id}>
        {index > 0 && <span className="flow-arrow" aria-hidden="true">→</span>}{node(item)}
      </li>)}</ol>}
      <details open={scaffold==="guided"}><summary>Pseudocode · a plan in words</summary>
        <ol className="plan-list pseudocode-list">{presentation.pseudocode.map((item) => <li key={item.pseudocodeId}><button data-testid={item.pseudocodeId} aria-pressed={selected.some((m) => m.pseudocodeIds.includes(item.pseudocodeId))} onFocus={() => selectReverse("pseudocodeIds", item.pseudocodeId)} onClick={() => selectReverse("pseudocodeIds", item.pseudocodeId)}>{item.text}</button></li>)}</ol>
      </details>
      <details><summary>Plan for your code</summary><p className="note">These intentions guide your writing. The ✓ marks appear only when a step is clearly recognised in your code; they do not check that your program is correct.</p>
        <ul className="plan-list">{problem.mappings.map((mapping) => <li key={mapping.id}><button data-testid={`intention-${mapping.id}`} aria-pressed={selectedIds.includes(mapping.id)} onFocus={() => setSelection([mapping.id])} onClick={() => setSelection([mapping.id])}>{mapping.codeIntention}</button></li>)}</ul>
      </details>
      {moreStructure&&<p role="status" className="structure-notice">Use the visible logic and pseudocode to plan one action. Your earlier evidence is kept, and help remains available.</p>}
    </div>
  </section>;
  const goalMapping=goalStep?problem.mappings.find(m=>m.stepIds.includes(goalStep.id)):null;
  const empty=!source.trim();
  const goal=focusStep
    ? {kicker:advancedStep?"Current reasoning step":"First reasoning step",text:focusStep.goal,detail:focusStep.why}
    : !showsStructure(scaffold)
      ? {kicker:"Your turn",text:"Write your solution in your own way.",detail:"The plan and Help are one click away whenever you want more structure."}
      : progress.allRecognised
        ? {kicker:"Ready to check",text:"Every step of your plan appears in your code.",detail:"Run it to see what it actually prints."}
        : goalStep
          ? {kicker:empty?"Start here":"Suggested next step",text:goalStep.goal,detail:goalMapping?`From the problem: “${goalMapping.exactPhrase}”`:goalStep.why}
          : {kicker:"Your plan",text:"Use your plan to choose the next step.",detail:"If a line is unfinished, complete it first."};
  return <div className="learning-workspace" data-testid="local-attempt" data-attempt-id={record.attemptId} data-scaffold={scaffold} data-focus={focusMode}>
    <aside className="panel problem-pane" aria-label="Problem and meaning">
      <section aria-labelledby="problem-heading">
        <h2 id="problem-heading" className="sr-only">Your problem</h2>
        <p className="mapped-prompt">{promptSegments(problem).map((segment, index) => segment.mapping ? <button key={segment.mapping.id} data-testid={segment.mapping.id} aria-pressed={selectedIds.includes(segment.mapping.id)} onFocus={() => setSelection([segment.mapping!.id])} onClick={() => setSelection([segment.mapping!.id])}>{segment.text}</button> : <span key={index}>{segment.text}</span>)}</p>
        {selected.length===0&&<p className="note">Select an underlined phrase to see what it means in code.</p>}
        <div className="mapping-meaning" role="status" data-testid="mapping-meaning" hidden={!selected.length}>{selected.map((m) => <div key={m.id}><p><strong>{m.exactPhrase}</strong><br />{m.meaning}</p><details><summary>Code intention</summary><p>{m.codeIntention}</p></details></div>)}</div>
      </section>
      <section className={`goal-card${focusStep?" focus-current":""}`} aria-label={focusStep?"Focused reasoning step":"Current goal"} data-testid="current-goal">
        <p className="goal-kicker">{goal.kicker}</p><p className="goal-text">{goal.text}</p>{goal.detail&&<p className="note">{goal.detail}</p>}
      </section>
      <section aria-labelledby="execution-contract-heading"><h2 id="execution-contract-heading">What your program must do</h2><p>{presentation.executionSummary}</p><details><summary>Full task details</summary><p data-testid="execution-contract">{problem.execution.description}</p></details></section>
      <details><summary>Problem Anatomy · Input, Process, Output</summary><h2>Problem Anatomy</h2><dl className="anatomy">{Object.entries(problem.anatomy).map(([field, entries]) => <div key={field}><dt>{field[0].toUpperCase() + field.slice(1)}</dt><dd>{entries.map((entry) => <p key={entry}>{entry}</p>)}</dd></div>)}</dl></details>
      {problem.id === "shopping_subtotal" && <AnatomyAnnotation problem={problem} onLogic={(id) => selectReverse("logicNodeIds",id)} />}
    </aside>
    <CodeWorkspace initialSource={record.source} plan={plan} localSaveStatus={status} continuity={continuity} lifecycleNotice={notice} onLifecycleNotice={onNotice} onRestoreAttempt={onRestore} onFindingsReader={onFindingsReader} problem={problem} attemptId={ensureAttemptId} hintEvidence={evidence} restoredSteps={record.nextSteps} onSourceChange={sourceChanged} onStepEvidence={stepEvidence} onStep={setAdvancedStep}
      helpOpen={hintsOpen} onHelpOpen={openHelp} sessionContinue={sessionContinue}
      hintControl={<button ref={hintEntry} aria-expanded={hintsOpen} aria-controls="workspace-hints" onClick={() => openHelp(!hintsOpen)}>Hint</button>}
      onHint={(id) => {
        const authored = problem.hints.find((entry) => entry.id === id);
        if (authored) { reveal(authored); setHintsOpen(true); }
      }} help={<div id="workspace-hints" onKeyDown={(event) => {
        if (event.key === "Escape") { setHintsOpen(false); hintEntry.current?.focus(); }
      }}><HintPanel hints={problem.hints} selected={hint} evidence={evidence} onReveal={reveal} />
        <div className="still-stuck"><h3>Still stuck?</h3>
          <button onClick={()=>{setMoreStructure(true);setPlanOpen(true);}}>I need more structure</button>
          <p className="note">Opens your full plan. Or use <strong>Next Step</strong> under the editor to add one action together.</p>
        </div>
      </div>} />
  </div>;
}
