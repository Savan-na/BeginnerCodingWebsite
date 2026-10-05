import { addTwoNumbers } from "../../../content/variables/add-two-numbers";
import { contentRegistry } from "../../../content/catalog";
import { validateProblem } from "../../../content/schema/problem";
import { ProblemWorkspace } from "../../../features/problem/problem-workspace";

export default function Page() {
  const problem = validateProblem(addTwoNumbers, contentRegistry);
  return <main className="learning-page"><header><p className="eyebrow">Variables and arithmetic</p><h1>{problem.title}</h1><p className="intro">Read the problem, explore its meaning, and build your program one action at a time.</p></header><ProblemWorkspace problem={problem} /></main>;
}
