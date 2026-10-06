# Phase 2 Unit 11 review: Bounded Real Execution Trace Replay

Review date: 6 October 2026, Australia/Brisbane.

**Unit 11 is complete for review:** all 469 unit tests and all 124 production-browser tests passed. Type checking, lint, content validation, production build and final whitespace checks passed. Unit 11 remains uncommitted and unpushed. Unit 12 has not begun.

The approved Unit 10 checkpoint was committed and pushed as **`0110de7b815a35cb655fa59c91fe915e7a1d6f1d`**, `feat: add explicit local attempt lifecycle and data controls`. Local `main`, its `origin/main` upstream and GitHub `main` matched, with a clean working tree before Unit 11. The canonical specification, AGENTS, implementation plan and approved initial policy record were verified unchanged.

Scope: Debug replay for `/problem/add-two-numbers`, using the existing actual worker trace. Requirements: specification Sections 8.3, 8.7, 8.9, 12, 14.3, 19.3–19.4, 20.3, 21 and 22.3; AC-07, AC-15–18, AC-27 and AC-29 within this first problem. No curriculum, runtime quota, assessment policy, assistance policy, dependency or content changes. This is not full V0.1 release acceptance.

## 1. Files created or materially changed

Created:

- `lib/contracts/trace-replay.ts`: typed transient trace/replay/source-correlation contracts and policy/interval constants.
- `lib/debugger/replay.ts`: pure projections and editor-independent deterministic controller.
- `features/debugger/trace-panel.tsx`: accessible recorded-event controls, variable state and authored meaning links.
- `features/debugger/trace-decoration.ts`: source-free Monaco decoration adapter.
- `tests/unit/trace-replay.test.ts`: 42 deterministic policy tests.
- `tests/e2e/trace-replay.spec.ts`: 18 production-browser tests with real worker observation.
- `docs/architecture/unit-11-trace-replay.md`: event, authority, freshness and integration decisions.
- `docs/phase-2-unit-11-review.md`: this review.

Modified:

- `features/code-editor/code-workspace.tsx`: compose replay, recognition and decoration with existing runtime; expose Debug on the learner route.
- `app/globals.css`: trace line/marker, panel, variable list and visually hidden announcement styles.
- `README.md`: current authorisation and Debug usage/boundary documentation.

All prior test files, worker/harness/client, authored content, recognisers, planner/application/undo, assessment/evidence policy, persistence contracts, canonical documents and package/lockfile pins remain unchanged. No generated vendor assets are tracked.

## 2. Debug/trace architecture

Existing Pyodide worker capture → correlated immutable replay trace → editor-independent controller → thin React panel and separate Monaco decoration adapter. Composition lives in the existing code workspace. Controller/projections import neither React nor Monaco and cannot execute Python, edit source, write storage or reveal authored code. See [architecture](architecture/unit-11-trace-replay.md).

## 3. Real execution trace source

The unchanged `workers/execute.py` compiles exact source as `<student>`, invokes `exec` once and captures actual Python `sys.settrace` events. Debug uses the existing typed `trace` execution mode inside the dedicated Pyodide worker. Browser tests observe the real worker's execution count and result payload; they never simulate Python or infer runtime order from Tree-sitter.

## 4. Trace/run identity

Each capture pins the worker-generated UUID run ID, exact source, attempt/problem/content identity and in-memory revision before accepting its result. Trace ID is that unique run ID. Source, mode, run ID and terminal status must match. A new Debug clears and supersedes replay; normal Run clears it and cannot manufacture events. Late results/old timer IDs cannot overwrite or advance a newer trace.

## 5. Event contract

Ordered existing events remain `{event: line | call | return | exception, line, locals}`. `locals` holds worker `{kind, display}` strings. No call stack, return argument or frame identity was added. Labels distinguish entering a frame, leaving a frame (including exception unwinding), a raised exception, and a line about to execute. All event kinds remain inspectable in their actual order.

## 6. Pre-line state semantics

At `result = a + b`, captured line state contains inputs but does not yet contain `result`. At the later `print(result)` line, `result` contains `15`. Text explicitly says **Before this line executes**. The real four-line browser fixture verifies both sides of the assignment; no after-state is fabricated.

## 7. Variable representation

