# Phase 2 Unit 12 review: Deterministic Authored Teaching-Error Explanations

Review date: 6 October 2026, Australia/Brisbane.

**Unit 12 is complete for review:** all 621 unit tests and all 146 production-browser tests passed. Type checking, lint, content validation, the final production build and whitespace checks passed. Unit 12 is uncommitted and unpushed. Unit 13 has not begun.

Approved Unit 11 was committed and pushed as **`7e1d24f7eb34e47be73b40328851954498922724`**, `feat: add bounded real execution trace replay`. Local `main`, its `origin/main` upstream and GitHub `main` matched, with a clean working tree before Unit 12. Canonical specification, AGENTS, implementation plan and approved initial policy were verified unchanged.

Scope: technical explanations on `/problem/add-two-numbers`, with normal Run as current teaching authority. Specification Sections 8.9, 9–10, 12.6, 19.4–19.5, 20.3, 21 and 22.3; AC-15–18 and AC-27–29 within this first workspace. No general misconception diagnosis, automatic repair, persistence expansion, curriculum, assessment/assistance policy changes or LLM dependency. This is not full V0.1 release acceptance.

## 1. Files created or materially changed

Created:

- `content/schema/teaching-error.ts`: strict versioned explanation-registry schema and validation.
- `content/python/teaching-errors.ts`: five authored technical explanations.
- `lib/contracts/teaching-error.ts`: result, evidence, identity and location contracts.
- `lib/teaching-errors/explain.ts`: pure lookup, evidence validation and freshness guard.
- `features/teaching-errors/session.ts`: transient editor-independent run/source coordination.
- `features/teaching-errors/teaching-error-panel.tsx`: learner explanation and explicit existing help/inspection actions.
- `features/teaching-errors/raw-error-report.tsx`: accessible original report with safe malformed-field rendering.
- `features/teaching-errors/error-decoration.ts`: independent non-mutating Monaco overlay.
- `tests/unit/teaching-error-content.test.ts`: 21 authored-validation tests.
- `tests/unit/teaching-errors.test.ts`: 108 policy/coordinator tests.
- `tests/unit/teaching-error-ui.test.ts`: 23 actual React-rendering tests.
- `tests/e2e/teaching-errors.spec.ts`: 22 real production-browser tests.
- `docs/architecture/unit-12-teaching-errors.md`: correlation, authority, presentation and runtime-location decisions.
- `docs/phase-2-unit-12-review.md`: this review.

Modified:

- `features/code-editor/code-workspace.tsx`: compose teaching session, renderer, actions and decoration with existing runtime/source events.
- `app/globals.css`: error overlay and restrained panel styles.
- `scripts/validate-content.ts`: validate the new registry alongside unchanged content.
- `workers/execute.py`: narrow correction to actual learner-source error-line provenance, explained in item 14.
- `README.md`: approved checkpoint, authorised scope and usage documentation.

All prior tests, authored problem/planning/assessment content, recognisers, selector/planner/application/undo, replay controller, assessment/evidence and persistence policies remain unchanged. Root authoritative documents and package/lockfile pins remain unchanged. Generated assets and test artifacts are ignored, not added to Git.

## 2. Teaching-error architecture

Existing real worker result → pure structured-error policy → transient run/source coordinator → thin React panel and separate Monaco decoration. The policy imports neither React nor Monaco and cannot execute code, repair source, reveal a Hint, write storage or grade a learner. `CodeWorkspace` is composition rather than the location of teaching rules. See [architecture](architecture/unit-12-teaching-errors.md).

## 3. Teaching-result contract

Policy **`authored-python-error-v1`** returns one typed result with status **explained**, **unsupported**, **unavailable** or **stale**. Fields include exact current/evidence snapshots; workspace, attempt, problem and content identity; source revision; run ID/epoch; execution mode/status; original exception type/message/error; registry ID/content version and authored explanation ID; paragraph/reason; validated location; optional existing Hint/Debug references; literal `codeRevealing: false`. No generated Python, edit plan or automatic callback is returned.

## 4. Authored explanation registry

Registry **`python_foundations_teaching_errors`**, schema **1**, content version **1**. IDs/types:

| Authored ID | Exception | Existing optional help |
|---|---|---|
| `python_error_name` | NameError | Variables Hint; Debug |
| `python_error_syntax` | SyntaxError | Tools Hint; no Debug promise |
| `python_error_type` | TypeError | Tools Hint; Debug |
| `python_error_zero_division` | ZeroDivisionError | Debug |
| `python_error_index` | IndexError | Debug |

