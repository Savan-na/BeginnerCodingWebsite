import { demoFrame, type DemoExample } from "../../lib/homepage/demo";
import type { CardPosition } from "../../lib/contracts/code-arrange";
import type { LabExecution } from "../interactions/code-arrange-session";
import { eventMeaning } from "../../lib/debugger/replay";
import { DemoCodeCards } from "./demo-code-cards";

export function DemoExecution({ example, cards, execution, onRun, onStop, onReplay }: {
  example: DemoExample; cards: CardPosition[]; execution: LabExecution | null; onRun: () => void; onStop: () => void;
  onReplay: (action: "play" | "pause" | "previous" | "next" | "restart") => void;
}) {
  const active = execution && ["loading", "running"].includes(execution.runtime.status);
  const frame = demoFrame(example, cards, execution), replay = execution?.replay;
  return <>
    <p className="demo-action">Run these lines in real Python. Then explore the recorded steps.</p>
    <div className="controls"><button className="primary" onClick={onRun} disabled={!!active}>{frame ? "Run again" : "Run Python"}</button>{active && <button onClick={onStop}>Stop Python</button>}</div>
    <p role="status" data-testid="demo-runtime">{execution?.runtime.status === "loading" ? "Loading Python… You can stop loading or explore another stage." : execution?.runtime.message ?? "Python loads only when you choose Run."}</p>
    <div className="demo-execution-grid"><div><DemoCodeCards example={example} cards={cards} currentCard={frame?.line?.cardId}/></div><section className="demo-state" aria-label="Demo recorded state">
      <h3>Current state</h3>
      {frame?.event ? <><p data-testid="demo-position">Recorded step {frame.index + 1} of {frame.count} · line {frame.event.line}</p><p className="note">{eventMeaning[frame.event.event]}</p><table><caption className="sr-only">Captured Python variables</caption><tbody>{frame.variables.map(v => <tr key={v.name}><th scope="row"><code>{v.name}</code></th><td data-testid={`demo-value-${v.name}`}>{v.value?.display ?? "Not created yet"}</td></tr>)}</tbody></table></> : <p className="note">Run to capture the values. No values are invented here.</p>}
      <h3>Output</h3><pre data-testid="demo-output">{frame ? frame.stdout ?? "Output progress unavailable for this capture." : "No execution yet."}</pre>
      {frame?.result.error && <div className="demo-error" role="alert"><strong>Python reported an error</strong><pre data-testid="demo-error">{frame.result.error.type}: {frame.result.error.message}</pre><p>Return to ARRANGE to inspect the order and indentation, then run again.</p></div>}
      {frame?.result.stderr && <pre aria-label="Python stderr">{frame.result.stderr}</pre>}
    </section></div>
    {replay?.status === "ready" && frame?.event && <><div className="controls demo-replay" aria-label="Recorded execution controls"><button onClick={() => onReplay(replay.playing ? "pause" : "play")} disabled={!replay.playing && frame.index === frame.count - 1}>{replay.playing ? "Pause" : "Play"}</button><button onClick={() => onReplay("previous")} disabled={frame.index === 0}>Previous</button><button onClick={() => onReplay("next")} disabled={frame.index === frame.count - 1}>Next</button><button onClick={() => onReplay("restart")}>Restart</button></div><p className="note">Recorded execution, not live Python. Values on line steps are captured before that line executes.</p>{replay.trace?.truncated && <p>Capture capped. Later execution was not recorded.</p>}</>}
  </>;
}
