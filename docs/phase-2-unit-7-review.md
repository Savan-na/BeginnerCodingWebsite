# Phase 2 Unit 7 review: Deterministic Functional and Concept Assessment

Review date: 6 October 2026 (Australia/Brisbane).

**Unit 7 is complete for review:** all 66 new tests, the full 277-test unit suite, all 57 production-browser tests, typecheck, lint, content validation and production build passed. Unit 7 is uncommitted and unpushed. Unit 8 has not begun.

Scope: separate assessment of the single approved `add_two_numbers` problem. Relevant specification: Sections 3 (P6), 8.9, 12.8, 13.6, 20.1, 21, 22 and AC-18/AC-27. The [root specification](../Product_Specification_v1.0.md) remains canonical. Assessment does not apply edits, invoke Next Step, generate hints, classify attempts or make mastery decisions. Zero LLM calls/dependencies remain.

## 1. Files created or materially changed

Created:

- `lib/contracts/assessment.ts`: separate result contracts and evidence correlation.
- `lib/assessment/correlation.ts`: exact snapshot freshness predicate.
- `lib/assessment/functional.ts`: deterministic execution/output assessment.
- `lib/assessment/concept.ts`: objective assessment and connected evidence-chain verification.
- `lib/assessment/assess.ts`: validated public composition; no aggregate correctness flag.
- `content/schema/addition-assessment.ts`: strict versioned profile and cross-reference validation.
- `content/variables/add-two-numbers-assessment.ts`: authored comparison/recognition profile for the existing problem.
- `features/assessment/session.ts`: editor-independent, in-memory evidence coordination and asynchronous freshness guards.
- `features/assessment/assessment-results.tsx`: two labelled, keyboard-focusable result regions.
- `tests/unit/assessment.test.ts`: pure policy, real grammar, lifecycle and stale-evidence tests.
- `tests/e2e/assessment.spec.ts`: real production-browser assessment tests.
- `docs/phase-2-unit-7-review.md`: this review.

Modified:

- `features/code-editor/code-workspace.tsx`: forwards source changes, captures Run snapshots, forwards runtime publications and renders assessment.
- `app/globals.css`: result-region spacing, borders and visible keyboard focus.
- `scripts/validate-content.ts`: validates the assessment profile alongside existing content.
- `README.md`: approved checkpoint, current scope, output policy and assessment architecture.

No dependency/lockfile, runtime worker/client, recogniser, selector, planner, application/undo controller, Hint, authored problem, authority file or existing test was modified. No new routes were added.

## 2. Functional assessment contract

`FunctionalAssessment` contains `pass | fail | not-run | stale | unavailable`, the current exact snapshot, authored test ID, expected stdout, observed stdout/stderr where available, evidence snapshot, run ID, preserved Python error details and a learner-readable reason. The comparison discriminator is `exact`.

Only a current real Run can pass. Execution must finish without an exception or output-limit result, under the existing 5-second/50-KiB-source/64-KiB-output contract, and stdout must match the authored target. The worker boundary enforces time; assessment checks its outcome and associated limits rather than fabricating a duration. Stop and initialization/worker failure without an execution result are unavailable, not a guessed code verdict. An execution timeout or exception fails functionally. Trace capture remains inspection; its assessment message explicitly asks for Run.

## 3. Concept assessment contract

`ConceptAssessment` contains `pass | fail | uncertain | unavailable`, current exact snapshot, required/satisfied/missing/uncertain objective IDs, recognition-policy version, evidence IDs and a learner-readable reason. `fail` is presented as “Not yet”. Unavailable/uncertain findings do not populate missing-objective IDs as though absence had been proved.

The combined `ProblemAssessment` simply groups both typed results. There is no overall `correct`, score, attempt completion, independence or mastery field.

## 4. Assessment architecture

The authored profile selects existing content references. `assessProblem` validates the profile and correlation, then calls independent pure functional and concept modules. Neither imports React or Monaco, runs Python, edits source or reads assistance events.

`AssessmentSession` coordinates current source, the latest captured Run and debounced real Tree-sitter recognition. It is outside React and has no editor handle or mutation capability. The existing workspace forwards notifications and actual model source at Run. React renders the typed findings. The original parser and worker boundaries are reused; no server grader or additional browser vendor bundle was added.

