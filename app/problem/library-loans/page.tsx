import { validateM12Bundle } from "../../../content/m12-bundle";
import { ProblemWorkspace } from "../../../features/problem/problem-workspace";
export default function Page() {
  const problem=validateM12Bundle().problems.find((p) => p.id==="library_loans")!;
  return <main className="learning-page workspace-page" data-problem-id={problem.id} data-pattern-id={problem.patternId} data-context-id={problem.contextId}><ProblemWorkspace problem={problem} topic="Dictionaries and tuples" /></main>;
}
