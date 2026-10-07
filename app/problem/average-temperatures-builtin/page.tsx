import { validateM12Bundle } from "../../../content/m12-bundle";
import { ProblemWorkspace } from "../../../features/problem/problem-workspace";
export default function Page() {
  const problem=validateM12Bundle().problems.find((p) => p.id==="average_temperatures_builtin")!;
  return <main className="learning-page" data-problem-id={problem.id} data-pattern-id={problem.patternId} data-context-id={problem.contextId} data-transfer-source="average_marks_builtin"><header><p className="eyebrow">Variables and arithmetic</p><h1>{problem.title}</h1></header><ProblemWorkspace problem={problem} /></main>;
}
