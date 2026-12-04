import { validateM1Bundle } from "../../../content/m1-bundle";
import { ProblemWorkspace } from "../../../features/problem/problem-workspace";
export default function Page() {
  const problem = validateM1Bundle().problems.find((p) => p.id === "shopping_subtotal")!;
  return <main className="learning-page workspace-page"><ProblemWorkspace problem={problem} topic="Variables and arithmetic" /></main>;
}
