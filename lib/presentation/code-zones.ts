import type { ProblemDefinition } from "../../content/schema/problem";
import type { SemanticRecognition } from "../contracts/semantic";

/**
 * Visual code zones (specification §8.7, AC-10; decision 0012). Presentation only.
 *
 * Each line of the learner's code that carries a high-confidence recognised step gets a small label
 * naming its role in the plan, e.g. "Input · First number". Labels are editor decorations: they never
 * enter the Python source, and any layout the recogniser accepts is labelled where it actually is.
 * Doubt shows nothing: stale, syntax-blocked, unsupported or ambiguous recognition gives no zones.
 * Zones appear at the Guided and Supported scaffold levels and fade at Independent and Transfer.
 */
export interface FlowItem { logicNodeId: string; role: "input" | "process" | "store" | "output"; label: string }
export interface CodeZone { line: number; role: FlowItem["role"]; text: string }

const ROLE_NAME: Record<FlowItem["role"], string> = { input: "Input", process: "Process", store: "Store", output: "Output" };

export function zonesShownAt(scaffold: string): boolean { return scaffold === "guided" || scaffold === "supported"; }

export function codeZones(problem: ProblemDefinition, recognition: SemanticRecognition | null, source: string, flow: readonly FlowItem[], scaffold: string): CodeZone[] {
  if (!zonesShownAt(scaffold) || !recognition || recognition.source !== source || recognition.problemId !== problem.id || recognition.contentVersion !== problem.version) return [];
  if (recognition.syntaxBlocked || recognition.issues.some((issue) => issue.kind === "syntax" || issue.kind === "unsupported" || issue.kind === "ambiguous")) return [];
  const byLine = new Map<number, CodeZone>();
  for (const step of recognition.steps) {
    if (step.status !== "completed" || step.confidence !== "high") continue;
    const logicIds = problem.mappings.filter((m) => m.stepIds.includes(step.stepId)).flatMap((m) => m.logicNodeIds);
    const items = flow.filter((f) => logicIds.includes(f.logicNodeId));
    if (!items.length) continue; // No authored link: omit rather than guess.
    // One plan item names the line exactly. Several (e.g. "Define two numbers" covers both inputs) give only
    // the roles, never a guessed name; a line that does two jobs shows both roles.
    const roles = [...new Set(items.map((f) => f.role))];
    const text = items.length === 1 ? `${ROLE_NAME[items[0].role]} · ${items[0].label}` : roles.map((r) => ROLE_NAME[r]).join(" + ");
    for (const evidence of step.evidence) {
      const start = evidence.range.start;
      if (start < 0 || start > source.length) continue;
      const line = source.slice(0, start).split("\n").length;
      // One label per line: the first recognised step on it.
      if (!byLine.has(line)) byLine.set(line, { line, role: roles[0], text });
    }
  }
  return [...byLine.values()].sort((a, b) => a.line - b.line);
}
