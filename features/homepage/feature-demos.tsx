"use client";
import Link from "next/link";
import type { ReactNode } from "react";
import { DemoStage, Mark, type Beat } from "./demo-player";
import { Chevron } from "../ui/chevron";

/**
 * What each stage offers, shown while scrolling (decision 0011 §3, PROMPTS 46–48). The stage name stays
 * at the top while its features pass by; the next stage's name then pushes it away. Each feature is
 * a short scripted demo of the real page on the left and a few words on the right. The demo text is
 * taken from the real content (the "Order of calculation" and "Store a value" rules, the
 * add-two-numbers problem); nothing here runs Python or records anything.
 */
interface Feature { id: string; title: string; text: ReactNode; beats: Beat[]; demo: (pos: number) => ReactNode }
interface Stage { id: string; name: string; who: string; href: string; features: Feature[] }

const Code = ({ lines, lit, placeholder }: { lines: string[]; lit?: number[]; placeholder?: number }) =>
  <ol className="d-code">{lines.map((l, i) => <li key={i} data-lit={lit?.includes(i) || undefined} data-placeholder={i === placeholder || undefined}><span className="d-ln">{i + 1}</span><code>{l || " "}</code></li>)}</ol>;

// ----- Basics -----

const rules: Feature = {
  id: "rules", title: "Python rules, one at a time",
  text: <><strong>See the rule behind each problem.</strong> Choose a rule to connect its symbols with the way Python reads them. A second example lets you check the same idea in a slightly different expression.</>,
  beats: [{ ms: 700 }, { to: "order", ms: 900 }, { to: "order", click: true, ms: 1500 }, { to: "reads", ms: 1600 }, { to: "more", ms: 2000 }],
  demo: (pos) => <div className="d-panel">
    <p className="d-cap">Python rules</p>
    <div className="d-chips">
      <span className="d-topic">Variables</span><span className="d-chip">Store a value</span>
      <span className="d-topic">Numbers</span><span className="d-chip">Do arithmetic</span>
      <span className="d-chip" data-at="order" data-on={pos >= 2 || undefined}>Order of calculation <Mark n={1} /></span>
    </div>
    <div className="d-rule" data-open={pos >= 2 || undefined}>
      <h4>Order of calculation</h4>
      <p>* and / happen before + and -. Brackets ( ) go first.</p>
      <div className="d-rule-grid">
        <div><p className="d-label">In symbols</p><code className="d-symbol">( ) → * / → + -</code></div>
        <div><p className="d-label">✓ Python · prints</p><code className="d-symbol">print(2 + 3 * 4)  → 14</code></div>
      </div>
      <div data-at="reads" className="d-reveal" data-open={pos >= 3 || undefined}>
        <p className="d-label">How Python reads it <Mark n={2} /></p>
        <ol className="d-steps"><li>Brackets first.</li><li>Then * and /, from left to right.</li><li>Then + and -, from left to right.</li></ol>
      </div>
      <div data-at="more" className="d-reveal" data-open={pos >= 4 || undefined}>
        <p className="d-label">One more example <Mark n={3} /></p>
        <code className="d-symbol">print(10 - 4 - 3)  → 3</code>
      </div>
    </div>
  </div>,
};

const notPython: Feature = {
  id: "not-python", title: "The wrong forms beginners write",
  text: <><strong>Spot code that looks plausible but is not Python.</strong> Open a common beginner mistake to see what the line tries to say, why Python rejects it, and the error message a real run produces.</>,
  beats: [{ ms: 700 }, { to: "w1", ms: 900 }, { to: "w1", click: true, ms: 1900 }, { to: "w3", ms: 900 }, { to: "w3", click: true, ms: 2400 }],
  demo: (pos) => <div className="d-panel">
    <p className="d-cap">Store a value</p>
    <div className="d-good"><span>✓ Python</span><code>score = 0</code></div>
    <p className="d-label d-bad-label">✗ Not Python</p>
    {[
      { at: "w1", code: "int score = 0;", why: "C and Java style. Python has no type word and no ; at the end.", says: "SyntaxError: invalid syntax", open: pos >= 2, mark: 1 },
      { at: "w2", code: "score == 0", why: "", says: "", open: false, mark: 0 },
      { at: "w3", code: "0 = score", why: "The name must be on the left.", says: "SyntaxError: cannot assign to literal here. Maybe you meant '==' instead of '='?", open: pos >= 4, mark: 2 },
    ].map((w) => <div key={w.at} className="d-wrong" data-at={w.at} data-open={w.open || undefined}>
      <code>{w.code}</code>{w.mark > 0 && <Mark n={w.mark} />}
      {w.why && <div className="d-reveal" data-open={w.open || undefined}><p>{w.why}</p><p className="d-says"><span>Python says:</span> {w.says}</p></div>}
    </div>)}
  </div>,
};

