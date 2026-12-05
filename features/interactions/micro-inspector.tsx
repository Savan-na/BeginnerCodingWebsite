"use client";
import { useEffect, useRef, useState } from "react";
import type { TaskState } from "../../lib/contracts/session";
import type { MicroDefinition } from "../../content/schema/micro";
import { evaluateMicro, microFixtureSource } from "../../lib/content/evaluate-micro";
import { PythonWorkerClient, initialRuntimeState } from "../runtime/worker-client";
import { TaskGuidance,microGuidance } from "./task-guidance";
import { microCopy, microAnswer } from "../../lib/presentation/micro-copy";
import { ExecutionStory } from "./execution-story";

/** Minimal content inspection harness. No Session UI, eligibility override, scores or mastery writes. */
export function MicroInspector({ items }: { items: MicroDefinition[] }) {
  const [id,setId] = useState(items[0].id);
  const item = items.find((m) => m.id === id)!;
  return <><label htmlFor="micro-item">Authored item</label><select id="micro-item" value={id} onChange={(e) => setId(e.target.value)}>{items.map((m) => <option key={m.id} value={m.id}>{m.id}</option>)}</select><MicroInteraction key={id} item={item} /></>;
}
export function MicroInteraction({ item, sessionState, onDraft, onSubmit }: { item: MicroDefinition; sessionState?:TaskState; onDraft?:(draft:Pick<TaskState,"fields"|"order">)=>void; onSubmit?:(data:Pick<TaskState,"response"|"correct">)=>void }) {
  const [fields,setFields] = useState<Record<string,string>>(() => sessionState?.fields ?? Object.fromEntries(item.fields.map((f) => [f.id,""])));
  const [order,setOrder] = useState(() => sessionState?.order ?? item.fields.map((f) => f.id).reverse());
  const [feedback,setFeedback] = useState<ReturnType<typeof evaluateMicro> | null>(()=>sessionState?.response?evaluateMicro(item,sessionState.response):null);
  const [runtime,setRuntime] = useState(initialRuntimeState);
  const client = useRef<PythonWorkerClient | null>(null);
  useEffect(() => {
    if (!item.fixture) return;
    const worker = new PythonWorkerClient(setRuntime); client.current = worker;
    return () => { worker.dispose(); client.current = null; };
  },[item]);
  const fixtureSource = microFixtureSource(item,fields);
  const copy = microCopy(item);
  const active = runtime.status === "loading" || runtime.status === "running";
  const currentExecution = !!runtime.result && runtime.result.source === fixtureSource && (runtime.result.status === "finished" || runtime.result.status === "failed");
  const updateField = (id: string,value: string) => { const next={...fields,[id]:value};setFields(next);onDraft?.({fields:next});setFeedback(null); };
  const move = (index: number,delta: number) => { const next=[...order];[next[index],next[index+delta]]=[next[index+delta],next[index]];setOrder(next);onDraft?.({order:next});setFeedback(null); };
  return <section className="panel micro-task" aria-labelledby="micro-heading" data-testid="micro-interaction" data-content-id={item.id}>
    {!sessionState&&<TaskGuidance guidance={microGuidance(item)}/>}
    <h2 id="micro-heading" className="sr-only">{item.form}</h2>{copy && <p className="knowledge-point" data-testid="knowledge-point">Knowledge point: <strong>{copy.knowledge}</strong></p>}<p className="micro-prompt">{copy?.scenario ?? item.prompt}</p>
    {item.fixture && <pre data-testid="micro-source">{fixtureSource ?? "Choose a bounded value to inspect."}</pre>}
    {item.answer.kind === "order" ? <ol aria-label="Reasoning order">{order.map((id,index) => <li key={id}>{item.fields.find((f) => f.id === id)!.label} <button aria-label={`Move ${id} up`} disabled={index===0||sessionState?.status==="finished"} onClick={() => move(index,-1)}>Up</button><button aria-label={`Move ${id} down`} disabled={index===order.length-1||sessionState?.status==="finished"} onClick={() => move(index,1)}>Down</button></li>)}</ol> : item.fields.map((field) => <div key={field.id} className="micro-field">{field.choices.length ? <p className="micro-field-label" aria-hidden="true">{field.label}</p> : <label htmlFor={`response-${field.id}`}>{field.label}</label>}{field.choices.length ? <fieldset className="choice-buttons" id={`response-${field.id}`} aria-label={field.label} disabled={sessionState?.status==="finished"}>{field.choices.map((c) => <label key={c} className="choice-button" data-code={/[()=[\]:]/.test(c) || undefined}><input type="radio" name={`${item.id}-${field.id}`} value={c} checked={fields[field.id]===c} onChange={() => updateField(field.id,c)} /><span>{c}</span></label>)}</fieldset> : <input maxLength={300} disabled={sessionState?.status==="finished"} id={`response-${field.id}`} value={fields[field.id]} onChange={(e) => updateField(field.id,e.target.value)} />}</div>)}
    {item.fixture && <><button disabled={!fixtureSource || active} onClick={() => client.current?.run(fixtureSource!,"trace")}>Inspect execution</button>{active && <button onClick={() => client.current?.stop()}>Stop</button>}{runtime.status !== "idle" && <p role="status" data-testid="micro-runtime">{runtime.status === "finished" ? "Execution complete" : runtime.status === "loading" ? "Loading Python..." : runtime.status === "running" ? "Running the code..." : runtime.message}</p>}{runtime.result && <div data-testid="micro-execution" data-current={currentExecution}><h3>Output</h3><pre>{runtime.result.stdout || "No output was printed."}</pre>{runtime.result.error && <pre>{runtime.result.error.type}: {runtime.result.error.message}</pre>}{currentExecution && <ExecutionStory result={runtime.result}/>} {item.topicId==="loops" && currentExecution && <details><summary>Recorded execution events</summary><table data-testid="micro-trace"><caption>Actual line events show state before execution</caption><thead><tr><th>Event / line</th><th>Captured variables</th></tr></thead><tbody>{runtime.result.trace.slice(0,40).map((event,i) => <tr key={i}><td>{event.event} / {event.line}</td><td>{Object.entries(event.locals).map(([name,value]) => `${name}: ${value.display}`).join(", ")}</td></tr>)}</tbody></table><p>{runtime.result.traceTruncated ? "Capture capped. " : ""}Showing at most 40 recorded events.</p></details>}<pre hidden={!!sessionState} data-testid="micro-locals">{JSON.stringify(runtime.result.trace.at(-1)?.locals ?? {},null,2)}</pre>{!currentExecution && <p>These results belong to an earlier fixture. Inspect this version again.</p>}</div>}</>}
    <button className="primary micro-check" disabled={sessionState?.status==="finished" || active || (!!item.fixture?.requiredForCheck && !currentExecution) || (item.answer.kind !== "order" && item.fields.some((f) => f.choices.length && !fields[f.id]))} onClick={() => {const response=item.answer.kind === "order" ? order : fields;const result=evaluateMicro(item,response);setFeedback(result);onSubmit?.({response,correct:result.correct});}}>Check answer</button>
    {feedback && <div role="status" className="answer-feedback" data-testid="micro-feedback" data-correct={feedback.correct}><strong data-testid="feedback-verdict">{feedback.correct ? "Correct" : "Not quite"}</strong>{!feedback.correct && <p data-testid="feedback-answer"><strong>{item.answer.kind === "order" ? "One valid order" : "Correct answer"}: </strong>{microAnswer(item)}</p>}<p data-testid="feedback-explanation">{copy?.why ?? feedback.message}</p>{!feedback.correct && copy && <p><strong>Key rule: </strong>{copy.rule}</p>}{!feedback.correct && sessionState?.status !== "finished" && <p className="retry-note" data-testid="retry-note">Change your answer and check again whenever you like. Trying again is never a penalty.</p>}</div>}
    <details hidden={!!sessionState}><summary>Authored evidence metadata</summary><p>{item.primarySkillId} · {item.dimension} · {item.patternId} · {item.contextId}</p><p>Prerequisites: {item.prerequisiteIds.join(", ") || "None"}. This inspector does not establish session or transfer eligibility.</p></details>
  </section>;
}
