import type { ConceptRequirement, NodeQuery } from "../../content/schema/practice";
import type { SyntaxNode, SyntaxSnapshot } from "../contracts/semantic";

/**
 * Concept check for single-concept practice (decision 0007).
 * It is a pure structural reading of the learner's source: it never runs code, never edits it,
 * and knows nothing about runtime output. Functional and concept results stay separate (Section 12.8).
 */
export interface ConceptCheckResult {
  status: "pass" | "fail" | "unavailable";
  /** Learner-facing reasons for unmet requirements, in authored order. */
  missing: string[];
}

/** Whitespace removed; single quotes read as double quotes, so 'Lions' and "Lions" match alike. */
export function normaliseCode(text: string): string {
  return text.replace(/\s+/g, "").replace(/'/g, "\"");
}

function matches(source: string, node: SyntaxNode, ancestors: readonly string[], query: NodeQuery): boolean {
  if (node.type !== query.type || !node.named) return false;
  const text = normaliseCode(source.slice(node.range.start, node.range.end));
  if (query.text !== undefined && text !== normaliseCode(query.text)) return false;
  if (query.textIncludes !== undefined && !text.includes(normaliseCode(query.textIncludes))) return false;
  if (query.inside !== undefined && !ancestors.includes(query.inside)) return false;
  if (query.notInside !== undefined && ancestors.includes(query.notInside)) return false;
  return true;
}

export function countMatches(snapshot: SyntaxSnapshot, query: NodeQuery): number {
  let count = 0;
  const visit = (node: SyntaxNode, ancestors: string[]) => {
    if (matches(snapshot.source, node, ancestors, query)) count++;
    const next = [...ancestors, node.type];
    for (const child of node.children) visit(child, next);
  };
  visit(snapshot.root, []);
  return count;
}

function satisfied(snapshot: SyntaxSnapshot, query: NodeQuery): boolean {
  const count = countMatches(snapshot, query);
  return count >= query.min && (query.max === undefined || count <= query.max);
}

/** Incomplete syntax gives no concept verdict: the learner sees Python's own error instead. */
export function checkConcept(snapshot: SyntaxSnapshot, requirements: readonly ConceptRequirement[]): ConceptCheckResult {
  if (snapshot.root.hasError) return { status: "unavailable", missing: [] };
  const missing = requirements.filter((r) => !r.anyOf.some((query) => satisfied(snapshot, query))).map((r) => r.missing);
  return { status: missing.length ? "fail" : "pass", missing };
}

/** Several files (decision 0008): unavailable if any file cannot be read, otherwise every reason in order. */
export function combineConcepts(results: readonly ConceptCheckResult[]): ConceptCheckResult {
  if (results.some((r) => r.status === "unavailable")) return { status: "unavailable", missing: [] };
  const missing = results.flatMap((r) => r.missing);
  return { status: missing.length ? "fail" : "pass", missing };
}