## 5. Exact output comparison policy

Profile schema version **1**, assessment policy **`addition-assessment-v1`**, comparison **`exact`**.

Existing authored `add_test_stdout` expects exactly **`"15\n"`**. No trimming, CRLF conversion, numeric coercion, fuzzy matching, omitted-newline allowance or filtering of extra output is applied. `15`, `15\r\n`, leading/trailing spaces, additional blank lines, `15.0\n` and `debug\n15\n` fail. This policy is explained in the learner's output details and tested. Stderr is retained as evidence; it is not an additional stdout criterion. An actual Python exception still fails regardless of matching stdout.

The separate profile references the existing version-1 problem; the authored problem and its observable target were not rewritten or copied. Validation rejects changed/unknown objectives, graph references, versions, output policy, expected output and timeout.

## 6. Source/runtime freshness model

Each evidence snapshot contains workspace identity, monotonic source revision, exact source, problem ID, content version and assessment-policy version. Each workspace instance gets a new identity. Every source-change notification advances its revision, including manual edits, Next Step, rollback, native/UI Undo and redo. These are counters and current snapshots, not a per-keystroke history.

Run captures actual current model text before the worker client's synchronous loading publication; the resulting run ID is pinned to that snapshot. Only matching active-run updates are accepted. Late older-run and duplicate terminal publications cannot replace the current result. Raw result source/run ID must also match the envelope. A source edit makes the previous functional result stale immediately, including when identical older text is later restored.

Recognition carries the same revision envelope, plus its own exact source/problem/content/schema/policy correlation. Source changes clear the displayed concept evidence before asynchronous parsing. Late results for older revisions and disposed sessions are discarded. Freshness is in-memory and workspace-scoped; no history lookup revives a previous success.

## 7. Concept evidence model

Exact content IDs remain:

- Problem: **`add_two_numbers`**, content version **1**, problem schema **2**.
- Functional test: **`add_test_stdout`**.
- Required objective: **`add_objective_stored_sum`**.
- Steps: **`add_step_first`**, **`add_step_second`**, **`add_step_sum`**, **`add_step_output`**.
- Recognition policy: **`addition-structural-v1`**, recognition schema **1**.

Concept success requires high-confidence completed steps from the verified graph and a coherent chain: two distinct preceding numeric-assignment evidence nodes → addition reading those inputs → storage assignment containing that addition in a distinct variable → subsequent unshadowed print reading that stored value. Evidence IDs, UTF-16 half-open source ranges, AST node kinds, dependencies and source order are checked. The cached recognised-step list or prerequisite boolean is not sufficient by itself.

Variable names, Unicode identifiers, comments, spacing, parentheses, semicolons and supported harmless input reordering remain acceptable. Values are not constrained by concept assessment to canonical literals. The recogniser's existing distinct-variable/provenance rules remain unchanged.

## 8–11. Required outcome distinctions

| Item | Source pattern | Functional | Concept |
| --- | --- | --- | --- |
| 8. Both pass | `a=5; b=10; result=a+b; print(result)` | Pass | Pass |
| 9. Direct print | `a=5; b=10; print(a+b)` | Pass | Not yet: missing stored-result objective |
| 10. Hard-coded output | `print(15)` | Pass | Not yet |
| 11. Concept pass / functional fail | `a=5; b=11; result=a+b; print(result)` | Not yet: stdout is `16\n` | Pass |
| Both fail | `print(12)` | Not yet | Not yet |
| Extra output | `print("debug"); print(15)` | Not yet | Not yet |

These outcomes were exercised with actual browser Python execution. Direct-print feedback explains the missing storage action without invoking Next Step or altering source. Functional success is deliberately an observable-output result; a hard-coded answer cannot establish the objective.

## 12. Exception handling

A missing operand, as in `result=a+missing`, returns functional failure with a calm NameError explanation and preserved original error evidence. Concept assessment independently reports the incomplete supported structure. A NameError after the full stored-result/output pattern leaves concept success intact while functional assessment fails. Existing stdout/stderr and error panels remain available.

