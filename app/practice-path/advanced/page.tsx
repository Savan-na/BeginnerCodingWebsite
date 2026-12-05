import type { Metadata } from "next";
import { validatedAdvancedProblems } from "../../../features/practice/practice-content";
import { AdvancedPathView } from "../../../features/practice/advanced-path";

export const metadata: Metadata = { title: "Advanced practice · Beginner Python" };

/** Practice path, Advanced (decision 0008 §3): functions, dictionaries, classes and several files. */
export default function Page() {
  return <main className="practice-page"><AdvancedPathView problems={validatedAdvancedProblems} /></main>;
}
