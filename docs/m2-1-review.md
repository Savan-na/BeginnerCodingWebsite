# M2.1 review: Interactive Syntax & Logic Lab

Date: 7 October 2026 (Australia/Brisbane). **Complete for review: 919 unit/integration tests and 268 production-browser tests passed. M2.1 is unstaged, uncommitted and unpushed.**

Authority: the [canonical specification](../Product_Specification_v1.0.md), [AGENTS](../AGENTS.md), initial approved policy, and the explicit product-owner M1.3 approval/M2.1 instruction. Relevant sections: 7.6, 12–16, 20–22; related acceptance criteria AC-02/04/06/15–17/27/28. This is the Lab foundation, not a claim that the complete V0.1 product/release gates are satisfied. See [architecture](architecture/m2-1-code-arrange.md) and the [timing clarification](decisions/0003-code-arrange-timing.md).

## 1. M1.3 checkpoint

Approved M1.3 was committed and pushed as **`c30806df969403384232690dad3e9f4f41134868`**, `docs: complete m1 audit and freeze interactive learning plan`. Only its seven approved documentation/specification files were included. Before M2.1 began, local `main` tracked `origin/main`, local/origin/GitHub main matched, and the working tree was clean. M1 is complete at that checkpoint.

## 2. Files created or materially changed

Created:

- `app/lab/page.tsx`: validated focused Lab route.
- `content/schema/code-arrange.ts`: versioned strict presentation schema and cross-reference validation.
- `content/interactions/code-arrange.ts`: exactly three frozen-content presentation profiles.
- `lib/contracts/code-arrange.ts`: arrangement, mapping, finding and freshness contracts.
- `lib/content/code-arrange.ts`: pure source generation, movement, independent evaluation and snapshot comparison.
- `lib/debugger/stdout-progress.ts`: validated actual Unicode stdout-prefix projection.
- `lib/interactions/practice-timer.ts`: pure monotonic count-up/Finish/bounded storage policy.
- `lib/persistence/code-arrange-store.ts`: native IndexedDB snapshot boundary and compare-and-swap.
- `features/interactions/code-arrange-session.ts`: editor-independent existing worker/replay composition.
- `features/interactions/code-arrange-lab.tsx`: keyboard-accessible cards, execution, timer and local continuity UI.
- `tests/unit/code-arrange.test.ts`: 49 dedicated unit/integration cases.
- `tests/e2e/code-arrange.spec.ts`: 17 dedicated production-browser cases.
- `docs/decisions/0003-code-arrange-timing.md`: explicit all-three timing approval and capture/local-storage interpretation.
- `docs/architecture/m2-1-code-arrange.md`: architecture, units, correlation and limits.
- `docs/m2-1-review.md`: this review.

Modified:

- `workers/execute.py`: additive trace-only real stdout offsets/version.
- `lib/contracts/runtime.ts`: optional backward-compatible stdout capture fields.
- `scripts/validate-content.ts`: validation of the three presentations.
- `app/globals.css`: scoped Lab/card/lane/table styling.
- `README.md`: approved checkpoint and current Lab/verification documentation.

Generated browser assets, reports and the visual-review screenshot are ignored artifacts, not authored application changes. No dependency, original curriculum or prior test file changed.

## 3. Content/schema contract

Exactly these existing content IDs are presented; content version, schema version and presentation version are 1:

| Activity | Identity | Cards | Depth | Real correct output |
|---|---|---:|---|---|
| A: definition before display | `micro_py_statement_order` | 2 | 0 | `7\n` |
| B: direct collection iteration | `temperature_iteration` | 3 | 0/1 | `18\n21\n19\n` |
| C: explicit accumulator | `student_marks_total` | 5 | 0/1 | `45\n` |

Profiles declare stable activity-local card IDs, one authored source line per card, initial scrambled permutation, relative order prerequisites, expected card depths, relevant canonical skills, decomposition evidence, supplied syntax, execution/timer eligibility, variables and expected stdout. Validation rejects missing identities/skills, duplicate cards, multiline card text, invalid permutations/depths/references and cyclic dependencies. Existing workspace output contracts must agree. This is a bounded authored presentation schema, not a general arbitrary-Python curriculum authoring system.

## 4. Rectangular-card UI

`/lab` contains a goal, Practice Timer, simple rectangular card stack, visible indentation lanes, execution panel and Finish task. No jigsaw shapes, character, video or solution animation. Source is inspectable in a collapsed disclosure. A production-browser screenshot was visually inspected for actual card containment, current-block highlight, variable table and adjacent output.