const twoChecks: Feature = {
  id: "two-checks", title: "Two checks, not one",
  text: <><strong>A right output is only one check.</strong> Printing 9 directly produces the expected result, but it does not practise storing a value. The second check looks for the programming idea the task is teaching.</>,
  beats: [{ ms: 700 }, { to: "run", ms: 900 }, { to: "run", click: true, ms: 2200 }, { to: "code", ms: 900 }, { to: "code", ms: 1200 }, { to: "run", ms: 900 }, { to: "run", click: true, ms: 2400 }],
  demo: (pos) => {
    const fixed = pos >= 4, results = (pos >= 2 && pos < 4) || pos >= 6;
    return <div className="d-panel">
      <p className="d-task">Store 3 in <code>side</code>, then print <code>side * side</code>.</p>
      <div data-at="code" className="d-swap" key={fixed ? "fixed" : "direct"}>
        <Code lines={fixed ? ["side = 3", "print(side * side)"] : ["print(9)"]} lit={fixed && pos < 6 ? [0, 1] : undefined} />
      </div>
      <div className="d-bar"><span className="d-btn d-run" data-at="run">▶ Run</span></div>
      <div className="d-checks" data-open={results || undefined}>
        <span data-ok>✓ Output 9 <Mark n={1} /></span>
        {fixed ? <span data-ok>✓ Rule used <Mark n={2} /></span> : <span data-bad>✗ Rule used: no name holds the 3</span>}
      </div>
    </div>;
  },
};

// ----- Combined -----

const PHRASES = [
  { id: "given", text: "Define two numbers", step: 0 }, { id: "process", text: "add them", step: 2 },
  { id: "store", text: "store the result in a new variable", step: 3 }, { id: "output", text: "print the result", step: 4 },
];
const LOGIC = ["First number", "Second number", "Add the two values", "Keep the result", "Print the result"];
const ROLE = ["given", "given", "process", "structure", "output"];

const linked: Feature = {
  id: "linked", title: "Words, plan and code stay linked",
  text: <><strong>Follow one idea from the question into code.</strong> Select a marked phrase and the matching plan step and Python line light up together. You can see where each piece of the problem is handled.</>,
  beats: [{ ms: 700 }, { to: "p-process", ms: 1000 }, { to: "p-process", ms: 900 }, { to: "p-process", click: true, ms: 2000 }, { to: "p-output", ms: 1000 }, { to: "p-output", click: true, ms: 2200 }],
  demo: (pos) => {
    const lit = pos >= 5 ? 4 : pos >= 3 ? 2 : -1;
    const code = ["first_number = 5", "second_number = 10", "total = first_number + second_number", "print(total)"];
    return <div className="d-panel">
      <p className="d-cap">Problem</p>
      <p className="d-problem">{PHRASES.map((p, i) => <span key={p.id}>
        <span className="d-phrase" data-role={ROLE[p.step]} data-at={`p-${p.id}`} data-lit={p.step === lit || undefined}>
          {p.text}{p.id === "process" && pos === 2 && <span className="d-tip">Click</span>}
        </span>{i < PHRASES.length - 1 ? (i === 2 ? ", and " : ", ") : "."}
      </span>)}{pos >= 3 && <Mark n={1} />}</p>
      <p className="d-cap">Plan</p>
      <div className="d-logic">{LOGIC.map((l, i) => <span key={l} data-role={ROLE[i]} data-lit={i === lit || undefined}>{l}</span>)}</div>
      <Code lines={code} lit={lit === 2 ? [2] : lit === 4 ? [3] : []} />
    </div>;
  },
};

const hintNext: Feature = {
  id: "hint-next", title: "Hint teaches, Next Step adds one line",
  text: <><strong>Hint explains; Next Step shows one action.</strong> A Hint helps you reason about the problem without changing your code. Next Step identifies one small programming move and explains why it belongs there.</>,
  beats: [{ ms: 700 }, { to: "hint", ms: 900 }, { to: "hint", click: true, ms: 2400 }, { to: "next", ms: 900 }, { to: "next", click: true, ms: 2600 }],
  demo: (pos) => <div className="d-panel">
    <p className="d-task">Print every reading in <code>readings</code>.</p>
    <Code lines={pos >= 4 ? ["readings = [18, 21, 19]", "for reading in readings:", "    pass"] : ["readings = [18, 21, 19]"]} lit={pos >= 4 ? [1] : []} placeholder={pos >= 4 ? 2 : undefined} />
    <div className="d-bar"><span className="d-btn d-hint" data-at="hint">Hint</span><span className="d-btn d-next" data-at="next">Next Step</span></div>
    <div className="d-msgs">
      <p className="d-msg" data-kind="hint" data-open={pos >= 2 || undefined}><strong>Hint</strong> What should happen once for each reading? <span className="d-tag">code unchanged</span><Mark n={1} /></p>
      <p className="d-msg" data-kind="step" data-open={pos >= 4 || undefined}><strong>Next Step</strong> Added one line: repeat for every reading. <span className="d-tag" data-kind="step">one line</span><Mark n={2} /></p>
    </div>
  </div>,
};

