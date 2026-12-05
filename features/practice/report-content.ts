import { pythonSyntaxRules } from "../../content/python/syntax-rules";
import { rulesFor } from "../../content/python/problem-rules";
import { validateSyntaxRules } from "../../content/schema/syntax-rules";
import { validateLearnerPresentation } from "../../content/schema/learner-presentation";
import { presentationFor } from "../../content/variables/workspace-profiles";
import { validateM12Bundle } from "../../content/m12-bundle";
import { reportErrorMeanings } from "../../content/report/error-meanings";
import { basicsOf, combinedOf } from "../../lib/practice/practice-policy";
import type { ReportContent, ReportProblem } from "../../lib/report/learning-report";
import { validatedAdvancedProblems, validatedPracticePath } from "./practice-content";

/** Pseudocode text, as authored with 4-space indents, as report lines. */
const lines = (pseudocode: string) => pseudocode.replace(/\n$/, "").split("\n").map((line) => {
  const spaces = /^ */.exec(line)![0].length;
  return { text: line.trim(), indent: Math.min(3, Math.floor(spaces / 4)) };
});

/**
 * The validated content the learning report reads (decision 0009): every Basics, Combined and
 * Advanced problem's title, rules and pseudocode. It is loaded only when a report is made.
 */
export function reportContent(): ReportContent {
  const path = validatedPracticePath, bundle = validateM12Bundle();
  const basics: ReportProblem[] = basicsOf(path).map((p) => ({
    id: p.id, version: p.version, tier: "basic", title: p.title,
    ruleIds: rulesFor(p.id) ?? [p.ruleId], practisedRuleId: p.ruleId, pseudocode: lines(p.pseudocode),
  }));
  // A Combined entry opens /problem/<slug>; the workspace problem's id is that slug with underscores.
  const combined: ReportProblem[] = combinedOf(path).flatMap((entry) => {
    const problem = bundle.problems.find((p) => p.id === entry.href.slice("/problem/".length).replaceAll("-", "_"));
    if (!problem) return [];
    const presentation = validateLearnerPresentation(presentationFor(problem), problem);
    return [{ id: problem.id, version: problem.version, tier: "combined" as const, title: entry.title,
      ruleIds: rulesFor(problem.id) ?? [], practisedRuleId: null,
      pseudocode: presentation.pseudocode.map((item) => ({ text: item.text, indent: item.indent ?? 0 })) }];
  });
  const advanced: ReportProblem[] = validatedAdvancedProblems.map((p) => ({
    id: p.id, version: p.version, tier: "advanced", title: p.title, ruleIds: p.rules, practisedRuleId: null, pseudocode: lines(p.pseudocode),
  }));
  return {
    problems: [...basics, ...combined, ...advanced],
    rules: validateSyntaxRules(pythonSyntaxRules).rules,
    meanings: reportErrorMeanings,
    totals: { basic: basics.length, combined: combined.length, advanced: advanced.length },
  };
}