## 5. Vertical ordering

Move up/down swaps adjacent cards while retaining each card's ID, authored text and depth. Boundaries do not drop cards. Incorrect order remains editable and executable. No snap, canonical answer replacement or full-solution reveal occurs after failure.

## 6. Indentation

Indent/outdent changes only that card's depth within the profile's 0/1 bounds. A supports only zero; B/C support one body level. Horizontal offset and explicit Depth labels express containment. Arbitrary nested structures are not implemented. Wrong depth is allowed; real Python decides whether it is valid syntax or executable logic.

## 7. Keyboard/non-drag operation

Each card exposes explicit native Move up, Move down, Indent and Outdent buttons. Enter activation can reconstruct every activity. Stable keyed cards retain the control during moves; order/depth and movement status are readable without colour. No drag precision is required. Keyboard tests also operate Check, Play, replay and Finish.

## 8. Deterministic source generation

Current ordered card IDs plus depths produce ordinary Python: four spaces per depth, unchanged authored line text, newline-separated and one terminal newline. Identical arrangements produce identical source/maps. Each line has a stable card ID, one-based line number and UTF-16 start/end offsets into the exact generated string. No pseudo-language, source inference or workspace editor mutation occurs.

## 9. Play architecture

`CodeArrangeSession` is outside React/Monaco. First Play creates an immutable current arrangement capture and requests trace-mode execution through the existing worker client. Once a current trace exists, Play resumes that capture. Wrong evaluator findings do not disable execution. Pending/current snapshots and returned source/run/mode/status must correlate before attaching a result.

## 10. Pyodide reuse

The existing dedicated Pyodide Web Worker executes real generated Python locally. No server-side student-code execution or UI-produced values. Existing initialization deadline, request/run identity, real worker termination/recreation, runtime/source/output/trace/value limits and stale-callback guards remain in force. Lab Stop uses the existing runtime boundary and does not finish the task.

## 11. Trace reuse

The existing `TraceReplayController` owns replay. There is no second debugger. Actual repeated loop events show real iterations and bounded locals; pre-line semantics, event ordering and value serialization are unchanged. Capped captures are labelled. No breakpoints, live stepping, watches or call-stack controls are added.

## 12. Block/source/trace correlation

Snapshots include exact cards/source, content identity/version, presentation version, `code-arrange-v1` and arrangement revision. A current trace/error line maps through the generated structural line map, never displayed text matching. Uncorrelated/unmapped locations get no highlight. Every rearrangement invalidates replay and pending execution, even when later moves restore identical text; a fresh unique Run is required.

## 13. Real stdout extension

Trace results add optional `stdoutCaptureVersion: 1`. Each actual trace event records `stdoutCodePointEnd`, the Unicode-code-point length of stdout actually retained at that boundary. The result stores final bounded stdout once. Replay validates every offset as integer, monotonic and within actual captured stdout before returning its prefix. Stderr is never included in stdout progress. Missing/invalid metadata yields unavailable progress.

Normal Run has no capture version/events and retains existing stdout semantics. Output byte caps and pre-line locals/event order remain unchanged. No stdout is predicted from print text. Unicode, partial output caps, stderr separation and legacy traces have dedicated tests.

## 14. Replay controls

Play automatically advances recorded events under normal motion. Pause freezes replay only. Previous/Next move one event; Restart returns to the first position without another worker execution. Reduced motion starts a newly captured trace paused; explicit Play still works. Tests assert one run while navigating the same capture. Python Stop remains a distinct active-worker control.

## 15. Variable-state UI

A concise table shows authored relevant variables using real captured displays. Missing variables read “Not created yet”; actual `None` reads `None`, with no serialization kind/debug metadata. The panel states that line events are before execution. Correct C update visits show prior totals `0`, `12`, `27`; the final real result is `45`.

## 16. Stdout/error UI

Output is adjacent to execution. Replay shows only stdout justified at its current captured boundary, including backward navigation. No capture gives a calm placeholder; unsupported progress is explicitly unavailable. Syntax/no-trace results can show labelled final recorded output. Raw current Python errors remain visible; applicable teaching prose is reused from the existing authored registry.

## 17. Syntax/indentation errors

The outdented B body produces actual `IndentationError`, safely highlights its card and uses the authored SyntaxError explanation. Wrong depth remains unchanged; the learner can indent and Play again successfully. No silent correction, answer reveal or syntax-validity gating.

## 18. Logically wrong executable arrangements

C's final print inside the loop is valid Python and produces actual `12\n27\n45\n`. Replay shows real per-iteration prefixes. Separate indentation feedback fails while order passes. A's original wrong order produces real NameError rather than forcing a solution.

