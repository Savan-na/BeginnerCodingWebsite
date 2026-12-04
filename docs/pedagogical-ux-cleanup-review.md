# Pedagogical UX cleanup review

Review date: 8 October 2026 (Australia/Brisbane).

Status: **UX implementation is available for review; verification is not fully passing.** All 1,408 unit/integration tests passed. The final production-browser run executed all 313 cases: 312 passed, 1 unchanged M3 deletion-status case failed. No commit, push or M4 work.

Authority: the Product Owner's focused pedagogical UX cleanup request and the [canonical specification](../Product_Specification_v1.0.md), especially beginner interaction, mapping, runtime and verification requirements in Sections 1–3, 7, 8, 12, 20–22 and AC-07/15/17/27. This patch changes presentation only. The specification, decisions, frozen curriculum, canonical skills, deterministic answer rules, assistance/evidence/classification policies, session planner, timers, worker and cloud architecture remain unchanged.

## 1. Files created or materially changed

Modified production files:

- `app/globals.css`: scoped responsive presentation and grouping.
- `app/page.tsx`: representative feature examples.
- `features/homepage/interactive-programming-explainer.tsx`: compose the new UNDERSTAND surface and stop active demo execution before same-tab Quick Practice navigation.
- `features/interactions/micro-inspector.tsx`: knowledge labels, scenarios, structured feedback and actual execution story.
- `features/interactions/task-guidance.tsx`: specific directions and renamed check action.
- `features/persistence/cloud-account.tsx`: homepage-only account card variant.
- `features/persistence/learner-data-controls.tsx`: homepage-only export/delete presentation variant.
- `features/session/session-surface.tsx`: Next task convention and removal of repeated notes.

Created production files:

- `features/homepage/demo-understanding.tsx`: current code and actual execution explanation sides.
- `features/homepage/feature-examples.tsx`: explicitly static, unscored representative previews.
- `features/interactions/execution-story.tsx`: numbered captured changes and final/last values.
- `lib/presentation/execution-story.ts`: pure interpretation of actual captured states/output offsets.
- `lib/presentation/micro-copy.ts`: display-only copy keyed to the existing 20 v1 item IDs; answer display derives from canonical contracts.

Tests/documentation:

- Created `tests/unit/pedagogical-presentation.test.ts` (9 tests).
- Created `tests/e2e/pedagogical-presentation.spec.ts` (4 tests).
- Updated `tests/e2e/cloud-local.spec.ts`, `cloud-sync.spec.ts`, `learning-summary.spec.ts`, `session.spec.ts`: renamed-action selectors; the session journey also checks the shortened Task finished message with an exact text match. All completion/persistence assertions remain.
- Updated `tests/e2e/m1-micros.spec.ts`, `m12-micros.spec.ts`: exact check-action selector and structured display-copy assertions. Both true/false correctness checks, required execution gates, fixture results, keyboard ordering and stale-result assertions remain.
- Updated `tests/e2e/practice-clarity.spec.ts`: the replaced task-instruction copy assertions only.
- Created this review.

No legacy test was deleted, skipped, disabled or given a weaker runtime timeout or correctness/preservation condition. The old raw feedback assertions were replaced by verdict + exact new explanation + canonical answer-on-failure assertions. All authored correctness rules remain tested independently by the unchanged content/evaluation unit suites.

## 2. Homepage learning-data redesign

A contained responsive card separates Learning status, Keep a copy/export, Remove learning history/delete, and the trusted-service account-deletion note. Headings, bounded text widths, action spacing and a visibly distinct destructive action replace the document-like layout. Save status remains honest, including local-only/unavailable cloud status.

The redesigned variant is homepage-only. Existing M3 account/data controls on other routes remain available with their original behaviour and essential wording. Export content/scope, deletion confirmation/focus trapping/cancellation, pending cloud deletion, cross-tab deletion and account verification were not changed.

## 3. Feature-card examples

- Choose: `score = 7`, a prompt about displaying it, and three illustrated answer options.
- Arrange: three temperature-loop code cards with movement and indentation marks.
- Observe: `score = 7` / `score = 9` beside a representative 7 → 9 value change.

Each is explicitly labelled Example / Preview. The observation illustration says it is not a live run. They have no answer submission, correctness record, worker or evidence writes, and introduce no curriculum items.

## 4. UNDERSTAND redesign

Current arranged code appears on the left; numbered recorded line events, changes, captured print output and final result appear on the right. The current replay line can be emphasised. Narrow layouts stack the sides. The current-source/run guard remains the existing `demoFrame` boundary. Before a matching execution exists, the surface asks the learner to return to RUN; it fabricates neither values nor output.

Browser regression testing also exposed a real homepage cleanup timing issue: passive unmount cleanup could leave one active worker when Quick Practice was already visible. The homepage adapter now pauses/stops through the existing controller before a same-tab Quick Practice link navigates. Modified/new-tab clicks are excluded; unmount/pagehide cleanup is retained. Worker code, limits, protocol, replay policy and learning records are unchanged. The original cleanup test was not modified.

