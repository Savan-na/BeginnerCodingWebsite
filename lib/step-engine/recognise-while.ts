import type { ProblemDefinition } from "../../content/schema/problem";
import type { WhileWorkspace } from "../../content/families/workspaces";
import { WHILE_ROLES, type WhileRole } from "../../content/families/while-workspaces";
import type { ActionRecognition, SemanticEvidence, SemanticRecognition, SyntaxNode, SyntaxSnapshot } from "../contracts/semantic";
import { field, named, type CollectionAnalysis } from "./recognise-collections";

const unwrap = (n: SyntaxNode): SyntaxNode => n.type === "parenthesized_expression" && named(n).length === 1 ? unwrap(named(n)[0]) : n;
const TOOLS = ["print", "range", "len", "sum"];

/**
 * While-loop recogniser (content/families/while-workspaces.ts), a frozen supported subset:
 *   total = 0 · counter = 0 · while total < goal: (or <=, or the mirrored > / >=)
 *     total += step (or total = total + step) · counter += 1 (or counter = counter + 1)
 *   print(counter) after the loop.
 * Names are the learner's own. Before the loop exists, the two zero starts are told apart by order;
 * once it exists, by use: the name the condition tests is the total. Anything outside the subset is
 * reported as unsupported, which means "not confidently understood", never "wrong".
 */