## 13. Uncertainty behaviour

Unsupported/ambiguous forms, including tuple assignment, `sum()` calls and ambiguous input bindings, return concept uncertainty rather than a false failure. Parser failure returns unavailable. Unknown recognition versions or changed graph references are rejected. Inconsistent completed evidence without a coherent chain cannot pass.

Supported incomplete syntax establishes only the evidence actually available. A trailing syntax blocker after the complete supported pattern can retain a structural concept pass while execution fails; concept describes demonstrated source structure, not successful execution. Run remains available after uncertain or unavailable analysis.

## 14. Not-run/stale behaviour

Before Run, functional assessment says “Not checked yet”. During execution it reports that output has not yet been checked. After source changes it says “Needs a new Run”; output details label any retained stdout as an earlier Run's output. Fresh concept findings may be shown while functional evidence remains not-run or stale. Source/content/policy mismatches never inherit a previous pass.

## 15. Learner-facing result UI

Two separate regions, **Functional result** and **Concept result**, appear in the existing right-hand result area. Both have accessible names, keyboard focus, visible focus outlines and polite atomic live-status messages. Expected/observed output details are keyboard-operable. Wording describes evidence and next needs without an overall score or shaming language.

The production screenshot was visually inspected for separation, readability, clipping and focus visibility. Keyboard interaction is tested. This is not a full screen-reader or cross-browser accessibility audit.

## 16. Next Step interaction

Next Step still owns its existing fresh analysis and guarded one-action edit. Assessment only receives the resulting source notification: previous runtime evidence becomes stale and concept analysis refreshes. A browser fixture starts with a stored sum plus `print(15)`, runs successfully, then inserts output of the stored result. Concept now passes but functionality stays stale until Run. The subsequent two-line output fails the exact output contract; no source is deleted to force success.

## 17. Undo interaction

Both native manual-edit Undo and `Undo Next Step` were exercised. Restored source receives fresh concept analysis. The previous functional pass is not resurrected, even after exact text restoration; a fresh Run is required. Assessment does not intercept or rewrite the existing undo stack or assistance history.

## 18. Assistance/assessment separation

Neither pure grader nor evidence coordinator accepts assistance history. All five Hint categories preserve exact source and both findings. A solution built with four Next Steps receives the same two code/evidence verdicts as a manually authored solution; it receives no independence label. Existing reveal/application/undo history remains separate and unchanged.

## 19–20. Unit tests

- **19. Unit 7:** 66 tests passed in `assessment.test.ts`, using the real Tree-sitter Python Wasm grammar for semantic fixtures. Execution-result fixtures test deterministic policy; browser tests supply real execution evidence.
- **20. Complete unit/integration suite:** **277 passed across 9 files**: 66 new plus all 211 previous tests unchanged. Exit code 0.

Coverage includes all required outcome combinations, supported alternate layouts/names, exact whitespace/newline cases, missing/stale evidence, unknown policies, inconsistent dependency/range evidence, parser failure, runtime limits/statuses, asynchronous races, duplicate/older run publications, source restoration, disposal, determinism and input non-mutation.

## 21–28. Production-browser verification

The first Unit 7 run completed with 10 passes and two new-test failures: the test assumed multi-word typing was one native undo action, and used “Variables” instead of the existing “Variables needed” Hint label. Only new test fixtures were corrected: one typed comment character gives a single native undo action; category labels now come from the existing Hint labels. Exact restoration/preservation assertions were retained. The two focused reruns passed in 24.0 seconds. No production workaround or legacy assertion change was made.

Final complete-suite result: **57 passed in 6.8 minutes; exit code 0**, with no skipped tests. The production build was served by Playwright on local Chromium; real Monaco, parser/Wasm and the dedicated Pyodide worker were used.

| Item / suite | Required tests | Final result |
| --- | ---: | --- |
| 21. Unit 7 assessment | 12 | Passed |
| 22. Unit 6 learner Next Step | 8 | Passed unchanged |
| 23. Unit 5 guarded application/undo | 7 | Passed unchanged |
| 24. Unit 4 pure planner | 4 | Passed unchanged |
| 25. Unit 3 selector | 3 | Passed unchanged |
| 26. Unit 2 recognition | 5 | Passed unchanged |
| 27. Unit 1 authored workspace/Hint | 5 | Passed unchanged |
| 28. Phase 1 infrastructure | 13 | Passed unchanged |
| **Total** | **57** | **Passed** |

