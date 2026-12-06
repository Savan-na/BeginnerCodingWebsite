import { describe, expect, it } from "vitest";
import { planSession } from "../../lib/session/planner";
import { miniSceneAt } from "../../lib/presentation/mini-scene";

describe("authored Quick Practice mini scene", () => {
  const result = planSession("first-session-v1");
  if (result.kind !== "plan") throw Error(result.message);
  const plan = result.plan;

  it("shows the same story only across its three contiguous, varied tasks", () => {
    expect(plan.tasks.slice(2, 5).map((task) => task.contentId)).toEqual([
      "micro_py_output_mapping", "micro_py_print_value", "micro_py_statement_order",
    ]);
    expect(plan.tasks.slice(2, 5).map((task) => task.form)).toEqual(["Keyword Mapping", "Prediction", "Sequence"]);
    expect(miniSceneAt(plan, 1)).toBeNull();
    for (let index = 2; index < 5; index++) expect(miniSceneAt(plan, index)).toMatchObject({ scene: { id: "game-score-v1" }, beat: index - 2, count: 3 });
    expect(miniSceneAt(plan, 5)).toBeNull();
  });

  it("does not imply a connected story when saved tasks are reordered or use the v1 policy", () => {
    const tasks = [...plan.tasks];
    [tasks[3], tasks[4]] = [tasks[4], tasks[3]];
    expect(miniSceneAt({ ...plan, tasks }, 2)).toBeNull();
    expect(miniSceneAt({ ...plan, policyVersion: "session-orchestration-v1" }, 2)).toBeNull();
  });
});
