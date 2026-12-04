import type { ExecutionResult } from "../../lib/contracts/runtime";
import { executionStory } from "../../lib/presentation/execution-story";

export function ExecutionStory({ result }: { result: ExecutionResult }) {
  const story = executionStory(result);
  return <section className="execution-story" aria-label="What happened when the code ran" data-testid="execution-story">
    <h3>What happened</h3><p className="note">Changes between real recorded steps.</p>
    <ol>{story.rows.map(row => <li key={row.index}><div className="story-code"><span>Line {row.line}</span><code>{row.code}</code></div><div className="story-change"><span aria-hidden="true">→ </span>{row.failed ? "This line raised an error." : row.changed.length ? row.changed.map(change => <span key={change.name}><strong>{change.name}</strong>: {change.before === null ? "not set" : change.before} → {change.after}</span>) : row.output ? null : row.observed ? "No variable changed." : "No later state was captured."}{row.output && <span className="story-output">Output: <code>{row.output}</code></span>}</div></li>)}</ol>
    {story.capped && <p>Showing the first 40 line steps. Capture is bounded.</p>}
    {Object.keys(story.final).length > 0 && <div className="story-final" data-testid="execution-final"><h4>{result.status === "finished" && !result.traceTruncated ? "Final recorded values" : "Last recorded values"}</h4><dl>{Object.entries(story.final).map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value.display}</dd></div>)}</dl></div>}
  </section>;
}