## 19. Accumulator-reset teaching case

Moving zero initialization inside C's loop runs actual Python and prints `18\n`. The real pre-update events repeatedly capture total `0`. Moving initialization outside restores real totals and final output `45\n`. Native integration and production Pyodide browser tests cover this; no misconception animation or invented variable progression.

## 20. Indentation teaching case

Tests distinguish required indented loop output from an outdented invalid body, and final output outside a loop from an executable inside-loop output. Visible depth/current-card labels connect containment to actual repetition/error. Indentation is not treated as cosmetic formatting.

## 21. Practice Timer

All three presentations have the explicitly approved count-up timer, superseding the earlier plan's legacy-micro-only eligibility restriction without rewriting legacy flags. On activity activation it starts at `00:00`; `performance.now()` elapsed calculation avoids interval-count drift. Intervals only refresh display. No countdown, deadline, submission or automatic task timeout. Long durations display hours; bounded persistence does not stop the live timer.

## 22. Finish lifecycle

Explicit Finish task freezes elapsed time, preserves cards and an available current result/replay, and clearly labels finished state without claiming correctness. Finish can occur with wrong, unrun or failed arrangements. It pauses replay and terminates an active worker when necessary; Python Stop alone never finishes. Finished arrangement controls are disabled. Revisiting a finished activity retains frozen time; after reload raw execution is unavailable until a future explicitly authorised lifecycle permits a fresh attempt.

## 23. Timing evidence

`practice-count-up-v1` persists only bounded elapsed/finished metadata in the latest snapshot, with a one-year storage ceiling and honest saturation flag. No tick logs, speed score, ranking, penalty, correctness/classification/mastery dependency. Replay Pause does not stop practice time; browser tests verify an hour does not auto-submit and Finish freezes time.

## 24. Syntax Recall versus Logic Construction

Profiles declare `syntaxSupplied: true`; findings explicitly return `not-assessed-syntax-supplied`. The task exercises order/decomposition, containment and execution inspection. It does not award independent syntax writing, mastery, transfer or workspace attempt classification. No existing assistance policy is changed.

## 25. Order evaluation

Pure dependency checks answer whether every authored prerequisite pair is ordered correctly. Independent collection/zero setup may exchange order. Feedback asks which values must exist first without revealing the correct permutation. All four combinations of order/indentation results are tested.

## 26. Indentation evaluation

A separate pure finding compares each card's current depth with its authored role. Feedback asks which actions repeat and which occur outside the loop. It does not merge with order into one overall score and never blocks Play.

## 27. Persistence

Latest strict records contain schema/content/presentation versions, content ID, CAS revision, card positions and bounded timing. Keys `lab:<contentId>:presentation1` share the existing product `attempts` store, isolating interpretation while preserving product-wide deletion. Debounced saves coalesce current snapshots, not histories; Play/Finish and lifecycle boundaries request a save. Pending feedback begins immediately and confirms only current captured state. Two-tab conflicts require reload and do not blindly overwrite. Reload restores exact arrangement/finished state, resumes unfinished saved elapsed time without counting absence, and requires fresh execution. Storage failure leaves honest visit-only continuity.

## 28. Privacy/events

No drag coordinates, per-move/per-key histories, per-second telemetry, raw traces or generated source are stored as Lab records. No server, cloud, account or LLM boundary is introduced. Existing product-wide deletion clears Lab too, covered by an actual IndexedDB browser flow. Legacy workspace export reports Lab records as omitted unsupported records; no dedicated Lab export is added or falsely claimed.

## 29. Accessibility

Native controls, visible focus, readable card order/depth, textual current-execution status and keyboard completion are exercised. Timer seconds are not in a live region. Movement/explicit replay/Finish announcements are polite and reduced motion prevents automatic initial replay. Production UI was visually inspected at desktop width. These checks do not constitute formal screen-reader, cross-browser or full release accessibility certification.

## 30. Dedicated unit/integration tests

**49 passed** in `tests/unit/code-arrange.test.ts`. Pure model/schema/mapping/freshness/evaluation/timer/storage-contract cases; actual native CPython execution of the current shared harness for real output/trace/Unicode/error/cap evidence; worker-port adapter tests for identity, termination/deadline/replay and stale callbacks. Native integration is not claimed as Pyodide; browser tests provide real Pyodide evidence.

## 31. Complete unit/integration suite