## 5. Quick Practice shell

Task type/progress and a short action instruction precede the task card. The card groups knowledge point, concrete prompt, code, labelled response controls, inspection, answer check and feedback. Previous task stays quiet; Next task remains an explicit action and keeps its original eligibility gate. The last action remains Finish session. Retry, meaningful response records and session continuation retain their original logic.

## 6. Knowledge-point labels

All 20 existing micro items have visible labels based on their existing objectives, including Assignment, Output reading, Assignment order, Variable reassignment, Calculating and storing, Loop iteration, Loop accumulation and Loop bounds. IDs, canonical skills, dimensions, prerequisites and evidence targets are unchanged. This is explanatory display vocabulary, not a new skill taxonomy.

## 7. Concrete prompts/scenarios

The same tasks are framed around game scores, basket counts, notebook checkout, temperature displays, student marks and library page counts. Numeric values, response fields, fixtures and deterministic answers stay identical. Reassignment now asks about a game score first set to 7 and then updated to 9. The keyed presentation overlay is explicitly limited to existing v1 content; unknown IDs/versions use their original authored copy.

## 8. Instruction microcopy

Each covered item receives a direct task-specific direction, such as “Read the code and enter the final value of score,” “Enter total before and after adding the second mark,” or “Inspect execution, then identify the bad bound and valid indices.” The redundant expectedAction note is no longer displayed. Write Python and Lab guidance remain unchanged.

## 9. Execution inspection

The existing dedicated-worker trace Run is retained. A new display adapter compares actual successive captured pre-line states, shows creation/replacement (including score not set → 7, then 7 → 9), labels exceptions, and displays final or last recorded values. Captured stdout uses the existing validated Unicode code-point offset contract; print output is not inferred from source text. Missing later states/output offsets and capped captures are explicit. The visible story is capped at 40 line events; runtime capture/time/output/value bounds are unchanged.

Idle status is omitted. Loading, running and completion use plain wording without state-machine prefixes. Source-mismatched results cannot display a current story or bypass required inspection. Raw inspection metadata stays hidden in the normal session; the existing developer inspector and optional recorded-events details remain available.

## 10. Answer-check feedback

Check answer displays Correct plus a short reason, or Incorrect plus the canonical correct answer, explanation and key rule. Sequence feedback labels the displayed valid sequence “One valid order,” preserving other dependency-valid orders. Feedback visibility does not alter evaluation, response recording, classification or assistance policy. Checking never edits a fixture or learner source.

## 11. Button copy

Micro Check reasoning becomes Check answer. Both previous continuation labels become Next task. Finish session, Previous task, Inspect execution, Stop and actual account/data actions retain their roles and eligibility. The rename is used consistently by session and standalone micro renderers.

## 12. Small-text reduction

Removed repeated session policy reminders, the duplicate expectedAction line and redundant UNDERSTAND demo reminder. The task type heading is no longer duplicated visually. Essential privacy, save state, trace limitations and deletion implications remain visible where needed.

## 13. Layout cleanup

Scoped styles improve prompt/code/control spacing, knowledge labels, structured verdict panels, timeline rows and final-value tiles. The footer card, feature previews and UNDERSTAND columns reflow without a horizontal-scroll demand. Existing keyboard labels, focus indicators and form controls remain intact; correctness does not rely on colour alone.

## 14. Verification

| Check | Result |
|---|---|
| Typecheck | Passed |
| Lint | Passed, zero warnings |
| Content validation | Passed, frozen inventory/session witnesses retained |
| Dedicated presentation unit tests | 9 passed |
| Complete unit/integration suite | 1,408 passed across 35 files |
| Focused production-browser suite | 37 passed before the captured-output refinement |
| Final focused homepage/presentation tests | 12 passed on the final rebuilt application, including all 8 unchanged homepage cases and 4 new cases |
| Remaining exact Continue selectors | 2 focused tests passed after renaming to Next task; disabled-navigation/storage-failure assertions unchanged |
| Complete focused session file | 11 passed after updating the shortened Task finished message assertion |
| Unchanged incompatible-sync deletion case | 3 focused repeats passed after one intermittent full-run redirect failure; no assertion or cloud logic changed |
| Homepage navigation cleanup after fix | Original unchanged browser test passed 3 focused repeats |
| Final complete production-browser suite | 312 passed / 1 failed; all 313 executed in 14.4 minutes; exit code 1; zero skips or automatic retries |
| New presentation browser cases | All 4 passed in the final complete run |
| Prior browser regressions | 308 passed / 1 failed; the failing M3 deletion assertion was not changed |
| Production build | Passed: existing static routes retained |
| Whitespace and scope checks | Passed; 15 modified tracked files / 8 new files; frozen boundaries and narrow legacy-test changes verified |

