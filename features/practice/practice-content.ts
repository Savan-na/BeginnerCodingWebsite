import { practicePath } from "../../content/practice/practice-path";
import { pythonSyntaxRules } from "../../content/python/syntax-rules";
import { validatePracticePath } from "../../content/schema/practice";
import { validateSyntaxRules } from "../../content/schema/syntax-rules";

/** The validated practice path, shared by the path page and the workspace's return bar. */
export const validatedPracticePath = validatePracticePath(practicePath, validateSyntaxRules(pythonSyntaxRules).rules.map((rule) => rule.id));
