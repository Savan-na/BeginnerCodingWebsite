import type { SyntaxRule } from "../../content/schema/syntax-rules";
import type { Mistake } from "./review-record";

/**
 * What a recorded mistake teaches (decision 0009). Deterministic: a Python error is matched against
 * the "Not Python" forms of the problem's own rules, by Python's exact message (names in quotes are
 * ignored). When several forms share the message, the practised rule's form is used, then the one
 * closest to the line that failed;
 * when that is still unclear, nothing specific is claimed and the error type's general meaning is
 * shown instead. Python's original message is always shown with it.
 */
export interface Diagnosis {
  /** Groups mistakes in the report's "where my mistakes come from" chart. */
  causeId: string;
  causeLabel: string;
  /** One short sentence: why this happened. */
  why: string;
  /** The rule to revisit, when one is known. */
  ruleId: string | null;
  /** The matched wrong form from the rule, when the match is specific. */
  wrongForm: { code: string; why: string } | null;
}

const normalise = (text: string) => text.replace(/'[^']*'/g, "'…'").replace(/"[^"]*"/g, "\"…\"").replace(/\s+/g, " ").trim().toLowerCase();
const tokens = (code: string) => new Set(code.match(/[A-Za-z_]\w*|[^\sA-Za-z_\w]/g) ?? []);

/** The source line Python reported, if it can be found. */
export function failedLine(mistake: Mistake): string | null {
  if (!mistake.line) return null;
  const file = mistake.files.find((f) => f.name === (mistake.file ?? "main.py")) ?? mistake.files[0];
  return file.source.split("\n")[mistake.line - 1]?.trim() || null;
}

export function diagnose(mistake: Mistake, ruleIds: readonly string[], rules: readonly SyntaxRule[], meanings: Readonly<Record<string, string>>,
  practisedRuleId: string | null): Diagnosis {
  const ruleOf = (id: string | null) => (id ? rules.find((r) => r.id === id) ?? null : null);
  if (mistake.kind === "idea") {
    const rule = ruleOf(practisedRuleId);
    return { causeId: rule ? `rule:${rule.id}` : "idea", causeLabel: rule ? rule.title : "The practised idea", why: mistake.reason ?? "The output was right, but the idea this problem practises was not used.",
      ruleId: rule?.id ?? null, wrongForm: null };
  }
  if (mistake.kind === "output" || mistake.kind === "test") {
    return { causeId: "logic", causeLabel: "Steps or values", why: mistake.kind === "test"
      ? "The program works for the main data but not for this case, so one step depends on the main data by accident."
      : "The program ran, but one step or value is not right yet. Compare the first line that differs.", ruleId: null, wrongForm: null };
  }
  const said = normalise(`${mistake.errorType}: ${mistake.message ?? ""}`);
  const candidates = ruleIds.flatMap((id) => {
    const rule = ruleOf(id);
    return rule ? rule.notPython.filter((form) => normalise(form.says) === said).map((form) => ({ rule, form })) : [];
  });
  // Several rules can share one message; the rule this problem practises is the likeliest cause.
  const practised = candidates.filter((c) => c.rule.id === practisedRuleId);
  let chosen = candidates.length === 1 ? candidates[0] : practised.length === 1 ? practised[0] : null;
  const line = failedLine(mistake);
  if (!chosen && candidates.length > 1 && line) {
    const seen = tokens(line);
    const scored = candidates.map((c) => ({ c, score: [...tokens(c.form.code)].filter((t) => seen.has(t)).length }));
    const best = Math.max(...scored.map((s) => s.score));
    const top = scored.filter((s) => s.score === best);
    chosen = best > 0 && top.length === 1 ? top[0].c : null;
  }
  // The why line states the rule's idea, which applies to the learner's own names; the wrong form's
  // own sentence uses the rule's example names, so it is shown beside that example under Rules to revisit.
  if (chosen) return { causeId: `rule:${chosen.rule.id}`, causeLabel: chosen.rule.title, why: chosen.rule.idea, ruleId: chosen.rule.id, wrongForm: { code: chosen.form.code, why: chosen.form.why } };
  const type = mistake.errorType ?? "Error";
  return { causeId: `error:${type}`, causeLabel: type, why: meanings[type] ?? "Python stopped with this error. Read its message and the line it names.", ruleId: null, wrongForm: null };
}