Focused browser evidence uses actual Pyodide in a dedicated Worker, verifies trace-mode source submission, score 7 → 9 and captured output 18/21/19, incorrect/correct feedback, explicit Next task and responsive layouts. It checks homepage preview/card accessibility and the no-execution UNDERSTAND state. Existing browser tests cover all 20 micro items, deterministic responses, requiredForCheck, stale fixtures, mappings, worker/runtime and persistence regressions.

The first full browser invocation was stopped after 130 passed cases when two remaining obsolete exact Continue selectors were found. That interrupted invocation is not claimed as a passing complete suite. Only those selectors were corrected, their two focused cases passed, and the complete suite was restarted.

The second full invocation stopped at an obsolete completion-message copy assertion: 266 passed, 1 failed, 46 did not run. The full-session journey expected the old longer Task finished text. Only that text expectation was changed to the shortened message, with an exact match; its actual Run, replay, same-session return, attempt identity, 13-task completion, review and reload assertions were kept. All 11 session tests then passed. A final complete invocation follows these corrections; partial-run counts are not added together to claim a full pass.

A subsequent invocation stopped at an unchanged cloud regression: 41 passed, 1 failed, 271 did not run. `cloud-sync.spec.ts` expected `learning-data=device-deleted` after incompatible-container deletion but received `learning-data=deleted`. Three focused repeats passed without changes. The final all-case invocation uses `--max-failures=0` so every case receives a result even if another failure appears. This only disables fail-fast; assertions, worker/runtime limits, test timeouts, retries (zero) and failure exit status remain unchanged.

An all-case run before the homepage navigation fix completed with 312 passed / 1 failed in 14.1 minutes. The unchanged cleanup test observed one active worker after entering Quick Practice. That production UI adapter issue was fixed as described above. The subsequent final build and 1,408-unit suite passed, and the original cleanup browser case passed three focused repeats. The final full-suite result below comes from the rebuilt application; earlier counts are not treated as final verification.

**Final rebuilt application:** `npm run test:e2e -- --max-failures=0` completed with 312 passed / 1 failed in 14.4 minutes (exit 1). The homepage cleanup fix passed, as did all 13 Phase 1 cases, all 20 micro cases, all new presentation cases and the remaining learning/runtime suites. The sole failure is `tests/e2e/cloud-sync.spec.ts:45`, at its unchanged line-52 assertion: expected `/learning-data=device-deleted/`, observed `/?learning-data=deleted`. The incompatible-container preservation/export assertions earlier in that case passed; the deletion redirect assertion did not. No broader deletion/cloud-success claim is made. Its Playwright failure trace is retained under `test-results/cloud-sync-incompatible-sy-a5874-xplicit-deletion-removes-it-chromium/trace.zip`.

No further green-only reruns or cloud behaviour edits were made to hide this failure. Section 14 explicitly excludes changing M3 account/data behaviour; resolving the deletion redirect requires separately authorised work. This report is not a claim of a fully verified/release-ready patch.

## 15. Known limitations

- Browser verification is local production Chromium. No deployment, hosted Supabase identity/RLS gate, Safari/Firefox or screen-reader certification is claimed. Previously documented hosted-cloud release debts remain.
- Repeated intermittent device-deletion redirect failures were observed in the unchanged cloud regression. The existing cloud delete routine broadcasts to a same-window listener before returning its specific deletion outcome; that listener and the initiating redirect may race (source-based inference, not a proven new regression). Neither was changed here, as Section 14 of the authorised request freezes M3 account/data behaviour and cloud logic. The three focused repeats passed, but the failure recurred in the final all-case run. A separate authorised M3 investigation/fix is needed; the patch cannot be described as having a fully passing browser suite.
- Homepage-only redesign preserves account/data access elsewhere; it does not remove those established M3 controls from learning routes.
- Representative feature previews are static illustrations, clearly marked; only RUN/Inspect execution produce actual runtime evidence.
- Recorded stories are designed for the existing fixed straight-line/loop fixtures. They compare captured states, not instrumented post-statement snapshots or a general live debugger. Truncation and missing capture data remain explicit; no function curriculum was added.
- Existing frozen choice values remain intact. The new scenarios, instructions and explanations are display-only v1 copy and need corresponding review if a future content version changes.
- Automated checks and responsive screenshot inspection support this review; they do not replace novice/non-native-speaker usability testing.

## 16. Git status

Local `main` tracks `origin/main` at approved checkpoint `e7b3646e3bcd6f2e110d2ec6a4df5bdddbfe1443`. This patch is uncommitted and unpushed: 15 modified tracked files and 8 new files, including this review. Nothing is staged. No commit, push or M4 work has been performed. Stop for Product Owner review; the M3 deletion-status issue remains unresolved.
