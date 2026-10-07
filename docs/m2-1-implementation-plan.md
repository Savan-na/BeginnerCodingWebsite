# M2.1 — Interactive Syntax & Logic Lab

Date: 7 October 2026. **Approved product behaviour; proposed engineering units frozen for M1.3 review. Not implementation authorization.** This is the FIRST M2 batch after M1.3 approval; it precedes Focus Mode and optional refinements. No M1.4 exists.

Read the [canonical specification](../Product_Specification_v1.0.md), [initial policy](decisions/0001-v01-implementation-policy.md), [approved interaction decision](decisions/0002-practice-timer-and-m21-priority.md) and [M1 audit](m1-3-review.md). Requirements: P1/P3/P6/P7/P10, Sections 7.2/7.4/7.6, 12.2–12.7, 13–16, 20.3/21/22; AC-02/04/06/15–17/27/28. Session assembly and mastery remain later M2 work.

## First connected slice and existing examples

Build one Code Arrange path end to end before extending its presentation:

scrambled authored cards → order/indent controls → exact Python source → real worker trace → current card/variables/stdout → inspect and revise.

| Example | Existing identity | Supplied lines and demand |
|---|---|---|
| A: order only | `micro_py_statement_order` | `score = 7`, `print(score)`; both depth zero. Reuse its definition-before-use answer dependency. |
| B: loop structure | `temperature_iteration` | Fixed readings `[18, 21, 19]`, direct `for`, body print; one indentation level, stdout three ordered lines. |
| C: accumulator | `student_marks_total` / `micro_loop_reasoning_order` | Fixed marks `[12, 15, 18]`, zero total, direct `for`, indented `total = total + mark`, final `print(total)` outside; stdout `45`. |

Reuse exact frozen datasets/meaning; the teacher's `[5, 7, 3]` illustration is not a new curriculum fixture. B/C are Lab presentations of existing identities, not extra substantial workspaces in an assembled standard session. They do not replace Monaco or write to the learner's workspace attempt. No new workspace/micro IDs, prompt variants, families or topics; a versioned presentation profile references the existing identity. Any profile affecting stored interpretation is versioned independently and pinned in Lab evidence.

Providing all code lines is intentional syntax support. Measure order and indentation separately; do not award syntax-recall or independent coding evidence from supplied lines. Keep the existing functional/concept and assistance policies intact. Lab observations are distinct from workspace attempts and applied Next Step history.

## 1. Typed presentation and pure arrangement core

Infrastructure unit first. Suggested boundaries: declarative profiles under `content/interactions/`, shared Lab contracts under `lib/contracts/`, pure assembly/validation under `lib/content/`, and an adapter under `features/interactions/`. No React, Monaco, worker or persistence import in the pure core.

Each profile pins source identity/content version, presentation schema/policy, card ID/text, initial order/depth, allowed indentation depths, order dependencies, required depth roles, fixed execution contract and supplied-code scaffold. Every required line is present exactly once: no distractor invention, omission or answer generation. Preserve ordinary Python line text; cards contain no mandatory comments or jigsaw tokens.

Assembly is deterministic: one current card per source line, four spaces per depth, newline-separated with one terminal newline. Produce exact source plus a one-based line↔card map. Preserve card identity across moves. Freeze order-only depth zero and loop profiles depth zero/one; do not add nested-loop curriculum. Initial arrays are authored scrambled permutations; no unrecorded randomness. The accumulator accepts either order of independent collection/zero setup; evaluate dependencies rather than one exact canonical permutation.

Reject invalid profile references/duplicate card IDs/excluded syntax/invalid initial permutations, not every incorrect learner arrangement. Bound card count/depth; allowing a body at zero or print at depth one is part of experimentation. A malformed Python arrangement is a legitimate state that can be run, not a validation crash.

Tests: content/schema/cross-reference rejection, stable IDs, initial scramble, alternative valid setup order, deterministic assembly/map, exact source per arrangement, order/depth findings kept separate, no original content mutation.

## 2. Rectangular Code Arrange controls

Product unit depends on 1. Show a clean vertical stack, rectangular cards, visible indentation lanes and optional drop gaps. Every card exposes **Move up**, **Move down**, **Indent**, **Outdent**. Provide semantic names including the card text and current position/depth, visible focus and movement announcements. Keep focus on the moved card/control; end-position/depth limits are explicit. Keyboard users can complete every arrangement without precise dragging. Optional drag must share the same state transitions.

Do not snap to the answer, disable moves merely because the arrangement would be wrong, reveal the solution after one error, or require a perfect move sequence. Check/inspect feedback names the violated dependency or block meaning and allows revision. No mascot/video dependency, score or decorative game mechanics. Reduced motion retains all controls and state.

Tests: keyboard moves/indent/outdent, boundaries, retained focus, non-colour labels, accessible status, reduced motion, invalid-but-editable arrangements, no auto-solution after errors, card/source stability. Validate three example presentations with no extra content.

## 3. Real Play and existing trace replay

Runtime adapter unit depends on 1 and 2. Capture immutable arrangement revision, exact source, source identity/content/presentation versions, line/card map and unique run ID. Execute in trace mode through the existing worker client. Loading/error/Stop remain honest. Stop means worker termination, never timer/task completion. Keep external runtime/time/output/source/trace/value caps, initialization failure/retry and clean worker recreation.

Reuse the current trace controller, pre-line explanation, bounded value serialization and stale source/revision/run protections; no second debugger. A trace line highlights only its safely mapped card and displays the corresponding source line and captured relevant variables. Header/body visits repeat naturally across actual iterations. An assignment's result is visible only at a later real event that captured it, not invented as that assignment's pre-line value. Distinguish absent from None, exception/return events and capped/unavailable replay.

