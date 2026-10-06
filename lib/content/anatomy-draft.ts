import type { ProblemDefinition } from "../../content/schema/problem";
export type AnatomyRole = "input" | "process" | "output" | "constraint";
/** Convert only exact authored phrase-role links to authored reasoning, never source code. */
export function anatomyDraft(problem: ProblemDefinition, roles: Record<string,AnatomyRole | "">) {
  if (Object.keys(roles).length !== problem.mappings.length || problem.mappings.some((m) => roles[m.id] !== m.role)) return { ready:false as const, message:"Check which phrases give information, request processing, or ask for output. A calculation and storing its result are both processing actions.", nodes:[] };
  const linked=new Set(problem.mappings.flatMap((m) => m.logicNodeIds));
  const nodes=problem.logicNodes.filter((n) => linked.has(n.id));
  if (nodes.some((n) => n.dependsOn.some((id) => !linked.has(id)))) return {ready:false as const,message:"The authored links do not provide a complete draft plan. Keep your source and use Programming logic help.",nodes:[]};
  return {ready:true as const,message:"Your phrase roles form this draft reasoning plan. They do not generate Python or mark your code complete.",nodes:nodes.map((n) => ({id:n.id,text:n.operation}))};
}
