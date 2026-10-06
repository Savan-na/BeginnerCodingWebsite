import { validateM1Bundle } from "../../../content/m1-bundle";
import { ProblemWorkspace } from "../../../features/problem/problem-workspace";
export default function Page() {
  const problem = validateM1Bundle().problems.find((p) => p.id === "travel_distance")!;
  return <main className="learning-page" data-problem-id={problem.id} data-pattern-id={problem.patternId} data-context-id={problem.contextId} data-transfer-source="shopping_subtotal"><header><p className="eyebrow">Variables and arithmetic</p><h1>{problem.title}</h1></header><ProblemWorkspace problem={problem} /></main>;
}
