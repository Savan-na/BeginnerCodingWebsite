import type { ProblemDefinition } from "../../content/schema/problem";
import type { TemplateWorkspace } from "../../content/families/template-workspaces";
import type { ActionRecognition, SemanticEvidence, SemanticRecognition, SyntaxNode, SyntaxSnapshot } from "../contracts/semantic";

/**
 * Template recogniser (content/families/template-workspaces.ts).
 *
 * Every statement of the learner's program is cut down to its own text (nested blocks removed) and
 * tokenised; spacing, quote style and comments do not matter. A statement completes a step when its
 * tokens equal one of the step's authored forms, with every nameable name replaced consistently by
 * the learner's own, and when it sits where the step belongs: at the top level, or in the right
 * block of the statement that completed the parent step. Prerequisites must come first (or enclose
 * the step). A bounded search chooses the placement that explains the most statements.
 *
 * `pass` and prints of fixed values are ignored. Any other statement it cannot place is reported as
 * unsupported, which means "not confidently understood", never "wrong".
 */
export interface Token { kind: "name" | "kw" | "num" | "str" | "fstr" | "op"; value: string; start: number; end: number }
export type Bindings = { var: Record<string, string>; attr: Record<string, string> };
export interface Statement { node: SyntaxNode; tokens: Token[] | null; parent: Statement | null; slot: number; slots: SyntaxNode[]; index: number; ignored: boolean; broken: boolean }
export interface TemplateAnalysis {
  recognition: SemanticRecognition;
  statements: Statement[];
  /** Step index per statement, or -1. */
  assignment: number[];
  bindings: Bindings;
  /** Statement nodes of the top level, for placement. */
  topLevel: Statement[];
}

const KEYWORDS = new Set(["False", "None", "True", "and", "as", "assert", "async", "await", "break", "class", "continue", "def", "del", "elif", "else", "except", "finally", "for", "from", "global", "if", "import", "in", "is", "lambda", "nonlocal", "not", "or", "pass", "raise", "return", "try", "while", "with", "yield"]);
const BUILTINS = ["print", "range", "len", "sum", "int", "str", "float", "list", "dict", "set", "tuple", "round", "min", "max", "abs", "input", "type", "bool", "sorted", "enumerate", "zip", "open", "object", "super", "self", "math"];
const OPS = ["**=", "//=", ">>=", "<<=", "->", "**", "//", "==", "!=", "<=", ">=", "+=", "-=", "*=", "/=", "%=", ":=", "<<", ">>", "&=", "|=", "^=", "@=", "+", "-", "*", "/", "%", "<", ">", "=", "(", ")", "[", "]", "{", "}", ",", ":", ".", ";", "@", "&", "|", "^", "~"];
const CLAUSES = new Set(["except_clause", "except_group_clause", "else_clause", "finally_clause", "elif_clause"]);
const SEARCH_LIMIT = 200_000;

