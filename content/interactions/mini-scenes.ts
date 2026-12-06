/** Authored presentation links; these do not alter task order, answers or evidence. */
import type { MicroDefinition } from "../schema/micro";

export interface MiniScene {
  id: string;
  version: 1;
  eyebrow: string;
  title: string;
  setting: string;
  beats: readonly { taskId: string; form: MicroDefinition["form"]; label: string; cue: string }[];
}

export const miniScenes: readonly MiniScene[] = [
  {
    id: "game-score-v1",
    version: 1,
    eyebrow: "Game score story",
    title: "Make a game score appear",
    setting: "A player finishes a turn. Help the game keep a score and show it on screen.",
    beats: [
      { taskId: "micro_py_output_mapping", form: "Keyword Mapping", label: "Connect", cue: "Match the two actions to their Python roles." },
      { taskId: "micro_py_print_value", form: "Prediction", label: "Predict", cue: "Work out what the player will see." },
      { taskId: "micro_py_statement_order", form: "Sequence", label: "Build", cue: "Put the two actions in working order." },
    ],
  },
];

/** A scene links three distinct, already authored tasks in one real context. */
export function validateMiniScenes(micros: readonly MicroDefinition[]) {
  const ids = new Set<string>();
  for (const scene of miniScenes) {
    if (ids.has(scene.id) || scene.beats.length !== 3 || new Set(scene.beats.map((beat) => beat.taskId)).size !== scene.beats.length) throw Error("Invalid mini scene identity or length");
    ids.add(scene.id);
    const tasks = scene.beats.map((beat) => {
      const item = micros.find((micro) => micro.id === beat.taskId);
      if (!item || item.form !== beat.form || item.version !== 1) throw Error(`Invalid mini scene task ${beat.taskId}`);
      return item;
    });
    if (new Set(tasks.map((task) => task.contextId)).size !== 1 || new Set(tasks.map((task) => task.patternId)).size !== 1 || new Set(tasks.map((task) => task.form)).size !== 3) throw Error("Mini scene tasks must share a context and vary in form");
  }
  return miniScenes;
}