The unchanged Phase 1 suite verified worker initialization/protocol, real Monaco editing and Tree-sitter partial trees, stdout/stderr, NameError/SyntaxError/IndentationError, responsive infinite-loop Stop and clean restart, stale callbacks, execution timeout/fresh interpreter state, combined output limits, bounded actual traces, and initialization failure/timeout followed by successful retry. The initialization failure test completed against its actual outer deadline; no timeout requirement was shortened.

All prior test files remain byte-for-byte unchanged. No legacy assertion conflict was identified. In particular, the historical Unit 1 test title mentioning no concept assessment contains no assertion excluding the new assessment UI, so neither its title nor its assertions were edited.

## 29. Build and other verification

| Check | Completed result |
| --- | --- |
| Type checking | Passed, including final new browser-test corrections |
| Lint | Passed, zero warnings |
| Content validation | Passed: 1 authored problem, 1 planning profile, 1 assessment profile, 2 expectation fixtures, 1 synthetic fixture |
| Production build | Passed, exit code 0; existing `/`, `/_not-found`, `/problem/add-two-numbers` static routes |
| Git whitespace check | Passed |

Production source did not change after this build. Direct dependency versions and lockfile remain unchanged. Build/test tooling emitted the existing non-failing `NO_COLOR`/`FORCE_COLOR` environment warning during browser runs.

## 30. Known risks and limitations

- Assessment is intentionally restricted to this fixed-output problem/profile and the existing conservative recognition subset. Valid aliases, functions, loops, larger expressions and unfamiliar forms may remain uncertain.
- Functional pass proves the authored observable stdout contract for this Run. It does not prove how values were obtained. Concept pass proves the supported structural objective, not learner independence, transfer, general Python correctness or attempt completion.
- Structural evidence can survive a later runtime or syntax failure. Consumers must continue presenting both dimensions; neither alone is completion evidence.
- Preserving pre-existing output while Next Step adds output of a stored result can leave extra lines. Functional assessment then reports the mismatch; it does not silently delete or repair learner code.
- Exact terminal-newline/whitespace comparison is intentionally strict and visible. A future relaxed comparison requires an authored policy change; it must not silently trim extra output.
- Runtime evidence relies on the existing bounded worker/client and immutable run IDs. A Web Worker is a responsiveness boundary, not a hardened sandbox.
- Results are local and ephemeral. Reload clears them. No persistence, ownership rules, mastery, sessions, Reflection Gate, authentication or LLM functionality was introduced.
- Current-browser validation covers local production Chromium. Deployment smoke tests, other browsers and a complete assistive-technology/usability audit remain outside this unit.

## 31. Git state

`main` tracks `origin/main`. Both remain at approved Unit 6 **`2a62e355383689aab3169261179bba504875ff12`**. Unit 7 changes consist of the four modified tracked files and twelve new files listed above. Nothing is staged, committed or pushed for Unit 7. The root specification, AGENTS, implementation plan, approved V0.1 policy record, existing authored problem and all prior tests remain unchanged.

## 32. Exact proposed Unit 8 — requires approval

**Pure attempt-completion and assistance-classification policy for this one problem.** Consume correlated current functional/concept results and the existing immutable assistance-event history. Require both current results to pass before completion is eligible. Isolate the approved thresholds: no code-revealing assistance may qualify for Independent; one applied Next Step permits at most Guided Independent; two or more applied Next Steps mean Supported. Preserve the distinction between reveal and application, and retain evidence through cancellation, Undo and redo.

Test stale/uncertain/unavailable evidence, all four assessment combinations, revealed-but-not-applied repairs, exact applied counts and undo-retained assistance. Clarify any unresolved reveal-only classification policy before implementing it. Do not infer independent skill/mastery without transfer. Proposed scope is pure contracts/policy/tests first; completion UI, transfer/session assembly, Reflection Gate, persistence and mastery remain separate approvals. **Unit 8 has not begun.**
