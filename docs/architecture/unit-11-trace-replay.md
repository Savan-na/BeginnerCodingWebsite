# Unit 11: bounded real execution trace replay

Product authority: [root specification](../../Product_Specification_v1.0.md), Sections 8.3, 8.7, 8.9, 12, 14.3, 19.3–19.4, 20.3, 21 and 22.3. This unit implements the approved Debug replay surface for the first variables problem and contributes to AC-07, AC-15–18, AC-27 and AC-29. It does not complete the broader V0.1 release gates.

## Capture and replay boundaries

The existing `workers/execute.py` harness compiles exact learner source as `<student>`, executes it once in Pyodide, and captures actual `sys.settrace` events in a dedicated worker. Capture, serializer, protocol, limits and termination logic remain unchanged. The root infrastructure preview retains Capture trace and its JSON preview; only the learner workspace exposes Debug and replay.

`lib/contracts/trace-replay.ts` defines transient, versioned replay contracts. `lib/debugger/replay.ts` contains a deterministic editor-independent controller and pure correlation, line-mapping, semantic-mapping and variable-projection functions. `features/debugger/trace-panel.tsx` renders controls and bounded captured values; its timer only calls the controller's `tick`. `features/debugger/trace-decoration.ts` owns a separate Monaco decoration collection, never edits or invokes Python. `CodeWorkspace` composes these boundaries with the existing worker and assessment sessions.

Each Debug starts a capture session before the worker publishes loading, then pins the worker-generated unique run ID. Only a matching terminal trace-mode result with exact source and outcome can install a trace. Payloads are copied/frozen rather than sharing mutable runtime event objects. Ordered events, outcome and cap state remain independent. Normal Run clears replay and cannot supply events. A new Debug supersedes the previous trace. Late results and timer ticks from earlier identities are ignored.

## Event meaning and values

| Event | Displayed meaning |
|---|---|
| line | Before this line executes; assignment effects are not present yet. |
| call | Entering a Python frame. |
| return | Leaving a Python frame; may also mean exception unwinding. The existing protocol does not distinguish normal return from unwinding or carry the return argument. |
| exception | An exception was raised in this frame; the runtime result separately preserves the actual error. |

State belongs to the captured frame, not a simulated global environment. Values are existing `{kind, display}` worker strings. Python `None` is present as `NoneType` / `None`. Missing names show **Not created yet (or not captured in this frame)**. This qualification is necessary because the existing protocol has no frame identity and captures at most 32 local names per event. The visible name inventory is the union of names actually captured in the bounded trace; the UI does not invent variables it never saw.

Existing limits remain: 5 seconds of execution, 64 KiB output, 10,000 events, 50 KiB source, serialization depth 2, up to 8 container entries, 120 string characters, small integer representation and 32 local names per event. Values may be abbreviated or use a safe type placeholder. The panel labels captured representations and states these limits qualitatively; it never calls repr, evaluates expressions or retains Python object references.

## Navigation and source correlation

Previous/Next move exactly one recorded event and pause playback. Indices clamp to the first/last event. Play ticks every 1,500 ms (3,000 ms with reduced motion), never executes Python, and stops at the final captured event. Pause stops the timer's movement, not the already-finished Python execution. There are no replay animations or speed controls.

Freshness uses attempt ID, problem ID, content version, exact source, monotonically increasing in-memory revision and `bounded-trace-replay-v1`. Every model change increments revision and discards pending/current trace, including same-text changes and Undo. Old text cannot revive authority. New/restored attempts create new controllers. Reload, deletion and conflict recovery remount the active workspace; raw trace never enters IndexedDB or the local export schema.

Monaco line numbers are validated as safe integers in the exact source range; blank or unmappable events remain visible with an explicit unsupported mapping message and no highlight. A source-free whole-line decoration points to the current event's recorded line. Its adapter subscribes directly to model changes and clears synchronously, before asynchronous rendering or recognition. Composition also checks current controller correlation before showing it. No source, comment, spacing, selection or undo stack is changed.

Semantic mapping requires a real current Tree-sitter recognition result correlated to the trace run/revision, exact source and content, with supported policy/schema, no issues, high-confidence completed authored steps and intersecting validated source ranges. Only actual line events can surface a related-meaning button. Selecting it uses the existing reverse-mapping boundary. Arbitrary call/return/exception or unsupported source receives no invented phrase mapping. Navigation/capture/source changes clear trace-selected meaning; existing manual phrase/logic/pseudocode controls remain available.

## Outcome, assessment and persistence

Exceptions retain only actual captured events and display the failed execution outcome and original error. Return events during unwinding are labelled honestly. Capped capture explicitly says its last event need not be the program end. Empty/failed compilation has a readable no-events state without navigation. Unmappable empty-program call/return events are safely inspectable. Worker initialization failure, crash, Stop and timeout without returned trace produce unavailable replay; if source changed while capture was active, the controller instead preserves its stale status. No partial trace is fabricated. Subsequent Run/Debug uses a new worker through the existing client.

Unit 7's normal-Run authority is unchanged: a completed Debug is inspection and Functional becomes unavailable until a fresh normal Run. Required concept evidence remains the separate structural policy. Consequently the current attempt may temporarily be Incomplete during/after inspection, but Debug creates **zero** assistance/reveal events and never changes the Independent/Guided Independent threshold. A fresh passing Run can again yield Independent when assistance history permits it. This preserves the approved latest-execution contract rather than reviving an older functional success.

Trace source/identity is an in-memory Debug snapshot. This unit does not add persisted execution summaries, telemetry or trace-step analytics; those data capabilities remain later release work. Existing source continuity and assistance records are unchanged. Historical findings remain descriptive, without raw events/locals/replay state.

## Accessibility and verification boundary

Controls are native buttons with keyboard focus and explicit boundary-disabled states. Current index, event kind, line and event meaning are readable in text. Variables use a definition list and do not rely on colour or hover. User-triggered Previous/Next announces the selected event; automatic Play ticks do not feed the live region. Pause is reachable by Tab while playing. Source highlighting is an additional visual aid.

Verification combines deterministic policy tests with production Chromium tests on `/problem/add-two-numbers`, real editable Monaco, actual worker capture and Pyodide. Test-only observation counts worker executions/results and termination; it does not replace Python or generate trace arrays in browser cases. Prior test files and all worker/runtime requirements remain unchanged. Local Chromium evidence does not substitute for deployed-browser, broader desktop compatibility, screen-reader or novice usability release checks.
