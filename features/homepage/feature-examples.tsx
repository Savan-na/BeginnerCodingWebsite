/** Static illustrations of existing activity forms; these never execute or record learning. */
export function ChooseExample() {
  return <div className="mini-example" aria-label="Choose an action example"><span className="example-label">Example · Preview</span><pre>score = 7</pre><p>What should come next to display the score?</p><ul className="example-options"><li><code>print(score)</code></li><li><code>score = 0</code></li><li><code>print("score")</code></li></ul></div>;
}
export function ArrangeExample() {
  return <div className="mini-example" aria-label="Code arrangement example"><span className="example-label">Example · Preview</span><p>Order the lines. Indent the repeated action.</p><ol className="example-cards"><li><span aria-hidden="true">↕</span><code>for reading in readings:</code></li><li><span aria-hidden="true">↕</span><code>readings = [18, 21, 19]</code></li><li className="example-indent"><span aria-hidden="true">↕ →</span><code>print(reading)</code></li></ol></div>;
}
export function ObserveExample() {
  return <div className="mini-example" aria-label="Execution observation example"><span className="example-label">Example · Preview, not a live run</span><div className="example-observe"><pre>{"score = 7\nscore = 9"}</pre><div><p><strong>Stored score</strong></p><p>7 <span aria-hidden="true">→</span> 9</p><p>Final value: 9</p></div></div></div>;
}