const FRAMES = [
  { line: 0, vars: "readings [18, 21, 19]", out: "" }, { line: 1, vars: "reading 18", out: "" }, { line: 2, vars: "reading 18", out: "18" },
  { line: 1, vars: "reading 21", out: "18" }, { line: 2, vars: "reading 21", out: "18\n21" }, { line: 1, vars: "reading 19", out: "18\n21" }, { line: 2, vars: "reading 19", out: "18\n21\n19" },
];
const replay: Feature = {
  id: "replay", title: "Real Python, replayed step by step",
  text: <><strong>Run real Python and inspect what happened.</strong> Replay the bounded execution record one step at a time. The highlighted line, variable value and printed output advance together so the result has a visible cause.</>,
  beats: [{ ms: 700 }, { to: "run", ms: 900 }, { to: "run", click: true, ms: 1100 }, ...FRAMES.map((_, i) => ({ to: "thumb", ms: i === FRAMES.length - 1 ? 2400 : 750 }))],
  demo: (pos) => {
    const f = Math.max(0, Math.min(FRAMES.length - 1, pos - 3)), frame = FRAMES[f], ran = pos >= 2;
    return <div className="d-panel">
      <Code lines={["readings = [18, 21, 19]", "for reading in readings:", "    print(reading)"]} lit={ran ? [frame.line] : []} />
      <div className="d-bar"><span className="d-btn d-run" data-at="run">▶ Run</span>{ran && <span className="d-quiet">Recorded {FRAMES.length} steps</span>}</div>
      <div className="d-replay" data-open={ran || undefined}>
        <div className="d-track"><span className="d-fill" style={{ width: `${(f / (FRAMES.length - 1)) * 100}%` }} /><span className="d-thumb" data-at="thumb" style={{ left: `${(f / (FRAMES.length - 1)) * 100}%` }} /></div>
        <div className="d-run-out">
          <span className="d-var">{frame.vars}<Mark n={1} /></span>
          <pre className="d-stdout">{frame.out || " "}</pre>
        </div>
      </div>
    </div>;
  },
};

// ----- Advanced -----

const SENTENCES = ["Print the total.", "Start total at 0.", "Add each price to total."];
const orderAt = (pos: number) => pos >= 7 ? [1, 2, 0] : pos >= 3 ? [1, 0, 2] : [0, 1, 2];
const think: Feature = {
  id: "think", title: "Think it through, then the plan opens",
  text: <><strong>Build the plan before reading its pseudocode.</strong> Move the supplied reasoning steps into an order that works. Once the structure is sound, the matching pseudocode opens for comparison.</>,
  beats: [{ ms: 700 }, { to: "slot-1", ms: 900 }, { to: "slot-1", click: true, ms: 500 }, { to: "slot-0", ms: 900 }, { ms: 500 },
    { to: "slot-2", ms: 900 }, { to: "slot-2", click: true, ms: 500 }, { to: "slot-1", ms: 900 }, { ms: 500 },
    { to: "check", ms: 900 }, { to: "check", click: true, ms: 2600 }],
  demo: (pos) => {
    const order = orderAt(pos), held = pos >= 2 && pos <= 3 ? 1 : pos >= 6 && pos <= 7 ? 2 : -1, right = pos >= 10;
    return <div className="d-split">
      <div className="d-panel">
        <p className="d-cap">Think it through</p>
        <div className="d-sort">
          {[0, 1, 2].map((i) => <span key={i} className="d-slot" data-at={`slot-${i}`} style={{ top: i * 48 }} />)}
          {SENTENCES.map((s, id) => <div key={s} className="d-card" data-held={id === held || undefined} style={{ top: order.indexOf(id) * 48 }}>
            <span className="d-grip">⋮⋮</span>{s}{id === 1 && <Mark n={1} />}
          </div>)}
        </div>
        <div className="d-bar"><span className="d-btn" data-at="check">Check order</span>{right && <span className="d-ok">✓ Correct order<Mark n={2} /></span>}</div>
      </div>
      <div className="d-panel">
        <p className="d-cap">Plan <span className="d-sub">pseudocode{right ? "" : " · locked"}</span></p>
        <div className="d-locked" data-open={right || undefined}>
          <pre className="d-pseudo">{"total ← 0\nfor each price in prices\n    total ← total + price\nshow total"}</pre>
          {!right && <span className="d-lock">🔒 Put the steps in order to unlock the plan.</span>}
        </div>
      </div>
    </div>;
  },
};

