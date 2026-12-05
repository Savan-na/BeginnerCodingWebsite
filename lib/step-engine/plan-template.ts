import type { TemplateWorkspace } from "../../content/families/template-workspaces";
import type { CandidateOperation, EditPlan, PlanningInput, StructuralParser } from "../contracts/edit-plan";
import type { SyntaxNode } from "../contracts/semantic";
import { analyseTemplate, reservedNames, statementsIn, tokenise, type Statement } from "./recognise-template";
import { selectNextAction, isProposalCurrent } from "./select-next-action";

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/**
 * Next Step for template problems: write one authored statement with the learner's names, where
 * its step belongs, on a string copy; reparse and accept it only if exactly that step advances and
 * every earlier step and all other source text are kept. Otherwise fall back to authored help.
 */
export async function planTemplateEdit(input: PlanningInput, parse: StructuralParser, w: TemplateWorkspace): Promise<EditPlan> {
  const { source, problem, recognition, proposal, selection, latestRuntime } = input;
  const selected = selectNextAction(source, problem, recognition, latestRuntime);
  const base = { schemaVersion: 1 as const, plannerPolicyVersion: "safe-edit-planner-v1" as const, authoringPolicyVersion: w.planning.policyVersion, recognitionPolicyVersion: w.assessment.recognitionPolicyVersion, selectorPolicyVersion: "read-only-next-action-v1" as const, source, problemId: problem.id, contentVersion: problem.version, latestRunId: selected.latestRunId, selection: selection ? { ...selection } : null, proposal: selected };
  const fallback = (reason: string, category: "logic" | "structure" | "variables" = "logic"): EditPlan => { const h = problem.hints.find((h) => h.category === category); return { ...base, kind: "hint-fallback", reason, hintId: h?.id ?? null, category: h?.category ?? null }; };
  if (!isProposalCurrent(proposal, source, problem, latestRuntime) || !same(proposal, selected) || recognition.source !== source || recognition.problemId !== problem.id || recognition.contentVersion !== problem.version) return fallback("The proposal or recognition is stale. Reanalyse before planning.");
  if (selection && (selection.source !== source || !Number.isSafeInteger(selection.start) || !Number.isSafeInteger(selection.end) || selection.start < 0 || selection.end < selection.start || selection.end > source.length)) return fallback("The selection is stale or invalid.");
  if (selected.kind === "hint") return fallback(selected.explanation, selected.category === "structure" ? "structure" : "logic");
  if (selected.kind === "runtime-recovery") return fallback("No source-correlated repair is authored for this Run's error. Inspect the original message with the variables help.", "variables");
  if (selected.kind === "syntax-recovery") return fallback("Incomplete syntax is not uniquely constrained by the authored statements. Keep the source and use help.", "structure");
  try {
    const snapshot = await parse(source); if (snapshot.source !== source) return fallback("Parser source correlation failed.");
    const a = analyseTemplate(snapshot, problem, w); if (!same(a.recognition, recognition)) return fallback("A fresh parse did not reproduce this recognition.");
    if (selected.kind === "none") return { ...base, kind: "no-edit", reason: "All required structural actions are present; Run and separate assessment remain necessary." };
    const crlf = source.includes("\r\n");
    if (source.includes("\r") && (!crlf || source.replaceAll("\r\n", "").includes("\r")) || crlf && source.replaceAll("\r\n", "").includes("\n")) return fallback("Mixed line endings make this edit unsafe.", "structure");
    const eol = crlf ? "\r\n" : "\n";
    const t = w.planning.templates.findIndex((x) => x.stepId === selected.stepId);
    if (t < 0) return fallback("No authored safe operation exists for this step.");
    const template = w.planning.templates[t];

    // The text, with the learner's names where they exist and fresh canonical names otherwise.
    const all: SyntaxNode[] = [], pending = [snapshot.root]; while (pending.length) { const n = pending.pop()!; all.push(n); pending.push(...n.children); }
    const occupied = new Set([...all.filter((n) => n.type === "identifier").map((n) => source.slice(n.range.start, n.range.end).normalize("NFKC")), ...reservedNames(w)]);
    const fresh = (name: string) => { let next = name; for (let i = 2; occupied.has(next); i++) next = `${name}_${i}`; occupied.add(next); return next; };
    const tokens = tokenise(template.insert); if (!tokens) return fallback("The authored statement could not be prepared.");
    const chosen = { var: { ...a.bindings.var }, attr: { ...a.bindings.attr } };
    let text = "", from = 0;
    tokens.forEach((k, i) => {
      if (k.kind !== "name") return;
      const prev = tokens[i - 1], attrs = w.planning.names.attrs;
      const ns = prev?.kind === "op" && prev.value === "." ? (attrs.includes(k.value) ? "attr" : null) : prev?.kind === "kw" && prev.value === "def" && attrs.includes(k.value) ? "attr" : w.planning.names.vars.includes(k.value) ? "var" : null;
      if (!ns) return;
      const name = chosen[ns][k.value] ??= ns === "attr" ? k.value : fresh(k.value);
      text += template.insert.slice(from, k.start) + name; from = k.end;
    });
    text += template.insert.slice(from);
    const lines = text.split("\n");

    // Where the step belongs: the parent's block (replacing a lone `pass`) or the top level,
    // after the last statement of an earlier step there, else before the first statement.
    const at = (index: number) => a.statements[index];
    let siblings: Statement[], indent: string | null = null;
    if (template.parent) {
      const parentStep = w.planning.templates.findIndex((x) => x.stepId === template.parent), owner = a.assignment.indexOf(parentStep);
      if (owner < 0) return fallback("The enclosing statement is not in place yet.", "structure");
      const block = at(owner).slots[template.slot];
      if (!block) return fallback("The enclosing statement has no block for this step.", "structure");
      siblings = a.statements.filter((s) => s.parent === at(owner) && s.slot === template.slot);
      const only = statementsIn(block);
      if (only.length === 1 && only[0].type === "pass_statement") {
        const pass = only[0], lineStart = source.lastIndexOf("\n", pass.range.start - 1) + 1, prefix = source.slice(lineStart, pass.range.start);
        if (!/^[ \t]+$/.test(prefix)) return fallback("Body indentation is not a uniform supported prefix.", "structure");
        return await validate({ start: pass.range.start, end: pass.range.end, text: lines.map((l, i) => i === 0 ? l : prefix + l).join(eol) });
      }
    } else siblings = a.topLevel;
    const earlier = siblings.filter((s) => a.assignment[s.index] >= 0 && a.assignment[s.index] < t).at(-1);
    const lineStartOf = (n: SyntaxNode) => source.lastIndexOf("\n", n.range.start - 1) + 1;
    const reference = earlier ?? siblings[0];
    if (reference) {
      indent = source.slice(lineStartOf(reference.node), reference.node.range.start);
      if (indent.trim()) return fallback("The neighbouring statement shares a line; placement is ambiguous.", "structure");
    } else indent = "";
    const body = lines.map((l) => indent + l).join(eol) + eol;
    if (earlier) {
      const end = earlier.node.range.end, newline = source.indexOf("\n", end), lineEnd = newline < 0 ? source.length : newline - (source[newline - 1] === "\r" ? 1 : 0);
      if (!/^[ \t]*(?:#[^\r\n]*)?$/.test(source.slice(end, lineEnd))) return fallback("The earlier statement shares its line; placement is ambiguous.", "structure");
      const position = newline < 0 ? source.length : newline + 1;
      return await validate({ start: position, end: position, text: (newline < 0 ? eol : "") + body });
    }
    if (siblings[0]) { const position = lineStartOf(siblings[0].node); return await validate({ start: position, end: position, text: body }); }
    const position = source.length;
    return await validate({ start: position, end: position, text: (source && !source.endsWith("\n") ? eol : "") + body });

    async function validate(edit: CandidateOperation): Promise<EditPlan> {
      const stepId = template.stepId;
      if (!Number.isSafeInteger(edit.start) || !Number.isSafeInteger(edit.end) || edit.start < 0 || edit.end < edit.start || edit.end > source.length) return fallback("Candidate range validation failed.");
      const after = source.slice(0, edit.start) + edit.text + source.slice(edit.end), candidate = await parse(after);
      if (candidate.source !== after || candidate.root.hasError) return fallback("The candidate did not establish current valid Python syntax.");
      const result = analyseTemplate(candidate, problem, w).recognition;
      const before = recognition.steps.filter((s) => s.status === "completed").map((s) => s.stepId), afterIds = result.steps.filter((s) => s.status === "completed").map((s) => s.stepId), advanced = afterIds.filter((id) => !before.includes(id));
      if (result.issues.some((i) => i.kind === "unsupported" || i.kind === "ambiguous" || i.kind === "dependency") || before.some((id) => !afterIds.includes(id)) || advanced.length !== 1 || advanced[0] !== stepId || after.slice(0, edit.start) !== source.slice(0, edit.start) || after.slice(edit.start + edit.text.length) !== source.slice(edit.end)) return fallback("Reanalysis did not advance exactly the intended action while preserving prior evidence and unrelated source.");
      const authored = problem.steps.find((s) => s.id === stepId);
      if (!authored || !authored.prerequisiteIds.every((id) => before.includes(id))) return fallback("Candidate prerequisites are not verified.");
      return { ...base, kind: "candidate-edit", stepId, edit, reason: selected.explanation || authored.why, requiresAcceptance: false, prerequisiteIds: [...authored.prerequisiteIds], evidenceIds: [...new Set([...selected.evidenceIds, ...authored.prerequisiteIds.flatMap((id) => recognition.steps.find((s) => s.stepId === id)!.evidence.map((e) => e.id))])], expectedEffect: "complete-selected-semantic-step", validation: { syntax: "parseable", advancedStepIds: [stepId], preservedStepIds: before } };
    }
  } catch { return fallback("Parsing or validation is unavailable. Keep learner source and use authored help."); }
}