Only bounded worker strings are rendered, escaped by React. No UI repr/evaluation or live Python references. Existing depth-2/container-8/string-120/integer/type-placeholder limits remain. The panel labels values as captured representations and explains abbreviation and the 32-local-name cap. Real deep-list/long-string browser fixtures verify safe abbreviated rendering.

## 8. Not-created versus None

Missing captured names show **Not created yet (or not captured in this frame)**. A present `NoneType` shows **None** and its captured type. Name rows derive from names actually seen elsewhere in this bounded trace, not from invented variables. The qualification avoids claiming global nonexistence for names omitted by the cap or belonging to another frame. Unit and actual worker tests verify the distinction.

## 9. Replay-state contract

`bounded-trace-replay-v1` defines status `idle`, `collecting`, `ready`, `empty`, `stale` or `unavailable`, trace/null, bounded index, playing flag and readable message. Trace contains frozen source/identity context, ordered copied/frozen events, run ID, cap flag and execution outcome. No shared mutable state crosses attempts; source revision is transient and monotonically increases.

## 10. Previous behaviour

Move back exactly one recorded event, pause playback and clamp at index zero. Previous is disabled at the first event. User navigation announces the recorded position and meaning without executing Python.

## 11. Next behaviour

Move forward exactly one recorded event, pause playback and clamp at the last event. Next is disabled at the final event. This is separate from the existing atomic programming-action control named Next Step.

## 12. Play/Pause behaviour

Play reads the completed event list every 1,500 ms; reduced motion uses 3,000 ms and no animation. It stops automatically at the final captured event. Pause stops replay movement only. Browser tests verify stable position while paused, final boundaries, unchanged run ID, exactly one worker execution during replay and Tab access to Pause while playing.

## 13. Source-line mapping/highlighting

The current recorded line must be a safe integer, in bounds and non-blank in the exact source. Otherwise the event displays an explicit unsupported mapping message without a highlight. A separate Monaco whole-line decoration/marker highlights only the mapped line; exact source/controller correlation is checked before showing it. The adapter clears synchronously on every model change. No source, whitespace, selection or undo data changes.

## 14. Prompt/code mapping

For actual line events, a fresh real Tree-sitter recognition result is correlated to run/revision/source/problem/content. Only supported high-confidence completed authored steps with matching validated ranges yield a **Show related meaning** button. It invokes the existing reverse-mapping boundary, highlighting related phrase/logic/pseudocode meaning. Unsupported or uncertain source, arbitrary events and unavailable recognition produce no invented mapping. Existing forward/reverse controls remain unchanged. Navigation clears trace-selected meaning.

## 15. Stale-trace protection

Freshness includes exact source, revision, attempt ID, problem ID, content version and replay policy. Source changes discard both trace and pending capture. Text similarity and Undo cannot revive prior authority. Matching run ID guards collection; timer ticks carry run ID. Recognition additionally carries current trace run/revision correlation and cancels superseded asynchronous work.

## 16. Manual-edit behaviour

Manual model changes invalidate replay immediately. A stale message asks for another Debug; trace variables/navigation are removed and the decoration clears. Edits during capture invalidate its pending result. Exact text restored by native Undo remains stale. Browser checks assert no remaining trace decoration.

## 17. Next Step/Undo behaviour

Existing Next Step and exact Undo flow through the same model-change boundary. Both invalidate the trace; Undo restores exact prior source without restoring trace authority. Prior Next Step source preservation, repair consent, undo and assistance rules were not modified.

## 18. Reload/local-persistence boundary

Unit 9/10 restores compatible source/attempt continuity, then initializes replay idle. Raw traces, locals, replay index and executable state never enter IndexedDB or JSON export. Browser export and reload checks verify this. Historical descriptive findings do not restore trace authority. Debug snapshots/trace-step telemetry are not newly persisted in this unit.

## 19. Reset/new-attempt/delete/conflict behaviour

Reset invalidates replay while preserving the approved pre-reset retrieval/Undo and help history. Start new attempt and confirmed deletion remount a fresh workspace/controller without trace. Confirmed conflict recovery also clears trace even when saved and current text are identical; a real two-tab test verifies that boundary. Cancellation retains the existing source and therefore its current trace where no model change occurred.

## 20. Exception replay

