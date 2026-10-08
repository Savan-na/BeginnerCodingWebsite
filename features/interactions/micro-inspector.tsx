"use client";
import { useEffect, useRef, useState } from "react";
import type { TaskState } from "../../lib/contracts/session";
import type { MicroDefinition } from "../../content/schema/micro";
import { evaluateMicro, microFixtureSource } from "../../lib/content/evaluate-micro";
import { PythonWorkerClient, initialRuntimeState } from "../runtime/worker-client";
import { TaskGuidance,microGuidance } from "./task-guidance";

/** Minimal content inspection harness. No Session UI, eligibility override, scores or mastery writes. */
export function MicroInspector({ items }: { items: MicroDefinition[] }) {
  const [id,setId] = useState(items[0].id);
  const item = items.find((m) => m.id === id)!;
  return <><label htmlFor="micro-item">Authored item</label><select id="micro-item" value={id} onChange={(e) => setId(e.target.value)}>{items.map((m) => <option key={m.id} value={m.id}>{m.id}</option>)}</select><MicroInteraction key={id} item={item} /></>;
}
export function MicroInteraction({ item, sessionState, onDraft, onSubmit }: { item: MicroDefinition; sessionState?:TaskState; onDraft?:(draft:Pick<TaskState,"fields"|"order">)=>void; onSubmit?:(data:Pick<TaskState,"response"|"correct">)=>void }) {
  const [fields,setFields] = useState<Record<string,string>>(() => sessionState?.fields ?? Object.fromEntries(item.fields.map((f) => [f.id,f.choices[0] ?? ""])));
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
  const active = runtime.status === "loading" || runtime.status === "running";
  const currentExecution = !!runtime.result && runtime.result.source === fixtureSource && (runtime.result.status === "finished" || runtime.result.status === "failed");
  const updateField = (id: string,value: string) => { const next={...fields,[id]:value};setFields(next);onDraft?.({fields:next});setFeedback(null); };
  const move = (index: number,delta: number) => { const next=[...order];[next[index],next[index+delta]]=[next[index+delta],next[index]];setOrder(next);onDraft?.({order:next});setFeedback(null); };
  return <section className="panel micro-task" aria-labelledby="micro-heading" data-testid="micro-interaction" data-content-id={item.id}>
    {!sessionState&&<TaskGuidance guidance={microGuidance(item)}/>}
    <h2 id="micro-heading" className={sessionState?"sr-only":undefined}>{item.form}</h2><p className="micro-prompt">{item.prompt}</p><p className="note">{item.expectedAction}</p>
    {item.answer.kind === "order" ? <ol aria-label="Reasoning order">{order.map((id,index) => <li key={id}>{item.fields.find((f) => f.id === id)!.label} <button aria-label={`Move ${id} up`} disabled={index===0||sessionState?.status==="finished"} onClick={() => move(index,-1)}>Up</button><button aria-label={`Move ${id} down`} disabled={index===order.length-1||sessionState?.status==="finished"} onClick={() => move(index,1)}>Down</button></li>)}</ol> : item.fields.map((field) => <div key={field.id}><label htmlFor={`response-${field.id}`}>{field.label}</label>{field.choices.length ? <select disabled={sessionState?.status==="finished"} id={`response-${field.id}`} value={fields[field.id]} onChange={(e) => updateField(field.id,e.target.value)}>{field.choices.map((c) => <option key={c}>{c}</option>)}</select> : <input maxLength={300} disabled={sessionState?.status==="finished"} id={`response-${field.id}`} value={fields[field.id]} onChange={(e) => updateField(field.id,e.target.value)} />}</div>)}
    {item.fixture && <><pre data-testid="micro-source">{fixtureSource ?? "Choose a bounded value to inspect."}</pre><button disabled={!fixtureSource || active} onClick={() => client.current?.run(fixtureSource!,"trace")}>Inspect execution</button>{active && <button onClick={() => client.current?.stop()}>Stop</button>}<p role="status" data-testid="micro-runtime">{runtime.status}: {runtime.message}</p>{runtime.result && <div data-testid="micro-execution" data-current={currentExecution}><pre>{runtime.result.stdout}</pre>{runtime.result.error && <pre>{runtime.result.error.type}: {runtime.result.error.message}</pre>}{item.topicId==="loops" && currentExecution && <details><summary>Recorded execution events</summary><table data-testid="micro-trace"><caption>Actual line events show state before execution</caption><thead><tr><th>Event / line</th><th>Captured variables</th></tr></thead><tbody>{runtime.result.trace.slice(0,40).map((event,i) => <tr key={i}><td>{event.event} / {event.line}</td><td>{Object.entries(event.locals).map(([name,value]) => `${name}: ${value.display}`).join(", ")}</td></tr>)}</tbody></table><p>{runtime.result.traceTruncated ? "Capture capped. " : ""}Showing at most 40 recorded events.</p></details>}<pre hidden={!!sessionState} data-testid="micro-locals">{JSON.stringify(runtime.result.trace.at(-1)?.locals ?? {},null,2)}</pre>{!currentExecution && <p>These results belong to an earlier fixture. Inspect this version again.</p>}</div>}</>}
    <button className="primary" disabled={sessionState?.status==="finished" || active || (!!item.fixture?.requiredForCheck && !currentExecution)} onClick={() => {const response=item.answer.kind === "order" ? order : fields;const result=evaluateMicro(item,response);setFeedback(result);onSubmit?.({response,correct:result.correct});}}>Check reasoning</button>
    {feedback && <p role="status" data-testid="micro-feedback" data-correct={feedback.correct}>{feedback.message}</p>}
    <details hidden={!!sessionState}><summary>Authored evidence metadata</summary><p>{item.primarySkillId} · {item.dimension} · {item.patternId} · {item.contextId}</p><p>Prerequisites: {item.prerequisiteIds.join(", ") || "None"}. This inspector does not establish session or transfer eligibility.</p></details>
  </section>;
}