const files: Feature = {
  id: "files", title: "Programs across several files",
  text: <><strong>See how two Python files work together.</strong> Switch between the file that defines a function and the file that imports it. The visible connection makes a small multi-file program easier to follow.</>,
  beats: [{ ms: 700 }, { to: "tab-cart", ms: 900 }, { to: "tab-cart", click: true, ms: 2000 }, { to: "tab-main", ms: 900 }, { to: "tab-main", click: true, ms: 1400 }, { to: "run", ms: 900 }, { to: "run", click: true, ms: 2400 }],
  demo: (pos) => {
    const cart = pos >= 2 && pos < 4;
    return <div className="d-panel">
      <div className="d-tabs"><span data-at="tab-main" data-on={!cart || undefined}>main.py</span><span data-at="tab-cart" data-on={cart || undefined}>cart.py</span></div>
      {cart ? <Code lines={["def total(cart):", "    result = 0", "    for price in cart.values():", "        result = result + price", "    return result"]} lit={[0]} />
        : <Code lines={["from cart import total", "", "cart = {\"tea\": 3, \"cake\": 5}", "print(total(cart))"]} lit={pos >= 4 ? [0] : []} />}
      <div className="d-bar"><span className="d-btn d-run" data-at="run">▶ Run</span>{pos >= 4 && <span className="d-quiet">main.py uses total from cart.py<Mark n={1} /></span>}</div>
      <div className="d-checks" data-open={pos >= 6 || undefined}><span className="d-out">Output: 8</span><Mark n={2} /></div>
    </div>;
  },
};

const TESTS = [["total({\"tea\": 3, \"cake\": 5})", "8"], ["total({})", "0"], ["total({\"pen\": 2})", "2"]];
const tests: Feature = {
  id: "tests", title: "Test cases, and an answer only after trying",
  text: <><strong>Try your code before opening the reference answer.</strong> Run several cases, including an empty collection, to check how your function behaves. The reference appears after an attempt so you can compare approaches.</>,
  beats: [{ ms: 700 }, { to: "run", ms: 900 }, { to: "run", click: true, ms: 700 }, { ms: 500 }, { ms: 500 }, { ms: 1100 }, { to: "answer", ms: 1000 }, { to: "answer", click: true, ms: 2600 }],
  demo: (pos) => <div className="d-panel">
    <div className="d-bar"><span className="d-btn d-run" data-at="run">▶ Run</span>
      {pos >= 5 && <span className="d-ok">✓ Test cases: all 3 pass<Mark n={1} /></span>}</div>
    <ul className="d-tests">{TESTS.map(([call, want], i) => <li key={call} data-ok={pos >= 3 + i || undefined}>
      <span className="d-tick">{pos >= 3 + i ? "✓" : "○"}</span><code>{call}</code><span className="d-want">→ {want}</span>
    </li>)}</ul>
    <div className="d-answer">
      {pos >= 5 ? <span className="d-btn" data-at="answer">Show reference answer</span> : <span className="d-quiet">🔒 Reference answer · after your first run</span>}
      <div className="d-reveal" data-open={pos >= 7 || undefined}><p className="d-label">Reference answer <Mark n={2} /></p>
        <Code lines={["def total(cart):", "    return sum(cart.values())"]} /></div>
    </div>
  </div>,
};

export const FEATURE_STAGES: Stage[] = [
  { id: "basics", name: "Basics", who: "One rule per problem", href: "/practice-path", features: [rules, notPython, twoChecks] },
  { id: "combined", name: "Combined", who: "Several ideas in one problem", href: "/problem/add-two-numbers?from=path", features: [linked, hintNext, replay] },
  { id: "advanced", name: "Advanced", who: "Functions, classes and files", href: "/practice-path/advanced", features: [think, files, tests] },
];

export function FeatureDemos() {
  return <section className="features" aria-label="What each stage offers" data-testid="feature-demos">
    {FEATURE_STAGES.map((s, si) => <div key={s.id} className="feat-stage" data-stage={s.id} data-home-reveal="shown">
      <header className="feat-head">
        <span className="feat-num">0{si + 1}</span>
        <div className="feat-heading"><h2>{s.name}</h2><span className="feat-who">{s.who}</span></div>
        <Link className="feat-open" href={s.href}>Open {s.name}<Chevron direction="right" /></Link>
      </header>
      {s.features.map((f) => <article key={f.id} className="feat-row" data-feature={f.id}>
        <DemoStage beats={f.beats} name={f.title}>{f.demo}</DemoStage>
        <div className="feat-text"><h3>{f.title}</h3><p>{f.text}</p></div>
      </article>)}
    </div>)}
  </section>;
}