export function analyseWhile(snapshot: SyntaxSnapshot, problem: ProblemDefinition, w: WhileWorkspace): CollectionAnalysis {
  const { source, root } = snapshot;
  const names: Record<string, string> = {}, nodes: Record<string, SyntaxNode> = {}, found: Record<string, SemanticEvidence> = {};
  const issues: SemanticRecognition["issues"] = [];
  const raw = (n: SyntaxNode) => source.slice(n.range.start, n.range.end);
  const identifier = (n: SyntaxNode | undefined) => n && unwrap(n).type === "identifier" ? raw(unwrap(n)).normalize("NFKC") : null;
  const number = (n: SyntaxNode | undefined): number | null => {
    if (!n) return null; n = unwrap(n);
    if (n.type !== "integer" && n.type !== "float") return null;
    const v = Number(raw(n).replaceAll("_", "")); return Number.isFinite(v) ? v : null;
  };
  const issue = (kind: SemanticRecognition["issues"][number]["kind"], reason: string, n: SyntaxNode) => issues.push({ kind, reason, range: { ...n.range } });
  const ev = (n: SyntaxNode, deps: SemanticEvidence[] = []): SemanticEvidence => ({ id: `syntax:${n.range.start}:${n.range.end}:${n.type}`, nodeType: n.type, range: { ...n.range }, dependencyIds: deps.map((e) => e.id), reason: "Supported authored structural relationship." });
  const keep = (role: WhileRole, n: SyntaxNode, name: string | undefined, deps: WhileRole[]) => {
    if (found[role]) { issue("ambiguous", `Multiple competing ${role} actions.`, n); return; }
    nodes[role] = n; if (name) names[role] = name;
    found[role] = ev(n, deps.map((r) => found[r]).filter(Boolean));
  };
  const statements = (n: SyntaxNode) => named(n).flatMap((c) => c.type === "expression_statement" ? named(c) : [c]);
  /** `name += k` or `name = name + k` (either order): the added number, or null. */
  const addition = (n: SyntaxNode, name: string): number | null => {
    const left = identifier(field(n, "left")), right = field(n, "right");
    if (left !== name || !right) return null;
    if (n.type === "augmented_assignment") return n.children.some((c) => c.type === "+=") ? number(right) : null;
    const r = unwrap(right);
    if (n.type !== "assignment" || r.type !== "binary_operator" || raw(field(r, "operator")!) !== "+") return null;
    const a = field(r, "left"), b = field(r, "right");
    return identifier(a) === name ? number(b) : identifier(b) === name ? number(a) : null;
  };
  /** The name a supported condition tests against a number: total < goal, total <= goal, goal > total, goal >= total. */
  const tested = (condition: SyntaxNode): string | null => {
    const c = unwrap(condition);
    if (c.type !== "comparison_operator") return null;
    const parts = named(c), ops = c.children.filter((x) => !x.named).map((x) => x.type);
    if (parts.length !== 2 || ops.length !== 1) return null;
    if (["<", "<="].includes(ops[0]) && number(parts[1]) !== null) return identifier(parts[0]);
    if ([">", ">="].includes(ops[0]) && number(parts[0]) !== null) return identifier(parts[1]);
    return null;
  };

  /** One-value print: the printed name, null for a literal, undefined when it is not such a print. */
  const printed = (n: SyntaxNode): string | null | undefined => {
    if (unwrap(n).type !== "call" || identifier(field(n, "function")) !== "print") return undefined;
    const args = named(field(n, "arguments")!);
    if (args.length !== 1) return undefined;
    const name = identifier(args[0]);
    return name ?? (["integer", "float", "string"].includes(unwrap(args[0]).type) ? null : undefined);
  };
  const outputs: { name: string; node: SyntaxNode }[] = [];
  const zeros: { name: string; node: SyntaxNode }[] = [];
  let loop: SyntaxNode | undefined;
  for (const n of statements(root)) {
    if (n.type === "ERROR" || (n.hasError && n.type !== "while_statement")) continue;
    if (n.type === "assignment" && !loop) {
      const name = identifier(field(n, "left")), right = field(n, "right");
      if (!name || !right || field(n, "type")) { issue("unsupported", "Only ordinary one-name assignments are supported.", n); continue; }
      if (TOOLS.includes(name)) { issue("unsupported", "A required Python tool is shadowed by a binding.", n); continue; }
      if (zeros.some((z) => z.name === name)) { issue("ambiguous", "A starting value is assigned twice.", n); continue; }
      if (number(right) === 0) zeros.push({ name, node: n });
      else issue("unsupported", "Only the two starting values of 0 are expected before the loop.", n);
    } else if (n.type === "while_statement") {
      if (loop) { issue("unsupported", "Several while loops are outside this authored subset.", n); continue; }
      loop = n;
    } else if (n.type === "call" && printed(n) !== undefined) {
      // A print of a literal is harmless output with no evidence; a print of a name counts only after the loop.
      const name = printed(n);
      if (name && loop) outputs.push({ name, node: n });
      else if (name) issue("unsupported", "Printing a name before the loop has an unverified relationship.", n);
    } else if (n.type !== "pass_statement") issue("unsupported", `Unsupported statement here: ${n.type}. This does not mean the Python is wrong.`, n);
    if (n.type === "assignment" && loop) issue("unsupported", "An assignment after the loop is outside this authored subset.", n);
  }

  // Which zero start is the total and which the counter: by use once the loop exists, otherwise by order.
  const condition = loop && field(loop, "condition");
  const testedName = condition ? tested(condition) : null;
  if (loop && !testedName && !loop.hasError) issue("unsupported", "Only a condition comparing one name with a number, such as total < goal, is supported.", loop);
  const total = testedName ? zeros.find((z) => z.name === testedName) : loop ? undefined : zeros[0];
  const counter = zeros.find((z) => z !== total && (testedName || zeros.indexOf(z) === 1));
  if (loop && testedName && !total) issue("dependency", "The condition tests a name without a verified starting value before the loop.", loop);
  if (zeros.length > 2) issue("unsupported", "More starting values than the total and the counter.", zeros[2].node);
  if (total) keep("total", total.node, total.name, []);
  if (counter) keep("counter", counter.node, counter.name, []);

  if (loop && total && testedName) {
    const colon = loop.children.find((c) => c.type === ":");
    if (loop.children.some((c) => c.type === "else_clause")) issue("unsupported", "while … else is outside this authored subset.", loop);
    else if (colon) {
      // Header-only evidence: the loop shell is one action; its body is checked separately.
      const header = { ...loop, type: "while_header", range: { ...loop.range, end: colon.range.end } };
      nodes.loop = loop; names.loop = total.name;
      found.loop = ev(header, [found.total]);
      const body = field(loop, "body");
      for (const action of body ? statements(body) : []) {
        if (action.type === "pass_statement" || action.type === "ERROR" || action.hasError) continue;
        if (action.type === "call" && printed(action) !== undefined) continue; // printing inside the loop changes nothing tested
        if (action.type !== "assignment" && action.type !== "augmented_assignment") { issue("unsupported", `Unsupported loop body statement: ${action.type}.`, action); continue; }
        const left = identifier(field(action, "left"));
        const byTotal = addition(action, total.name), byCounter = counter ? addition(action, counter.name) : null;
        if (left === total.name && byTotal !== null && byTotal > 0) keep("add", action, total.name, ["loop"]);
        else if (counter && left === counter.name && byCounter === 1) keep("count", action, counter.name, ["loop", "counter"]);
        else issue("unsupported", "This loop body change is outside the supported total and counter updates.", action);
      }
    }
  }

  for (const o of outputs) {
    if (counter && o.name === counter.name && found.add && found.count) keep("output", o.node, undefined, ["add", "count"]);
    else if (!zeros.some((z) => z.name === o.name)) issue("unsupported", "This output has an unverified relationship.", o.node);
    // Printing a known value too early, or the total instead of the count, is simply not the result step yet.
  }

  if (root.hasError) issues.unshift({ kind: "syntax", reason: "Incomplete or malformed Python; earlier supported structure remains inspectable." });
  const uncertain = issues.some((i) => i.kind === "unsupported" || i.kind === "ambiguous");
  const action = (role: string): ActionRecognition => ({
    status: uncertain ? "uncertain" : found[role] ? "completed" : root.hasError ? "incomplete" : "absent", confidence: uncertain ? "low" : "high",
    reason: uncertain ? "Unsupported structure prevents a confident authored role." : found[role] ? found[role].reason : `The required ${role} action is not yet demonstrated.`,
    evidence: found[role] ? [found[role]] : [],
  });
  const steps = problem.steps.map((s) => {
    const role = WHILE_ROLES.find((r) => w.planning.roles[r] === s.id)!;
    return { ...action(role), stepId: s.id, recogniserId: s.recogniserId, prerequisiteIds: [...s.prerequisiteIds], prerequisitesSatisfied: false };
  });
  for (const s of steps) s.prerequisitesSatisfied = s.prerequisiteIds.every((id) => steps.some((p) => p.stepId === id && p.status === "completed"));
  const recognition: SemanticRecognition = {
    schemaVersion: 1, policyVersion: w.assessment.recognitionPolicyVersion, source, problemId: problem.id, contentVersion: problem.version,
    syntaxBlocked: root.hasError, issues, steps, recognisedStepIds: steps.filter((s) => s.status === "completed").map((s) => s.stepId),
    actions: { calculation: action("add"), storage: action("total"), output: action("output") },
  };
  return { recognition, names, nodes, values: [...w.planning.values] };
}
