import { validateM12Bundle } from "../../../content/m12-bundle";
import { ProblemWorkspace } from "../../../features/problem/problem-workspace";
export default function Page() {
  const problem=validateM12Bundle().problems.find((p) => p.id==="average_temperatures_builtin")!;
  return <main className="learning-page workspace-page" data-problem-id={problem.id} data-pattern-id={problem.patternId} data-context-id={problem.contextId} data-transfer-source="average_marks_builtin"><ProblemWorkspace problem={problem} topic="Variables and arithmetic" /></main>;
}