**919/919 passed across 22 files**: 49 new and all 870 prior tests. Typecheck passed; lint passed with zero warnings; content validation passed for the unchanged 17 skills, nine workspaces, 20 micros and three transfers plus three new presentations. No prior test was edited.

## 32. Dedicated production-browser tests

**17/17 passed, 2.7 minutes, exit code 0.** Covers A/B/C keyboard/source/real traces; variable/output progress; wrong print/reset/order/indentation; authored errors/retry; normal and reduced motion; stale/loading captures; timer/Finish/Stop/recreation; finished/unfinished restoration; CAS conflict; Unicode/stderr/None/output caps and ordinary Run; product-wide local deletion. A separate focused three-test run for conflict/stdout/deletion passed in 27.7 seconds.

Earlier interrupted/failing development runs are not final evidence. They exposed a genuine manual-Play/reduced-motion conflict and stale Saved feedback; both were corrected with narrower safeguards. The simulated-clock test was corrected to install before activity mounting; no timer requirement changed. All final totals refer to completed reruns only.

## 33. Complete production-browser suite

**268/268 passed, 12.9 minutes, exit code 0**, in a complete uninterrupted `npm run test:e2e` run against the production build: 17 M2.1 tests plus all 251 prior tests. No tests skipped or weakened. Both existing 60-second initialization failure/retry paths completed successfully; partial or earlier failed development runs are not counted.

## 34. Prior regressions

**251/251 prior browser tests passed unchanged**: all Phase 1 tests (13), Unit 1–13 regressions, M1.1 and M1.2. This includes real Monaco editing, Tree-sitter partial parsing, dedicated-worker Run/Stop/recreation, stale messages, initialization timeout/retry, trace/output/runtime caps, mappings/Hint preservation, semantic uncertainty, safe planning/application/exact undo, independent assessment/assistance, IndexedDB lifecycle and accessibility controls. All 870 prior units passed unchanged. Normal workspace UI/source, recognition/planning/application/undo, assessment/assistance, local lifecycle and authored curriculum have not been edited for Lab.

## 35. Production build

**Passed, exit code 0.** Local worker/Wasm/Monaco assets prepared successfully; Next.js webpack production build completed TypeScript, static generation and build traces. `/lab` adds one route; all existing routes remain. Fourteen static pages were generated, including the not-found page. No dependency pins changed.

## 36. Whitespace/scope audit

**Passed.** `git diff --check` and a whitespace scan of all 15 new files passed. An incidental README CRLF conversion was corrected, leaving only the intended documentation edits. Diff/scope checks confirm canonical specification, AGENTS, initial policy, approved M1 planning/inventory, original curriculum, dependency pins and all prior tests remain unchanged relative to M1.3. Only the 20 files listed above changed; no hidden application regeneration, new curriculum, telemetry, Session/mastery/cloud work or prior-test edits. The Git index is empty.

## 37. Known limits

- Exactly three supplied-line activities, depth 0/1; no arbitrary Python/nested curriculum or authored editing UI.
- Recorded replay is bounded and post-execution, not live Python stepping; output after the trace cap cannot be assigned to earlier events.
- Fresh capture is required after moves/restoration/reload. Finished reload restores state/time but not raw trace or an editable new attempt; that later lifecycle is not implemented.
- One latest local snapshot, no cloud backup; abrupt shutdown can lose pending edits. Elapsed absence is excluded. Conflicts require reload, not merge.
- The Lab selector starts on A after a full reload; selecting B/C restores that activity's saved state. Selected navigation is not a persisted Session.
- Legacy workspace export labels and omits Lab records. Dedicated Lab export is deferred; product-wide deletion is preserved.
- Schema validates these bounded declarations/references, not arbitrary new curriculum syntax. Successful arrangement is not independent syntax recall, mastery or transfer.
- Chromium/local production verification and desktop visual review do not prove deployed worker headers, additional browsers, assistive-technology certification or novice learning outcomes.
- No additional dependencies, telemetry, LLM calls, server Python, mascots, speed ranking or excluded curriculum feature.

## 38. Git state

`main` tracks `origin/main`; both remain at approved M1.3 checkpoint `c30806df969403384232690dad3e9f4f41134868`. Working tree: **five modified tracked files and 15 new files**, exactly the list in Section 2. Index empty; no M2.1 commit or push. No M2.1 commit or push is authorised before review approval.

## 39. Stop boundary

M2.2, full Session planner, mastery/evidence aggregation, cloud/account persistence, final Welcome/Session/Summary flow, Focus Mode and mascot/video work have **not begun**. M2.1 is complete for review and work is stopped. No next implementation batch is started or implied by this report.
