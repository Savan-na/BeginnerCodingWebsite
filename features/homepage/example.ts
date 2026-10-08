import { validateCodeArrangeActivities } from "../../content/interactions/code-arrange";
import { validateM12Bundle } from "../../content/m12-bundle";
import type { DemoExample } from "../../lib/homepage/demo";

/** Server-delivered frozen content. No new curriculum, skill, answer or persistence identity. */
export function homepageExample(): DemoExample {
  const arrangement = validateCodeArrangeActivities().find(d => d.contentId === "temperature_iteration")!;
  const problem = validateM12Bundle().problems.find(p => p.id === arrangement.contentId && p.version === arrangement.contentVersion)!;
  const recognisers: Record<string, string> = { collection: "numeric_collection", loop: "collection_loop_shell", output: "iteration_output" };
  const cardStepIds = Object.fromEntries(arrangement.cards.map(card => {
    const step = problem.steps.find(s => s.recogniserId === recognisers[card.id]);
    if (!step || !problem.mappings.some(m => m.stepIds.includes(step.id))) throw Error("Homepage example has no authored card mapping");
    return [card.id, step.id];
  }));
  return { arrangement, problem: { id: problem.id, version: problem.version, prompt: problem.prompt, mappings: problem.mappings, steps: problem.steps, pseudocode: problem.pseudocode }, cardStepIds };
}
