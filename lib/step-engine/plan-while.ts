import type { WhileWorkspace } from "../../content/families/workspaces";
import { WHILE_ROLES } from "../../content/families/while-workspaces";
import type { CandidateOperation, EditPlan, PlanningInput, StructuralParser } from "../contracts/edit-plan";
import type { SyntaxNode } from "../contracts/semantic";
import { field, named } from "./recognise-collections";
import { analyseWhile } from "./recognise-while";
import { selectNextAction, isProposalCurrent } from "./select-next-action";

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/**
 * Next Step for while-loop problems: at most one atomic action, planned on a string copy, reparsed,
 * and accepted only if exactly the selected step advances while every earlier step and all other
 * source text are kept. Learner names are reused; uncertain cases fall back to authored help.
 */
export async function planWhileEdit(input: PlanningInput, parse: StructuralParser, w: WhileWorkspace): Promise<EditPlan> {
  const { source, problem, recognition, proposal, selection, latestRuntime } = input;
  const selected = selectNextAction(source, problem, recognition, latestRuntime);
  const base = { schemaVersion: 1 as const, plannerPolicyVersion: "safe-edit-planner-v1" as const, authoringPolicyVersion: w.planning.policyVersion, recognitionPolicyVersion: w.assessment.recognitionPolicyVersion, selectorPolicyVersion: "read-only-next-action-v1" as const, source, problemId: problem.id, contentVersion: problem.version, latestRunId: selected.latestRunId, selection: selection ? { ...selection } : null, proposal: selected };
  const fallback = (reason: string, category: "logic" | "structure" | "variables" = "logic"): EditPlan => { const h = problem.hints.find((h) => h.category === category); return { ...base, kind: "hint-fallback", reason, hintId: h?.id ?? null, category: h?.category ?? null }; };
  if (!isProposalCurrent(proposal, source, problem, latestRuntime) || !same(proposal, selected) || recognition.source !== source || recognition.problemId !== problem.id || recognition.contentVersion !== problem.version) return fallback("The proposal or recognition is stale. Reanalyse before planning.");
  if (selection && (selection.source !== source || !Number.isSafeInteger(selection.start) || !Number.isSafeInteger(selection.end) || selection.start < 0 || selection.end < selection.start || selection.end > source.length)) return fallback("The selection is stale or invalid.");
  if (selected.kind === "hint") return fallback(selected.explanation, selected.category === "structure" ? "structure" : "logic");
  if (selected.kind === "runtime-recovery") return fallback("No source-correlated repair is authored for this Run's error. Inspect the original message with the variables help.", "variables");
  try {
    const snapshot = await parse(source); if (snapshot.source !== source) return fallback("Parser source correlation failed.");
    const a = analyseWhile(snapshot, problem, w); if (!same(a.recognition, recognition)) return fallback("A fresh parse did not reproduce this recognition.");
    if (selected.kind === "none") return { ...base, kind: "no-edit", reason: "All required structural actions are present; Run and separate assessment remain necessary." };
    const all: SyntaxNode[] = [], pending = [snapshot.root]; while (pending.length) { const n = pending.pop()!; all.push(n); pending.push(...n.children); }
    const raw = (n: SyntaxNode) => source.slice(n.range.start, n.range.end);
    const occupied = new Set(all.filter((n) => n.type === "identifier").map((n) => raw(n).normalize("NFKC")));
    const freshName = (preferred: string) => { let name = preferred; for (let i = 2; occupied.has(name.normalize("NFKC")); i++) name = `${preferred}_${i}`; return name; };
    const learnerName = (role: "total" | "counter") => { const left = a.nodes[role] && field(a.nodes[role], "left"); return left ? raw(left) : a.names[role]; };
    const crlf = source.includes("\r\n");
    if (source.includes("\r") && (!crlf || source.replaceAll("\r\n", "").includes("\r")) || crlf && source.replaceAll("\r\n", "").includes("\n")) return fallback("Mixed line endings make this edit unsafe.", "structure");
    const eol = crlf ? "\r\n" : "\n";
    const { goal, step } = w.planning;

    if (selected.kind === "syntax-recovery") {
      // Only the unfinished loop header `while <total> < goal` without its colon is uniquely constrained.
      const lines = source.split(/\r\n|\n/), tail = [...lines].reverse().find((line) => line.trim());
      const start = tail === undefined ? -1 : source.lastIndexOf(tail);
      const header = tail?.match(/^while\s+([\p{L}_][\p{L}\p{N}_]*)\s*(<=?)\s*(\d+)\s*$/u);
      if (!header || !a.nodes.total || header[1].normalize("NFKC") !== a.names.total) return fallback("Incomplete syntax is not uniquely constrained by current authored roles. Keep the source and use help.");
      const end = start + tail!.trimEnd().length;
      return await validate(w.planning.roles.loop, { start: end, end, text: `:${eol}    pass${source.slice(end).includes("\n") ? "" : eol}` }, true, "Complete only this uniquely constrained loop header. Review and explicitly accept the repair.");
    }

    const stepId = selected.stepId, role = WHILE_ROLES.find((r) => w.planning.roles[r] === stepId);
    let text: string, anchor: SyntaxNode | undefined;
    if (role === "total") text = `${freshName(w.planning.whileNames.total)} = 0`;
    else if (role === "counter") { text = `${freshName(w.planning.whileNames.counter)} = 0`; anchor = a.nodes.total; }
    else if (role === "loop") { text = `while ${learnerName("total")} < ${goal}:${eol}    pass`; anchor = [a.nodes.total, a.nodes.counter].filter(Boolean).sort((x, y) => y.range.end - x.range.end)[0]; }
    else if (role === "output") { text = `print(${learnerName("counter")})`; anchor = a.nodes.loop; }
    else if (role === "add" || role === "count") {
      const body = a.nodes.loop && field(a.nodes.loop, "body"), actions = body ? named(body) : [];
      const line = role === "add" ? `${learnerName("total")} += ${step}` : `${learnerName("counter")} += 1`;
      if (actions.length === 1 && actions[0].type === "pass_statement") return await validate(stepId, { start: actions[0].range.start, end: actions[0].range.end, text: line }, false, selected.explanation);
      // Otherwise add one line after the body's last statement, with the same indentation.
      const last = actions.at(-1);
      if (!last || actions.some((x) => x.type === "pass_statement")) return fallback("The loop body's intended change is not uniquely constrained.", "structure");
      const lineStart = source.lastIndexOf("\n", last.range.start - 1) + 1, prefix = source.slice(lineStart, last.range.start);
      const newline = source.indexOf("\n", last.range.end), lineEnd = newline < 0 ? source.length : newline - (source[newline - 1] === "\r" ? 1 : 0);
      if (!/^(?: +|\t+)$/.test(prefix) || !/^[ \t]*(?:#[^\r\n]*)?$/.test(source.slice(last.range.end, lineEnd))) return fallback("Body indentation is not a uniform supported prefix.", "structure");
      const at = newline < 0 ? source.length : newline + 1;
      return await validate(stepId, { start: at, end: at, text: `${newline < 0 ? eol : ""}${prefix}${line}${eol}` }, false, selected.explanation);
    } else return fallback("No authored safe operation exists for this step.");
    let position = source.length, prefix = source && !source.endsWith("\n") ? eol : "";
    if (anchor) {
      const start = source.lastIndexOf("\n", anchor.range.start - 1) + 1, newline = source.indexOf("\n", anchor.range.end), end = newline < 0 ? source.length : newline - (source[newline - 1] === "\r" ? 1 : 0);
      if (source.slice(start, anchor.range.start).trim() || !/^[ \t]*(?:#[^\r\n]*)?$/.test(source.slice(anchor.range.end, end))) return fallback("The dependency shares a statement line or has ambiguous placement.", "structure");
      position = newline < 0 ? source.length : newline + 1; prefix = newline < 0 ? eol : "";
    }
    return await validate(stepId, { start: position, end: position, text: `${prefix}${text}${eol}` }, false, selected.explanation);

    async function validate(stepId: string, edit: CandidateOperation, requiresAcceptance: boolean, reason: string): Promise<EditPlan> {
      if (!Number.isSafeInteger(edit.start) || !Number.isSafeInteger(edit.end) || edit.start < 0 || edit.end < edit.start || edit.end > source.length) return fallback("Candidate range validation failed.");
      const after = source.slice(0, edit.start) + edit.text + source.slice(edit.end), candidate = await parse(after);
      if (candidate.source !== after || candidate.root.hasError) return fallback("The candidate did not establish current valid Python syntax.");
      const result = analyseWhile(candidate, problem, w).recognition;
      const before = recognition.steps.filter((s) => s.status === "completed").map((s) => s.stepId), afterIds = result.steps.filter((s) => s.status === "completed").map((s) => s.stepId), advanced = afterIds.filter((id) => !before.includes(id));
      if (result.issues.some((i) => i.kind === "unsupported" || i.kind === "ambiguous" || i.kind === "dependency") || before.some((id) => !afterIds.includes(id)) || advanced.length !== 1 || advanced[0] !== stepId || after.slice(0, edit.start) !== source.slice(0, edit.start) || after.slice(edit.start + edit.text.length) !== source.slice(edit.end)) return fallback("Reanalysis did not advance exactly the intended action while preserving prior evidence and unrelated source.");
      const authored = problem.steps.find((s) => s.id === stepId);
      if (!authored || !authored.prerequisiteIds.every((id) => before.includes(id))) return fallback("Candidate prerequisites are not verified.");
      return { ...base, kind: requiresAcceptance ? "repair-proposal" : "candidate-edit", stepId, edit, reason, requiresAcceptance, prerequisiteIds: [...authored.prerequisiteIds], evidenceIds: [...new Set([...selected.evidenceIds, ...authored.prerequisiteIds.flatMap((id) => recognition.steps.find((s) => s.stepId === id)!.evidence.map((e) => e.id))])], expectedEffect: "complete-selected-semantic-step", validation: { syntax: "parseable", advancedStepIds: [stepId], preservedStepIds: before } };
    }
  } catch { return fallback("Parsing or validation is unavailable. Keep learner source and use authored help."); }
}