Strict validation rejects missing/duplicate class inventory or IDs, invalid IDs, extra fields, invalid versions, empty/multiline/oversized paragraphs, incompatible Hint categories, code-revealing entries and SyntaxError Debug availability. Division/index entries omit Hint because this problem's existing tools help does not teach those operations. No invented replacement help.

## 5. Runtime/source correlation

Require exact source, monotonic in-memory source revision, workspace ID, attempt ID, problem ID/content version, current latest run ID/runtime epoch and normal Run mode. Capture happens before loading; only the captured run can install its terminal failure. Identity and exact source are checked again against the actual Monaco model before activating an action. Same text with a later revision is not the same authority.

## 6. Raw-error preservation

Original exception class, original message and complete existing bounded traceback remain visible beside the paragraph. React escapes text; it does not rewrite Python's report. Stale raw reports are explicitly labelled earlier evidence. Usable string fields remain readable if another transport field is malformed; malformed non-string fields show an explicit unavailable notice instead of crashing React. Existing worker message/traceback bounds are unchanged.

## 7. NameError behaviour

Explain that Python attempted to use an undefined name, and suggest checking creation/order/spelling consistency. Do not guess the intended identifier, assert a typo, insert an assignment or diagnose a variable misconception. The real `print(total)` failure preserves Python's actual report and learner source.

## 8. SyntaxError behaviour

Explain incomplete/invalid Python structure; suggest inspecting the reported line and nearby brackets/operators/assignments/punctuation. No inferred missing token or automatic Unit 4 repair. No Debug action promising replay for code that cannot compile. A real unfinished assignment and the separate explicit-repair/Undo browser scenario verify this boundary.

## 9. TypeError behaviour

Explain incompatible operation/function value types or arguments. The actual Python type details remain visible in the original message; no type-system misconception is attached. Real integer-plus-string execution verifies the explanation and source preservation.

## 10. ZeroDivisionError behaviour

Explain attempted division by zero and suggest inspecting calculation values. No invented domain cause or guessed fix. The real worker fixture uses a zero denominator. Existing Debug can inspect execution; no unrelated authored Hint is offered.

## 11. IndexError behaviour

Explain an attempted collection position outside its available range. No automatic **off-by-one** label or misconception evidence. The real list-position fixture verifies the generic technical explanation, actual line and original source. No unrelated Hint is offered.

## 12. Unsupported-error behaviour

A current structured unfamiliar exception keeps its raw report and returns **unsupported** with: “Python reported this error, but this version does not yet have an authored teaching explanation for it.” No generated diagnosis or automatic help. Real ValueError and pure custom/Unicode-class tests verify exact preservation and deterministic fallback.

## 13. Malformed-evidence behaviour

Missing/malformed error fields, broken run/source/status correlation and missing/invalid authored registry return **unavailable**, with no guessed explanation/action. Valid error details can still be retained when content is unavailable. Message/traceback validation counts Unicode code points to match Python slicing, rather than incorrectly rejecting astral characters by UTF-16 length. Raw-renderer tests verify malformed objects cannot crash the UI. Console strings alone cannot establish an exception.

## 14. Source-line correlation/highlighting

Only positive safe integers in the exact current source, on a non-blank line, produce a line label and independent whole-line decoration. Null/out-of-range/invalid locations retain a readable unsupported/unavailable location and no highlight. Model/source identity is checked before showing; model changes clear synchronously.

A genuine harness defect was corrected: arbitrary exception `lineno` could refer to another file. Compiler SyntaxError line data is trusted only with `<student>` origin; otherwise the final actual `<student>` traceback frame identifies the learner line. Original message/traceback, protocol, tracing and quotas are unchanged. A real manually raised SyntaxError mentioning `other.py` line 1 now maps to its actual learner raise on line 2. Existing runtime tests were not changed.

## 15. Stale-error lifecycle

Every manual/Next Step/Undo/Reset model change increments revision and removes current teaching actions and highlight. An actual earlier normal-Run error receives a stale notice asking for fresh Run. Restoring identical text cannot revive it. Earlier successful/loading/trace execution does not manufacture a stale Python error.

## 16. Newer-Run supersession

New Run clears earlier teaching state before loading. New success leaves no current error; new TypeError replaces earlier NameError rather than merging history. Pending/current run identity, monotonic epoch and terminal-state checks reject superseded, duplicate and late callbacks. Stop/timeout/initialization failures without structured Python evidence remain unavailable.

## 17. NameError/Next Step separation

Explanation lookup never imports or invokes the Step Engine. `print(total)` receives technical help without inserting `total = ...`. Only a separate Next Step request can use the approved current Unit 2→5 pipeline. Existing selection priority, safe planning, source preservation and assistance events remain unchanged.