/** Python tokens of `text`, offsets shifted by `offset`; null when something is not tokenisable. */
export function tokenise(text: string, offset = 0): Token[] | null {
  const out: Token[] = [];
  let i = 0;
  const at = (re: RegExp) => { re.lastIndex = i; const m = re.exec(text); return m ? m[0] : null; };
  while (i < text.length) {
    const space = at(/[ \t\r\n\f]+|\\\r?\n/y); if (space) { i += space.length; continue; }
    const comment = at(/#[^\r\n]*/y); if (comment) { i += comment.length; continue; }
    const quote = /^([rRbBuUfF]{0,2})('''|"""|'|")/.exec(text.slice(i, i + 5));
    if (quote && (quote[1] === "" || !/[\p{L}\p{N}_]/u.test(text[i - 1] ?? ""))) {
      const prefix = quote[1].toLowerCase().replace("u", ""), q = quote[2], from = i + quote[0].length;
      let j = from;
      while (j < text.length && !text.startsWith(q, j)) { if (text[j] === "\\") j++; else if (q.length === 1 && (text[j] === "\n" || text[j] === "\r")) return null; j++; }
      if (j >= text.length) return null;
      const content = text.slice(from, j);
      if (prefix.includes("f")) {
        const parts = fString(content, offset + from); if (!parts) return null;
        out.push({ kind: "fstr", value: `${[...prefix].sort().join("")}|${parts.skeleton}`, start: offset + i, end: offset + j + q.length }, ...parts.tokens);
      } else out.push({ kind: "str", value: `${[...prefix].sort().join("")}|${content}`, start: offset + i, end: offset + j + q.length });
      i = j + q.length; continue;
    }
    const num = at(/(?:\d[\d_]*\.?[\d_]*|\.\d[\d_]*)(?:[eE][+-]?\d+)?[jJ]?/y);
    if (num) { const clean = num.replaceAll("_", ""), float = /[.eE]/.test(clean); out.push({ kind: "num", value: `${float ? "f" : "i"}${Number(clean.replace(/[jJ]$/, ""))}${/[jJ]$/.test(clean) ? "j" : ""}`, start: offset + i, end: offset + i + num.length }); i += num.length; continue; }
    const name = at(/[\p{L}_][\p{L}\p{N}_]*/uy);
    if (name) { const value = name.normalize("NFKC"); out.push({ kind: KEYWORDS.has(value) ? "kw" : "name", value, start: offset + i, end: offset + i + name.length }); i += name.length; continue; }
    const op = OPS.find((o) => text.startsWith(o, i));
    if (op) { out.push({ kind: "op", value: op, start: offset + i, end: offset + i + op.length }); i += op.length; continue; }
    return null;
  }
  return out;
}

/** An f-string's fixed text with each `{…}` kept as `{spec}`, and the tokens of the expressions. */
function fString(content: string, offset: number): { skeleton: string; tokens: Token[] } | null {
  let skeleton = "", i = 0; const tokens: Token[] = [];
  while (i < content.length) {
    if (content.startsWith("{{", i) || content.startsWith("}}", i)) { skeleton += content[i]; i += 2; continue; }
    if (content[i] === "}") return null;
    if (content[i] !== "{") { skeleton += content[i]; i++; continue; }
    let depth = 0, j = i + 1, split = -1;
    for (; j < content.length; j++) {
      const c = content[j];
      if ("([{".includes(c)) depth++;
      else if (")]}".includes(c)) { if (depth === 0) break; depth--; }
      else if (depth === 0 && split < 0 && (c === ":" || (c === "!" && content[j + 1] !== "="))) split = j;
    }
    if (j >= content.length) return null;
    const exprEnd = split < 0 ? j : split, inner = tokenise(content.slice(i + 1, exprEnd), offset + i + 1);
    if (!inner || !inner.length) return null;
    tokens.push(...inner); skeleton += `{${split < 0 ? "" : content.slice(split, j)}}`; i = j + 1;
  }
  return { skeleton, tokens };
}

/**
 * Unify a template's tokens with a statement's. Template names listed as nameable stand for any
 * learner name, the same one each time and never one used for another nameable name; names after
 * a dot (and method names after `def`) are a separate namespace. Returns the extended bindings.
 */
export function unify(template: Token[], learner: Token[], bindings: Bindings, w: TemplateWorkspace, reserved: Set<string>): Bindings | null {
  if (template.length !== learner.length) return null;
  let next = bindings;
  for (let i = 0; i < template.length; i++) {
    const t = template[i], l = learner[i];
    if (t.kind !== l.kind) return null;
    if (t.kind !== "name") { if (t.value !== l.value) return null; continue; }
    const prev = template[i - 1];
    const ns: keyof Bindings | null = prev?.kind === "op" && prev.value === "." ? (w.planning.names.attrs.includes(t.value) ? "attr" : null)
      : prev?.kind === "kw" && prev.value === "def" && w.planning.names.attrs.includes(t.value) ? "attr"
      : w.planning.names.vars.includes(t.value) ? "var" : null;
    if (!ns) { if (t.value !== l.value) return null; continue; }
    const bound = next[ns][t.value];
    if (bound !== undefined) { if (bound !== l.value) return null; continue; }
    if (reserved.has(l.value) || Object.values(next[ns]).includes(l.value)) return null;
    next = { ...next, [ns]: { ...next[ns], [t.value]: l.value } };
  }
  return next;
}

/** Names a learner may not use for a nameable role: Python tools and every fixed name in the templates. */
export function reservedNames(w: TemplateWorkspace): Set<string> {
  const nameable = new Set([...w.planning.names.vars, ...w.planning.names.attrs]);
  const fixed = w.planning.templates.flatMap((t) => t.code.flatMap((c) => (tokenise(c) ?? []).filter((k) => k.kind === "name" && !nameable.has(k.value)).map((k) => k.value)));
  return new Set([...BUILTINS, ...fixed]);
}

export const blocksOf = (n: SyntaxNode) => n.children.flatMap((c) => c.type === "block" ? [c] : CLAUSES.has(c.type) ? c.children.filter((b) => b.type === "block") : []);
export const statementsIn = (n: SyntaxNode) => n.children.filter((c) => c.named && c.type !== "comment");

export function analyseTemplate(snapshot: SyntaxSnapshot, problem: ProblemDefinition, w: TemplateWorkspace): TemplateAnalysis {
  const { source, root } = snapshot;
  const issues: SemanticRecognition["issues"] = [];
  const templates = w.planning.templates;
  const forms = templates.map((t) => t.code.map((c) => tokenise(c)!));
  const reserved = reservedNames(w);

  // Statements in pre-order, each with its own text (nested blocks cut out) as tokens.
  const statements: Statement[] = [];
  const visit = (nodes: SyntaxNode[], parent: Statement | null, slot: number): Statement[] => nodes.map((node) => {
    const slots = blocksOf(node);
    let text = "", from = node.range.start;
    for (const b of slots) { text += source.slice(from, b.range.start) + "\n"; from = b.range.end; }
    text += source.slice(from, node.range.end);
    const broken = node.type === "ERROR" || node.hasError;
    const tokens = broken ? null : tokenise(text);
    const ignored = node.type === "pass_statement" || (!!tokens && literalPrint(tokens));
    const s: Statement = { node, tokens, parent, slot, slots, index: statements.length, ignored, broken };
    statements.push(s);
    if (!broken) slots.forEach((b, i) => visit(statementsIn(b), s, i));
    return s;
  });
  const topLevel = visit(statementsIn(root), null, 0);

  // Bounded search for the placement that explains the most statements; ties keep the earliest steps.
  const prerequisites = problem.steps.map((s) => s.prerequisiteIds.map((id) => problem.steps.findIndex((p) => p.id === id)));
  const parentIndex = templates.map((t) => t.parent ? templates.findIndex((p) => p.stepId === t.parent) : -1);
  const assignment = statements.map(() => -1), used = new Set<number>();
  let best: { score: number; assignment: number[]; bindings: Bindings } = { score: 0, assignment: [...assignment], bindings: { var: {}, attr: {} } };
  let visits = 0, exhausted = false;
  const contains = (outer: Statement, inner: Statement) => { for (let p = inner.parent; p; p = p.parent) if (p === outer) return true; return false; };
  const ordered = () => statements.every((s, i) => assignment[i] < 0 || prerequisites[assignment[i]].every((p) => {
    const at = assignment.indexOf(p); if (at < 0) return true;
    const pre = statements[at]; return contains(pre, s) || pre.node.range.end <= s.node.range.start;
  }));
  const remaining = (i: number) => statements.slice(i).filter((s) => s.tokens && !s.ignored).length;
  const search = (i: number, score: number, bindings: Bindings) => {
    if (++visits > SEARCH_LIMIT) { exhausted = true; return; }
    if (score + remaining(i) <= best.score) return;
    if (i === statements.length) { if (ordered()) best = { score, assignment: [...assignment], bindings }; return; }
    const s = statements[i];
    if (s.tokens && !s.ignored) for (let t = 0; t < templates.length; t++) {
      if (used.has(t)) continue;
      const parent = parentIndex[t];
      if (parent < 0 ? s.parent !== null : !s.parent || assignment[s.parent.index] !== parent || s.slot !== templates[t].slot) continue;
      for (const form of forms[t]) {
        const next = unify(form, s.tokens, bindings, w, reserved); if (!next) continue;
        assignment[i] = t; used.add(t); search(i + 1, score + 1, next); used.delete(t); assignment[i] = -1;
        if (exhausted) return;
        break;
      }
    }
    search(i + 1, score, bindings);
  };
  search(0, 0, { var: {}, attr: {} });
  if (exhausted) issues.push({ kind: "ambiguous", reason: "Too many possible readings of this code to choose one confidently." });

  for (const s of statements) {
    if (s.broken || s.ignored || best.assignment[s.index] >= 0) continue;
    if (s.parent && (s.parent.broken || best.assignment[s.parent.index] < 0)) continue; // reported with its enclosing statement
    issues.push({ kind: "unsupported", reason: `This ${s.node.type.replaceAll("_", " ")} is outside what this problem's checker can place. This does not mean the Python is wrong.`, range: { ...s.node.range } });
  }
  if (root.hasError) issues.unshift({ kind: "syntax", reason: "Incomplete or malformed Python; earlier supported structure remains inspectable." });

  // Evidence: compound statements by their header, others whole; each depends on its prerequisites.
  const found: (SemanticEvidence | undefined)[] = templates.map(() => undefined);
  const evidenceFor = (s: Statement): Omit<SemanticEvidence, "dependencyIds"> => {
    const end = s.slots.length ? source.slice(0, s.slots[0].range.start).trimEnd().length : s.node.range.end;
    const type = s.slots.length ? `${s.node.type}_header` : s.node.type, range = { ...s.node.range, end };
    return { id: `syntax:${range.start}:${range.end}:${type}`, nodeType: type, range, reason: "Supported authored structural relationship." };
  };
  const order = best.assignment.map((t, i) => [t, i]).filter(([t]) => t >= 0).sort((a, b) => a[0] - b[0]);
  for (let pass = 0; pass < templates.length; pass++) for (const [t, i] of order) {
    if (found[t] || prerequisites[t].some((p) => best.assignment.includes(p) && !found[p])) continue;
    found[t] = { ...evidenceFor(statements[i]), dependencyIds: prerequisites[t].flatMap((p) => found[p] ? [found[p]!.id] : []) };
  }

  const uncertain = issues.some((i) => i.kind === "unsupported" || i.kind === "ambiguous");
  const action = (t: number): ActionRecognition => ({
    status: uncertain ? "uncertain" : found[t] ? "completed" : root.hasError ? "incomplete" : "absent", confidence: uncertain ? "low" : "high",
    reason: uncertain ? "Unsupported structure prevents a confident authored role." : found[t] ? found[t]!.reason : `The required ${problem.steps[t].goal.toLowerCase()} action is not yet demonstrated.`,
    evidence: found[t] ? [found[t]!] : [],
  });
  const steps = problem.steps.map((s, t) => ({ ...action(t), stepId: s.id, recogniserId: s.recogniserId, prerequisiteIds: [...s.prerequisiteIds], prerequisitesSatisfied: false }));
  for (const s of steps) s.prerequisitesSatisfied = s.prerequisiteIds.every((id) => steps.some((p) => p.stepId === id && p.status === "completed"));
  const step = (id: string) => action(problem.steps.findIndex((s) => s.id === id));
  const recognition: SemanticRecognition = {
    schemaVersion: 1, policyVersion: w.assessment.recognitionPolicyVersion, source, problemId: problem.id, contentVersion: problem.version,
    syntaxBlocked: root.hasError, issues, steps, recognisedStepIds: steps.filter((s) => s.status === "completed").map((s) => s.stepId),
    actions: { calculation: step(w.planning.actions.calculation), storage: step(w.planning.actions.storage), output: step(w.planning.actions.output) },
  };
  return { recognition, statements, assignment: best.assignment, bindings: best.bindings, topLevel };
}

/** print() of fixed values only: harmless, and evidence of nothing. */
function literalPrint(tokens: Token[]): boolean {
  if (tokens.length < 3 || tokens[0].kind !== "name" || tokens[0].value !== "print" || tokens[1].value !== "(" || tokens.at(-1)!.value !== ")") return false;
  const inner = tokens.slice(2, -1);
  return inner.every((t, i) => i % 2 === 0 ? t.kind === "str" || t.kind === "num" : t.kind === "op" && t.value === ",");
}
