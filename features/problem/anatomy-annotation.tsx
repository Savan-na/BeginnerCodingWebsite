"use client";
import { useState } from "react";
import type { ProblemDefinition } from "../../content/schema/problem";
import { anatomyDraft, type AnatomyRole } from "../../lib/content/anatomy-draft";
export function AnatomyAnnotation({problem,onLogic}: {problem:ProblemDefinition;onLogic:(id:string) => void}) {
  const [roles,setRoles]=useState<Record<string,AnatomyRole | "">>(() => Object.fromEntries(problem.mappings.map((m) => [m.id,""])));
  const [draft,setDraft]=useState<ReturnType<typeof anatomyDraft> | null>(null);
  return <details data-testid="anatomy-annotation"><summary>Mark the problem's roles</summary><p>Mark each phrase, then turn your annotations into a reasoning plan.</p>{problem.mappings.map((m) => <div key={m.id}><label htmlFor={`role-${m.id}`}>{m.exactPhrase}</label><select id={`role-${m.id}`} value={roles[m.id]} onChange={(e) => {setRoles((old) => ({...old,[m.id]:e.target.value as AnatomyRole}));setDraft(null);}}><option value="">Choose a role</option>{["input","process","output","constraint"].map((r) => <option key={r} value={r}>{r[0].toUpperCase()+r.slice(1)}</option>)}</select></div>)}<button onClick={() => setDraft(anatomyDraft(problem,roles))}>Create draft plan</button>{draft && <div role="status" data-testid="anatomy-draft" data-ready={draft.ready}><p>{draft.message}</p>{draft.ready && <ol>{draft.nodes.map((n) => <li key={n.id}><button onClick={() => onLogic(n.id)}>{n.text}</button></li>)}</ol>}</div>}</details>;
}