Controls: **Play**, **Pause**, **Previous**, **Next**, **Restart replay** (rewinds the same recorded trace, not a new Run). A current trace replays; without one, Play captures a real execution first. Rearranging immediately stops replay and invalidates capture/map, even if source later becomes identical. Retry captures a new worker run. Late capture/events cannot overwrite a newer arrangement. Reduced motion starts paused; manual replay stays available.

**Known implementation dependency:** current `TraceEvent` contains event/line/locals, and `ExecutionResult` contains terminal stdout; there is no per-event stdout position. M2.1 must add backward-compatible versioned capture metadata for genuine stdout changes before displaying them during replay. Proposed bounded contract: each actual event records the current stdout prefix length in Unicode code points; the result carries the existing bounded actual stdout once. The replay shows that prefix only at the captured event, with full terminal output after completion. Validate offsets, Unicode, event order, truncation and overall payload bounds. Legacy traces without offsets show final output explicitly as final, never fabricated intermediate output. Version capture/replay contracts and test old consumers before integration. Do not infer stdout by executing print text in the UI or animate a fictional total progression.

Invalid source: show real SyntaxError/IndentationError and safely map its line to a card; keep rearrangement/retry available even when no trace exists. Valid logical mistakes run and show real state/output plus separate arrangement/objective feedback. Errors do not auto-reveal the answer. Unmapped errors are explicitly unlocated, not guessed. Supplied source never edits Monaco or changes workspace snapshots.

Tests: real Pyodide output and syntax/indentation errors; repeated loop card visits; actual accumulator pre/post progression; output at captured positions including Unicode; line/card mapping; stale captures after moves and restore; initialization retry; infinite-loop responsiveness/Stop/restart; bounded trace/output; keyboard replay and reduced motion. Run all affected runtime/replay regressions unchanged.

## 4. Practice Timer and safe legacy compatibility

Timing unit follows the learning mechanism above. Keep a pure timer policy separate from React, worker deadlines and assessment. Timer is an optional mode only on the seven already-eligible short interactions after untimed practice. Code Arrange examples are not automatically timer-eligible: the existing Sequence and substantial-source items remain ineligible unless separately approved. Do not broaden flags or apply timing to the main workspace.

Create a versioned adapter mapping `timedPulseEligible`→Practice Timer eligibility and `pulseRequiresPriorUntimedPractice`→prior untimed practice requirement. Preserve old content versions/IDs, validate absent/conflicting fields and reject countdown/timeout modes. New normalized contracts use explicit count-up semantics. Do not rewrite historical attempts, feedback or persisted evidence. There is no existing countdown UI to retain. Old internal names remain compatibility only until safely migrated.

On entering the optional mode, show **00:00** and count elapsed time up using a monotonic clock; display minutes/seconds and retain hours honestly for long durations. Do not drift by adding one second per UI tick. The task has no learner deadline. **Finish task** freezes elapsed time by explicit learner action; it does not press Python Stop, automatically run code, reveal answers or submit because of elapsed time. Normal Check/review/retry remains explicit. A task with no answer remains honestly unanswered. Completion is controlled by learner action/answer policy, never speed. Untimed practice remains available.

Elapsed time is excluded from correctness, functional/concept results, assistance counts, completion classification and mastery transitions. No comparison/speed rank/too-slow message. Keep feedback calm. Timer updates must not announce every second to a screen reader; announce mode and explicit finish with frozen elapsed text. Changing interaction identity disposes the timer; no accidental carry-over or hidden background submit.

If research metadata is needed, record a single bounded elapsed observation at explicit finish with identity/version, timing policy and finish reason, not tick/keystroke/drag histories. Proposed storage ceiling is a documented numeric bound with saturation flag; it limits payload, never ends the task or reduces the visible elapsed time. Store no extra learner source or raw trace in telemetry. Keep transient timer state until a separately approved retention/persistence contract exists; do not add Supabase or silently restore a wall-clock timer after reload.

Tests: zero start, count-up, long duration/background rendering accuracy, no deadline/auto-submit, exact freeze, repeat finish/id changes/disposal, keyboard finish, untimed eligibility gate, schema adapter/conflict rejection, identical verdicts/classification with different elapsed times, bounded single metadata record and no per-tick logs. Browser tests verify the task remains actionable beyond arbitrary elapsed duration and that Finish task and Python Stop have distinct effects.

## 5. Integration and acceptance gate

Integrate profiles into the existing interaction architecture, not a new curriculum engine. A focused Lab inspection surface is enough to verify the mechanism; Welcome/session routing, seeded session planning, adaptive scaffold/skill evidence, summaries and account/cloud persistence are separate batches. Do not polish working lower-priority forms first.

Demonstrate A sequence, B order plus one loop indentation level, C independent setup plus repeated update/final output; incorrect order, body depth and final-print depth must remain tryable. Demonstrate actual repeated trace events and stdout changes; verify edit/restore invalidates replay. Demonstrate a previously-practised eligible Quick Select with optional count-up timer and explicit finish, without a score/classification change.

Before review: typecheck, lint, content validation, dedicated pure Lab/adapter/timer/trace tests, complete unit/integration suite, real production-browser Lab/timer tests, all prior regressions affected by shared contracts plus the complete production suite, production build, scope/whitespace audit and keyboard/reduced-motion verification. Report actual results, not planned counts. Do not weaken old tests to accommodate Lab behaviour; surface any approved-contract conflict for review.

Stop for review before committing/pushing M2.1 or beginning another M2 batch. M1.3 does not implement any part of this plan. Deployment, novice explanation/transfer study and complete accessibility/privacy/release gates remain required for V0.1.
