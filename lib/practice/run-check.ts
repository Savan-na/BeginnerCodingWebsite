import type { SyntaxNode, SyntaxSnapshot } from "../contracts/semantic";
import type { TraceEvent } from "../contracts/runtime";
import { normaliseCode } from "./concept-check";

/**
 * Checks after a Run on an Advanced problem (decision 0008 §3, Sections 12.5 and 12.7). Pure.
 * Test cases replace only the given-data line's value. The per-pass table is grouped from the
 * real bounded trace: nothing in it is invented, and a pass the trace did not finish is not shown.
 */

const lineAt = (source: string, offset: number) => source.slice(0, Math.max(0, offset)).split("\n").length;
const textOf = (source: string, node: SyntaxNode) => source.slice(node.range.start, node.range.end);
const child = (node: SyntaxNode, field: string) => node.children.find((c) => c.field === field) ?? null;

export type GivenDataLocation =
  | { status: "found"; start: number; end: number; line: number }
  | { status: "changed" | "missing" | "repeated"; message: string };

/** Finds the one top-level `name = value` line whose value is still the authored data. */
export function locateGivenData(snapshot: SyntaxSnapshot, given: { name: string; value: string }): GivenDataLocation {
  const line = `${given.name} = ${given.value}`;
  if (snapshot.root.hasError) return { status: "missing", message: "Fix the error Python reports first. Edge cases run after the program runs." };
  const assignments = snapshot.root.children
    .filter((s) => s.type === "expression_statement")
    .map((s) => s.children.find((c) => c.type === "assignment"))
    .filter((a): a is SyntaxNode => !!a && child(a, "left")?.type === "identifier" && textOf(snapshot.source, child(a, "left")!) === given.name);
  if (assignments.length === 0) return { status: "missing", message: `Edge cases need the given-data line ${line} on the main line. Put it back to run them.` };
  if (assignments.length > 1) return { status: "repeated", message: `${given.name} is set more than once on the main line, so an edge case cannot replace it safely. Keep only ${line}.` };
  const right = child(assignments[0], "right");
  if (!right || normaliseCode(textOf(snapshot.source, right)) !== normaliseCode(given.value)) {
    return { status: "changed", message: `The given-data line was changed. Edge cases replace only that line, so put back ${line} to run them.` };
  }
  return { status: "found", start: right.range.start, end: right.range.end, line: assignments[0].range.line };
}

/** The learner's exact source with only the given data's value replaced. */
export function withEdgeValue(source: string, location: { start: number; end: number }, value: string): string {
  return source.slice(0, location.start) + value + source.slice(location.end);
}

export interface IterationRow { pass: number; loopValue: string; branches: ("Yes" | "No" | "—")[]; values: Record<string, string> }
export type IterationTable =
  | { status: "ready"; loopVar: string; conditions: string[]; variables: string[]; rows: IterationRow[]; unfinished: boolean }
  | { status: "no-loop" };

function walk(node: SyntaxNode, visit: (node: SyntaxNode, ancestors: SyntaxNode[]) => void, ancestors: SyntaxNode[] = []) {
  visit(node, ancestors);
  for (const c of node.children) walk(c, visit, [...ancestors, node]);
}

/** One row per finished loop pass: the loop value, which way each if went, and values after the pass. */
export function buildIterationTable(snapshot: SyntaxSnapshot, events: readonly TraceEvent[], truncated = false, maxRows = 50): IterationTable {
  const source = snapshot.source;
  const loop = snapshot.root.children.find((s) => s.type === "for_statement");
  const body = loop ? child(loop, "body") : null;
  if (!loop || !body) return { status: "no-loop" };
  const header = loop.range.line, first = body.range.line, last = lineAt(source, loop.range.end - 1);
  const left = child(loop, "left");
  const loopVar = left?.type === "identifier" ? textOf(source, left) : "";

  const ifs: { line: number; condition: string; yes: [number, number] | null }[] = [];
  const variables: string[] = [];
  walk(body, (node, ancestors) => {
    if (ancestors.some((a) => a.type === "for_statement" && a !== loop) || node.type === "for_statement") return;
    if (node.type === "if_statement" && ifs.length < 3) {
      const condition = child(node, "condition"), consequence = child(node, "consequence");
      const start = consequence ? consequence.range.line : node.range.line;
      // A one-line `if x: y` cannot show which way it went from line events alone.
      ifs.push({ line: node.range.line, condition: condition ? textOf(source, condition) : "if", yes: consequence && start !== node.range.line ? [start, lineAt(source, consequence.range.end - 1)] : null });
    }
    if ((node.type === "assignment" || node.type === "augmented_assignment") && child(node, "left")?.type === "identifier") {
      const name = textOf(source, child(node, "left")!);
      if (name !== loopVar && !variables.includes(name)) variables.push(name);
    }
  });

  const rows: IterationRow[] = [];
  let seen: Set<number> | null = null;
  // Only the main program's own lines count. A function called from the loop runs in a deeper
  // frame; its lines are not loop passes (decision 0008: Advanced programs call functions).
  let depth = 0;
  for (const event of events) {
    if (event.event === "call") { depth++; continue; }
    if (depth > 1) { if (event.event === "return") depth--; continue; }
    if (event.event === "return") depth--;
    const inside = event.line >= first && event.line <= last && event.line !== header;
    if (inside) { (seen ??= new Set()).add(event.line); continue; }
    if (seen && event.line !== 0) {
      if (rows.length < maxRows) rows.push({
        pass: rows.length + 1,
        loopValue: event.locals[loopVar]?.display ?? "—",
        branches: ifs.map((f) => !seen!.has(f.line) || !f.yes ? "—" : [...seen!].some((l) => l >= f.yes![0] && l <= f.yes![1]) ? "Yes" : "No"),
        values: Object.fromEntries(variables.map((name) => [name, event.locals[name]?.display ?? "—"])),
      });
      seen = null;
    }
  }
  return { status: "ready", loopVar, conditions: ifs.map((f) => f.condition), variables, rows, unfinished: seen !== null || truncated || rows.length >= maxRows };
}
