import type { ExecutionResult } from "../../lib/contracts/runtime";
import { ExecutionStory } from "../interactions/execution-story";

export function DemoUnderstanding({ source, result, currentLine }: { source: string; result: ExecutionResult | null; currentLine: number | null }) {
  return <div className="demo-understanding" aria-label="Problem to result">
    <section aria-label="Code side"><h3>Your arranged code</h3><ol className="understand-code">{source.split("\n").map((line, index) => <li key={index} data-current={currentLine === index + 1}><code>{line}</code></li>)}</ol></section>
    <section aria-label="Explanation side">{result ? <><ExecutionStory result={result}/><h3>Result</h3><pre>{result.error ? `${result.error.type}: ${result.error.message}` : result.stdout || "No output was printed."}</pre></> : <><h3>Record the execution first</h3><p>Return to RUN and press Play. Then see which lines ran and how their values changed.</p></>}</section>
  </div>;
}
