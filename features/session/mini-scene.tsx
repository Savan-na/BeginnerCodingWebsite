import type { MiniScene as MiniSceneDefinition } from "../../content/interactions/mini-scenes";

/** A connected context for an authored run of short tasks; the task remains fully usable below it. */
export function MiniScene({ scene, beat }: { scene: MiniSceneDefinition; beat: number }) {
  return <section className="quick-scene" data-testid="mini-scene" data-scene={scene.id} aria-label={`${scene.title}, part ${beat + 1} of ${scene.beats.length}`}>
    <div className="scene-copy">
      <p className="scene-kicker">{scene.eyebrow} · Part {beat + 1} of {scene.beats.length}</p>
      <p className="scene-title">{scene.title}</p>
      <p className="scene-setting">{scene.setting}</p>
      <p className="scene-cue">Now: {scene.beats[beat].cue}</p>
    </div>
    <ol className="scene-beats" aria-label="Story steps">{scene.beats.map((step, i) =>
      <li key={step.taskId} data-state={i === beat ? "current" : i < beat ? "earlier" : "later"} aria-current={i === beat ? "step" : undefined}>
        <span className="scene-beat-number">{i + 1}</span><span>{step.label}</span>
      </li>)}</ol>
  </section>;
}
