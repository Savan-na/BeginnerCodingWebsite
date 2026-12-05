import type { Metadata } from "next";
import { validatedPracticePath } from "../../features/practice/practice-content";
import { PracticePathView } from "../../features/practice/practice-path";

export const metadata: Metadata = { title: "Practice path · Beginner Python" };

/** Practice path (decision 0007): single-concept problems first; Combined opens a workspace directly. */
export default function Page() {
  return <main className="practice-page"><PracticePathView path={validatedPracticePath} /></main>;
}
