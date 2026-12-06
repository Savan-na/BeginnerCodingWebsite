import { miniScenes } from "../../content/interactions/mini-scenes";
import type { SessionPlan } from "../contracts/session";

/** Show a story only when its authored tasks are contiguous in this saved v2 plan. */
export function miniSceneAt(plan: SessionPlan, index: number) {
  if (plan.policyVersion !== "session-orchestration-v2") return null;
  for (const scene of miniScenes) {
    const beat = scene.beats.findIndex((step) => step.taskId === plan.tasks[index]?.contentId);
    if (beat < 0) continue;
    const start = index - beat;
    if (start < 0) continue;
    if (scene.beats.every((step, offset) => {
      const task = plan.tasks[start + offset];
      return task?.contentId === step.taskId && task.form === step.form && task.contentVersion === 1;
    })) {
      return { scene, beat, count: scene.beats.length };
    }
  }
  return null;
}
