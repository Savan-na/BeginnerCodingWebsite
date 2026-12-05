import type { Metadata } from "next";
import { practicePath } from "../../content/practice/practice-path";
import { pythonSyntaxRules } from "../../content/python/syntax-rules";
import { validatePracticePath } from "../../content/schema/practice";
import { validateSyntaxRules } from "../../content/schema/syntax-rules";
import { PracticePathView } from "../../features/practice/practice-path";

export const metadata: Metadata = { title: "Practice path · Beginner Python" };

/** Practice path (decision 0007): single-concept problems first, then combined problems. */
export default function Page() {
  const path = validatePracticePath(practicePath, validateSyntaxRules(pythonSyntaxRules).rules.map((rule) => rule.id));
  return <main className="practice-page"><PracticePathView path={path} /></main>;
}
