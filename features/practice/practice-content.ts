import { advancedProblems } from "../../content/practice/advanced-problems";
import { practicePath } from "../../content/practice/practice-path";
import { pythonSyntaxRules } from "../../content/python/syntax-rules";
import { advancedProblemSchema, validateAdvancedProblems, type AdvancedProblem } from "../../content/schema/advanced";
import { validatePracticePath } from "../../content/schema/practice";
import { validateSyntaxRules } from "../../content/schema/syntax-rules";

/** The validated practice path, shared by the path page and the workspace's return bar. */
export const validatedPracticePath = validatePracticePath(practicePath, validateSyntaxRules(pythonSyntaxRules).rules.map((rule) => rule.id));

/** Advanced problems (decision 0008 §3), validated once. */
export const validatedAdvancedProblems: AdvancedProblem[] = (() => {
  const problems = advancedProblems.map((p) => advancedProblemSchema.parse(p));
  validateAdvancedProblems(problems, validateSyntaxRules(pythonSyntaxRules).rules.map((rule) => rule.id));
  return problems;
})();
