import { addTwoNumbers } from "../../../content/variables/add-two-numbers";
import { contentRegistry } from "../../../content/catalog";
import { validateProblem } from "../../../content/schema/problem";
import { ProblemWorkspace } from "../../../features/problem/problem-workspace";

export default function Page() {
  const problem = validateProblem(addTwoNumbers, contentRegistry);
  return <main className="learning-page workspace-page"><ProblemWorkspace problem={problem} topic="Variables and arithmetic" /></main>;
}