Actual captured events before/at an exception remain available and the execution outcome is failed. The existing raw Python error remains visible. Return during unwinding is labelled as leaving the frame, not successful continued execution. Function call/return and ValueError browser fixtures verify the actual event kinds; no pedagogical diagnosis was added.

## 21. Trace cap

The unchanged 10,000-event cap remains. Replay displays **Capped** and explicitly says the last captured event is not necessarily the program end. A real finite-loop runtime fixture yields exactly 10,000 events with `traceTruncated = true`; navigation retains exact source. This test fixture does not add loop curriculum.

## 22. Infinite-loop/Stop behaviour

Debug retains the unchanged worker cancellation boundary. Real infinite-loop tests prove Monaco remains editable, Stop terminates the worker, and a different subsequent worker runs the ordinary four-line program and a fresh Debug. Hard timeout returns unavailable replay when no trace was safely returned. Editing during capture instead leaves its honest stale state. No partial or completed events are fabricated. Failed initialization reaches a clear unavailable state at the existing outer deadline; retry creates a fresh worker and real Python succeeds.

## 23. Functional-assessment boundary

Unit 7 is unchanged: normal Run is functional authority, trace mode is inspection. During/after Debug, a normal functional result is not manufactured or revived; a completed trace-mode result is Functional unavailable until fresh normal Run. Debug stdout/errors remain visible as execution information. A normal Run after replay clears trace and can establish current PASS.

## 24. Concept-assessment boundary

Unit 7 semantic assessment stays authoritative and independent of trace. Observed variable creation never replaces the required concept evidence chain. The real canonical Debug fixture keeps concept PASS while functional is unavailable; earlier direct-print, literal-output, uncertainty and exception regressions remain required.

## 25. Assistance-classification boundary

Debug/replay creates no Hint or Next Step request/reveal/application events. Browser checks keep code-revealing requests at zero and verify a fresh passing normal Run yields Independent again. Existing latest-execution assessment can make the current attempt temporarily Incomplete during/after Debug; it never changes zero assistance to Guided Independent or Supported. No threshold, mastery or rematch policy changed.

## 26. Source-preservation guarantee

Capture only reads the model snapshot. Controller/panel have no edit port; Monaco integration only creates/clears decorations. Browser comparisons verify exact source after Debug, Previous/Next, Play/Pause, exception, cap, reduced-motion playback and recovery. Source changes in staleness/lifecycle fixtures are deliberate learner/test actions, never replay-generated edits.

## 27. Accessibility behaviour

Native focusable Debug/Previous/Next/Play/Pause buttons; disabled boundary controls; text position, line/event semantics and frame-variable definition list; colour-independent statuses. Previous/Next alone use a polite live announcement; automatic ticks do not announce every event. Pause is Tab-reachable while playing. No replay animations; reduced-motion timing is verified. Production keyboard tests are not a substitute for future assistive-technology/novice review.

## 28. Unit 11 tests

**42 passed** in `tests/unit/trace-replay.test.ts` in the completed full unit run. Coverage includes immutable payload/source identity, actual-contract pre-line projection, missing/None, bounded values, one-event movement and boundaries, Play/Pause/old timer IDs, every source/lifecycle freshness input, same-text invalidation, superseded/mismatched results, unavailable/empty/failure/cap states, malformed line mapping, authored mapping guards and deterministic non-mutation.

## 29. Complete unit/integration results

**469 passed across 13 files**, exit code 0: 427 unchanged prior tests plus 42 new replay tests. Type checking and lint completed successfully, zero warnings. Content validation passed: one authored problem, one planning profile, one assessment profile, two assessment expectation fixtures and one synthetic fixture; inventory remains unchanged.

## 30. Unit 11 production-browser tests

**18 passed** in the completed focused production Chromium run, exit code 0, 2.2 minutes, and again in the complete production suite. This includes real four-line worker/order/state/mapping, keyboard Previous/Next/Play/Pause and final boundary, None and all event kinds, manual edit/Undo, Next Step/Undo, assessment/assistance separation, reload/export, Reset/Undo, new/delete, cap, bounded values/unsupported mapping, empty/syntax error, infinite-loop Stop/restart, hard timeout, reduced motion, same-text conflict recovery and failed initialization/retry. The full suite completed with **124 passed, no failures/skips**, exit code 0, in **6.6 minutes**. Production panel/editor screenshots were visually inspected; the stored-sum line is highlighted while the result is still not created in its pre-line state.