## 18. SyntaxError/repair separation

Viewing/closing help is not repair consent. Next Step can independently propose a constrained repair; only explicit Accept repair may modify source. The real browser case checks source before acceptance, teaching staleness afterward and exact Undo without error-authority revival.

## 19. Hint integration

Open relevant Hint is optional and learner-triggered. A current eligible action calls the existing problem Hint reveal path, retaining authored ID/category/strength/band/code-revealing metadata and attempt identity. NameError uses existing variables help, SyntaxError/TypeError tools help. No shadow content, automatic reveal or unrelated division/index Hint. The real Hint test verifies one recorded non-code-revealing reveal and unchanged assessment/source.

## 20. Debug integration

Inspect with Debug is optional and calls the existing real trace execution. It does not auto-run, instantiate another debugger or mutate source. A trace-mode error stays Unit 11 execution evidence, not normal-Run teaching authority. Debug clears teaching state and retains the approved Unit 7 boundary: use fresh normal Run for current functional success. Real worker counting verifies precisely one additional requested execution.

## 21. Assessment separation

Unit 7 is unchanged. The same semantic/runtime evidence produces the same distinct functional/concept findings whether the explanation is open or closed. A structurally complete stored-result program followed by a failing undefined-name print remains functional FAIL/concept PASS. Technical error help cannot collapse the verdicts or invent an assessment result.

## 22. Assistance-classification separation

Viewing an explanation creates no code-revealing request or Hint/Next Step event. Closing/opening details and highlighting cannot downgrade Independent assistance evidence. An explicitly chosen existing Hint retains its original policy. Fresh successful normal Run after explanation-only use can still yield Independent with zero code-revealing requests. Unit 8 and thresholds were not changed.

## 23. Misconception boundary

No misconception engine, observation, mastery state or remediation rule was added. NameError, TypeError and IndexError remain technical classes, not claims about learner understanding. There is no off-by-one inference, general typo correction, automatic repair, Reflection Gate or LLM fallback.

## 24. Reload/local-persistence boundary

Teaching state, original runtime errors and decorations stay transient. Existing IndexedDB/local export contracts are untouched. Reload restores compatible exact source/assistance history but starts without raw current runtime report or teaching authority; fresh Run is required. A real export test verifies no new explanation/raw traceback history enters the JSON.

## 25. Reset/new-attempt/delete/conflict lifecycle

Reset invalidates via source revision and preserves existing exact Undo/history rules. Start new attempt and confirmed local deletion remount clean sessions. Confirmed conflict reload remounts even when restored text and attempt ID are identical. Real lifecycle/two-tab tests check absent old teaching/error authority. Existing cancellation, archive/export/storage-failure behavior remains governed by Unit 10.

## 26. Source-preservation guarantee

Policy/coordinator/renderer have no edit port. The Monaco adapter creates/clears only decorations, without source, comment, formatting, selection or undo writes. Exact Monaco equality is verified before/after explanation display, native details toggling, highlights, learner Hint and Debug actions. Source changes in lifecycle/repair fixtures are deliberate approved learner actions, never generated by Unit 12.

## 27. Accessibility behaviour

Original error is a named readable region on the learner route; infrastructure alert remains compatible. Explanation uses normal text, native details and focusable buttons with disabled busy state. Error type/line/status text works independently of colour. A short polite announcement identifies a new error without repeating the full traceback. Keyboard details, Tab progression, explicit Hint activation and focused controls are browser-tested. No focus trap; actual screen-reader usability remains a release check.

## 28. Unit 12 tests

**152 passed**: 21 registry validation, 108 policy/coordinator and 23 React-rendering tests. Dedicated agent runs and the final complete suite completed successfully. Coverage includes deterministic raw/authored lookup, malformed/bounded/Unicode fields, every correlation dimension, late callbacks/epochs, identical-text non-revival, safe locations, optional actions, Debug boundary, source/input preservation and unchanged assessment/classification.

## 29. Complete unit/integration results

**621 passed across 16 files**, exit code 0: all 469 prior tests unchanged plus 152 new tests. Final type checking and lint passed, zero warnings. Content validation passed: one authored problem, one planning profile, one assessment profile, two assessment expectation fixtures, one synthetic fixture and one five-explanation teaching registry. Session inventory remains deferred. No required check was skipped.

## 30. Unit 12 production-browser tests

