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
import { WorkspaceHandoff } from "../session/workspace-handoff";
import { AnatomyAnnotation } from "./anatomy-annotation";
import type { WorkspaceFindingsReader } from "../../lib/contracts/workspace-findings";
import { openLearningEvidenceStore } from "../../lib/persistence/learning-evidence-store";
import { scaffoldForWorkspace } from "../../lib/evidence/learning-state";

export function ProblemWorkspace({ problem }: { problem: ProblemDefinition }) {
  const findingsReader=useRef<WorkspaceFindingsReader|null>(null);
  const onFindingsReader=useCallback((reader:WorkspaceFindingsReader|null)=>{findingsReader.current=reader;},[]);
  const readFindings=useCallback(()=>findingsReader.current?.()??Promise.resolve(null),[]);
  const [boot, setBoot] = useState<{ record: LocalAttemptRecord; session: LocalAttemptSession; generation: number } | null>(null);
  const [notice, setNotice] = useState("");
  const [status, setStatus] = useState<LocalSaveStatus>({ state: "loading", message: "Opening local progress…" });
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
    requestAnimationFrame(() => requestAnimationFrame(() => document.querySelector<HTMLButtonElement>('[data-testid="start-new-attempt"]')?.focus()));
  }, []);
  return boot ? <><WorkspaceHandoff problemId={problem.id} attemptId={boot.record.attemptId} continuity={boot.session} readFindings={readFindings}/><ActiveProblemWorkspace key={boot.generation} problem={problem} record={boot.record} continuity={boot.session} status={status} notice={notice} onNotice={setNotice} onRestore={restored} onFindingsReader={onFindingsReader} /></> : <><LocalSaveFeedback value={status} /><p>Opening your workspace. The problem and reasoning structure will be available before you start coding.</p></>;
}
function ActiveProblemWorkspace({ problem, record, continuity, status, notice, onNotice, onRestore, onFindingsReader }: { problem: ProblemDefinition; record: LocalAttemptRecord; continuity: LocalAttemptSession; status: LocalSaveStatus; notice: string; onNotice: (message: string) => void; onRestore: (record: LocalAttemptRecord) => void; onFindingsReader:(reader:WorkspaceFindingsReader|null)=>void }) {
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
  const focusStep=focusMode?problem.steps.find(s=>s.id===advancedStep)??problem.steps[0]:null;
  const focusMapping=focusStep?problem.mappings.find(m=>m.stepIds.includes(focusStep.id)):null;
  const related = problem.mappings.filter((mapping) => (advancedStep || focusStep?.id) && mapping.stepIds.includes(advancedStep??focusStep!.id)).map((m) => m.id);
  const selectedIds = [...selection, ...related];
  const selected = problem.mappings.filter((mapping) => selectedIds.includes(mapping.id));
  const ensureAttemptId = useCallback(() => record.attemptId, [record.attemptId]);
  const sourceChanged = useCallback((source: string) => continuity.sourceChanged(source), [continuity]);
  const stepEvidence = useCallback((events: readonly NextStepEvent[]) => continuity.stepsReceived(events), [continuity]);
  const selectReverse = (kind: "logicNodeIds" | "pseudocodeIds", id: string) => setSelection(reverseMappings(problem, kind, id).map((mapping) => mapping.id));
  const reveal = (hint: HintDefinition) => {
    const event = recordHintReveal(problem, hint, ensureAttemptId(), crypto.randomUUID(), new Date().toISOString());
    currentEvidence.current = [...currentEvidence.current, event];
    setEvidence(currentEvidence.current); continuity.hintsReceived(currentEvidence.current); setHint(hint);
  };
  const plan = <div className="reasoning">
    <details open={scaffold==="guided"}><summary>Pseudocode · a plan in words</summary>
      <ol className="plan-list pseudocode-list">{presentation.pseudocode.map((item) => <li key={item.pseudocodeId}><button data-testid={item.pseudocodeId} aria-pressed={selected.some((m) => m.pseudocodeIds.includes(item.pseudocodeId))} onFocus={() => selectReverse("pseudocodeIds", item.pseudocodeId)} onClick={() => selectReverse("pseudocodeIds", item.pseudocodeId)}>{item.text}</button></li>)}</ol>
    </details>
    <details><summary>Plan for your code</summary><p className="note">These intentions guide your writing. They do not mark completed actions in your source.</p>
      <ul className="plan-list">{problem.mappings.map((mapping) => <li key={mapping.id}><button data-testid={`intention-${mapping.id}`} aria-pressed={selectedIds.includes(mapping.id)} onFocus={() => setSelection([mapping.id])} onClick={() => setSelection([mapping.id])}>{mapping.codeIntention}</button></li>)}</ul>
    </details>
    <div className="controls"><button ref={hintEntry} aria-expanded={hintsOpen} aria-controls="workspace-hints" onClick={() => {
      setHintsOpen((open) => !open);
      if (!hintsOpen) requestAnimationFrame(() => document.querySelector<HTMLButtonElement>("#workspace-hints button")?.focus());
    }}>Hint</button><button onClick={()=>{setMoreStructure(true);setHintsOpen(true);}}>I need more structure</button><button aria-pressed={focusMode} onClick={()=>setFocusMode(v=>!v)}>{focusMode?"Show full workspace":"Focus on a step"}</button></div>
    {moreStructure&&<p role="status">Use the visible logic and pseudocode to plan one action. Your earlier evidence is kept, and help remains available.</p>}
  </div>;
  return <div className="learning-workspace" data-testid="local-attempt" data-attempt-id={record.attemptId} data-scaffold={scaffold} data-focus={focusMode}>
    <aside className="panel problem-pane" aria-label="Problem and meaning">
      {focusStep&&<section className="focus-current" aria-label="Focused reasoning step"><h2>{advancedStep?"Current reasoning step":"First reasoning step"}</h2><p>{focusStep.goal}</p>{focusMapping&&<p>From the problem: <strong>{focusMapping.exactPhrase}</strong></p>}<p>{focusStep.why}</p></section>}
      <h2>Your problem</h2>
      <p className="mapped-prompt">{promptSegments(problem).map((segment, index) => segment.mapping ? <button key={segment.mapping.id} data-testid={segment.mapping.id} aria-pressed={selectedIds.includes(segment.mapping.id)} onFocus={() => setSelection([segment.mapping!.id])} onClick={() => setSelection([segment.mapping!.id])}>{segment.text}</button> : <span key={index}>{segment.text}</span>)}</p>
      <p className="note">Select a phrase or a step to see the connection.</p>
      <div className="mapping-meaning" role="status" data-testid="mapping-meaning">{selected.map((m) => <div key={m.id}><p><strong>{m.exactPhrase}</strong><br />{m.meaning}</p><details><summary>Code intention</summary><p>{m.codeIntention}</p></details></div>)}</div>
      <h2>Programming logic</h2>
      <details open={scaffold==="guided"||scaffold==="supported"}><summary>Inspect logic steps</summary>
      {problem.patternId==="builtin_average_store_output" ? <AverageFlow presentation={presentation} pressed={(id) => selected.some((m) => m.logicNodeIds.includes(id))} onSelect={(id) => selectReverse("logicNodeIds",id)} /> : <ol className="logic-flow" aria-label="Programming logic">{presentation.flow.map((node, index) => <li key={node.id}>
        {index > 0 && <span className="flow-arrow" aria-hidden="true">↓</span>}
        <button className={`flow-node flow-${node.role}`} data-testid={node.id} aria-pressed={selected.some((m) => m.logicNodeIds.includes(node.logicNodeId))} onFocus={() => selectReverse("logicNodeIds", node.logicNodeId)} onClick={() => selectReverse("logicNodeIds", node.logicNodeId)}><span className="flow-role">{node.role}</span><span>{node.label}</span></button>
      </li>)}</ol>}</details>
      <details><summary>Problem Anatomy</summary><h2>Problem Anatomy</h2><dl className="anatomy">{Object.entries(problem.anatomy).map(([field, entries]) => <div key={field}><dt>{field[0].toUpperCase() + field.slice(1)}</dt><dd>{entries.map((entry) => <p key={entry}>{entry}</p>)}</dd></div>)}</dl></details>
      {problem.id === "shopping_subtotal" && <AnatomyAnnotation problem={problem} onLogic={(id) => selectReverse("logicNodeIds",id)} />}
      <section aria-labelledby="execution-contract-heading"><h2 id="execution-contract-heading">Execution contract</h2><p>{presentation.executionSummary}</p><details><summary>Full execution contract</summary><p data-testid="execution-contract">{problem.execution.description}</p></details></section>
    </aside>
    <CodeWorkspace initialSource={record.source} plan={plan} localSaveStatus={status} continuity={continuity} lifecycleNotice={notice} onLifecycleNotice={onNotice} onRestoreAttempt={onRestore} onFindingsReader={onFindingsReader} problem={problem} attemptId={ensureAttemptId} hintEvidence={evidence} restoredSteps={record.nextSteps} onSourceChange={sourceChanged} onStepEvidence={stepEvidence} onStep={setAdvancedStep} onHint={(id) => {
      const authored = problem.hints.find((entry) => entry.id === id);
      if (authored) { reveal(authored); setHintsOpen(true); }
    }} help={<div id="workspace-hints" hidden={!hintsOpen} onKeyDown={(event) => {
      if (event.key === "Escape") { setHintsOpen(false); hintEntry.current?.focus(); }
    }}><HintPanel hints={problem.hints} selected={hint} evidence={evidence} onReveal={reveal} /></div>} />
  </div>;
}