## 31–41. Prior production-browser regressions

All **106 prior browser tests passed unchanged** in the completed production suite. No obsolete assertion, selector, timeout or runtime requirement needed modification for Unit 11.

| Item | Approved group | Required tests | Final result |
|---|---|---:|---|
| 31 | Unit 10 local lifecycle | 18 | Passed unchanged |
| 32 | Unit 9 local continuity | 19 | Passed unchanged |
| 33 | Unit 8 classification | 12 | Passed unchanged |
| 34 | Unit 7 assessment | 12 | Passed unchanged |
| 35 | Unit 6 Next Step flow | 8 | Passed unchanged |
| 36 | Unit 5 application/undo | 7 | Passed unchanged |
| 37 | Unit 4 planner | 4 | Passed unchanged |
| 38 | Unit 3 selector | 3 | Passed unchanged |
| 39 | Unit 2 recognition | 5 | Passed unchanged |
| 40 | Unit 1 mappings/Hint | 5 | Passed unchanged |
| 41 | Phase 1 infrastructure | 13 | Passed unchanged |

## 42. Production build

**Passed**, exit code 0, Next.js 16.3.8 production webpack build, retaining the same three static routes `/`, `/_not-found` and `/problem/add-two-numbers`. It generated local Monaco/Tree-sitter/Pyodide assets and includes the replay UI. No dependency/pin or lockfile changes. No production deployment was performed.

## 43. Known risks/limitations

- Evidence is local production Chromium. Deployed worker/Wasm/CSP loading, other desktop browsers, screen readers and novice comprehension still need release validation.
- Existing trace has no frame ID or return/exception argument. Missing locals can reflect another frame or 32-name truncation, and return can be exception unwinding. UI states these limits rather than inventing richer semantics.
- Learner code can disable Python tracing. Empty/unavailable capture has honest status; the worker is not an adversarial sandbox. Bounded capture and cooperative tracing do not replace external Stop/timeouts.
- Stopped/timed-out workers return no partial trace under the existing protocol. Replay does not recover or synthesize those events.
- Mapping deliberately rejects recognition with issues and may omit a useful relationship for unfamiliar valid Python. No concept or source is forced into a canonical form.
- A Debug inspection replaces latest runtime evidence under the unchanged Unit 7 contract, so fresh normal Run is needed for functional/attempt completion. This is an explicit preserved boundary, not a support penalty.
- Transient source/trace snapshots are not yet persisted as meaningful Debug or trace-step event records. No raw trace persistence/export was added. Later release work must preserve data minimisation.
- Value abbreviations are bounded existing strings, not a lossless object inspector. Union-of-captured-name rows describe frame observations and cannot prove every Python variable's global existence.
- Large capped traces retain linear Previous/Next navigation and fixed-pace Play. There is no index-jump or speed interface in this minimal unit.
- No live debugger, new curriculum, mastery, transfer/rematch, Reflection Gate, Supabase/authentication, AI/LLM call or other deferred feature was implemented. No product requirement was weakened.

## 44. Git working-tree status

`main` tracks `origin/main`, both at approved Unit 10 **`0110de7`**. Unit 11 consists of three modified tracked files and eight new files listed in item 1. Nothing is staged, committed or pushed for Unit 11. Canonical specification/instructions/planning/policy, authored content, dependencies and every prior test remain unchanged. `git diff --check` and individual no-index whitespace checks of all eight new files passed. No required local verification was blocked or left unrun; wider release checks in item 43 were outside this unit.

## 45. Exact proposed Unit 12

**Deterministic teaching-error explanations for the first workspace**, requiring approval: introduce versioned authored explanations for supported current Python error types, with a pure source/problem/content/latest-run freshness resolver and thin runtime presentation. Preserve the original exception and distinguish a technical error from a pedagogical misconception. Link inspection to existing Debug/Hint; do not generate repair code or infer unsupported diagnoses. Test real Python failures, stale/Undo/lifecycle evidence, fallback for unfamiliar errors, source immutability and all prior regressions. No mastery, transfer/rematch, loop curriculum, session, persistence expansion, LLM or live debugger work. Unit 12 has not begun.