The focused run completed with **22 passed**, exit code 0, **4.1 minutes**. It uses production Monaco and actual Pyodide dedicated-worker results, observed without replacing executions/errors. Coverage: all five classes/raw/explanation/line/source, real foreign-file line provenance, unsupported exception, edits/native Undo, explicit repair/Undo, success/error replacement, existing Hint metadata/Debug, independent assessment/assistance, reload/export, Reset/Undo, new/delete, real two-tab conflict, keyboard/announcement, stderr false positive and infinite-loop Stop/clean recovery. The panel screenshot was visually inspected.

The complete final production-browser suite finished with **146 passed, no failures/skips**, exit code **0**, in **22.2 minutes**: all 22 Unit 12 cases passed again on the final build, alongside all 124 unchanged regressions. The final panel screenshot was visually inspected. No required browser check was blocked or left unrun.

## 31–42. Browser regressions

All **124 prior browser tests passed unchanged** in the completed final production suite. No legacy assertion, selector, timeout or product/runtime requirement was weakened or changed.

| Item | Regression group | Tests | Final result |
|---|---|---:|---|
| 31 | Unit 11 trace replay | 18 | Passed unchanged |
| 32 | Unit 10 local lifecycle | 18 | Passed unchanged |
| 33 | Unit 9 local continuity | 19 | Passed unchanged |
| 34 | Unit 8 classification | 12 | Passed unchanged |
| 35 | Unit 7 assessment | 12 | Passed unchanged |
| 36 | Unit 6 Next Step flow | 8 | Passed unchanged |
| 37 | Unit 5 application/undo | 7 | Passed unchanged |
| 38 | Unit 4 planner | 4 | Passed unchanged |
| 39 | Unit 3 selector | 3 | Passed unchanged |
| 40 | Unit 2 recognition | 5 | Passed unchanged |
| 41 | Unit 1 mappings/Hint | 5 | Passed unchanged |
| 42 | Phase 1 infrastructure | 13 | Passed unchanged |

## 43. Production build

**Passed**, exit code 0, final Next.js 16.3.8 webpack production build. The same three static routes remain `/`, `/_not-found` and `/problem/add-two-numbers`. Local Monaco, parser/Python Wasm and worker assets were prepared. Dependencies/lockfile pins remain unchanged. No deployment was performed.

## 44. Known risks/limitations

- Evidence is local production Chromium, not deployed Vercel/browser/CSP, other desktop browsers, screen-reader or novice usability validation.
- The five paragraphs explain exception classes, not exact root causes or learning misconceptions. Unknown subclasses/classes remain unsupported; absent/malformed evidence does not receive guessed help.
- Only current failed normal Run is teaching authority. Debug uses existing inspection/assessment semantics and requires fresh normal Run afterward. Compiler errors offer no promise of useful replay.
- Existing worker bounds can truncate original messages/tracebacks; Unit 12 preserves the bounded report it receives, rather than reconstructing missing text. Location may remain unavailable.
- The worker is not a hardened security sandbox. A learner can deliberately raise/spoof exceptions or modify Python behavior; this is beginner teaching evidence, not adversarial diagnosis.
- Current teaching evidence is intentionally not restored or exported. Persistent meaningful run/error records remain later release work; no existing persisted schema was expanded.
- Division/index explanations are runtime reference help only. They introduce no loop/collection curriculum or domain task. No relevant current Hint exists for them, so it is omitted.
- No deferred feature was implemented or product/runtime/test requirement weakened. The narrow harness line-provenance correction is disclosed in item 14.

## 45. Git working-tree status

`main` tracks `origin/main`, both at approved Unit 11 **`7e1d24f`**. Unit 12 consists of five modified tracked files and fourteen new files listed in item 1. Nothing is staged, committed or pushed for Unit 12. Authority files, original authored content, prior tests/policies and dependency pins remain unchanged. `git diff --check` and individual no-index checks of all fourteen new files passed. All required local verification completed; wider release checks in item 44 remain outside this unit.

## 46. Exact proposed Unit 13

**Guided Focus Mode for the first workspace**, requiring approval: implement Section 8.8's temporary “Focus on current step” view using fresh read-only semantic/next-action evidence and existing authored goal/phrase/code mappings. Show one current goal; dim unrelated areas through source-free overlays; offer keyboard-accessible exit restoring the full workspace. Unsupported/stale mapping must omit uncertain highlights. Preserve free navigation, Hint/Next Step/Run/Stop/Debug availability, exact source/undo and all assessment/assistance/persistence boundaries. No automatic edits, new curriculum, mastery, rematch, sessions or LLM work. Test focus/exit, current-goal freshness, keyboard access, mapping/source preservation and every prior regression. Unit 13 has not begun.
