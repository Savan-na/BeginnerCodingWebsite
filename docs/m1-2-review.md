# M1.2 review — Loops and builtin-average validation family

Review date: 7 October 2026 (Australia/Brisbane).

**M1.2 is complete for product-owner review: 155 dedicated tests, 870 complete unit/integration tests and 251 complete production-browser tests passed.** Implementation remains unstaged, uncommitted and unpushed. The interrupted browser run is excluded from final evidence. M1.3 has not begun.

Authority: the [canonical specification](../Product_Specification_v1.0.md), [repository instructions](../AGENTS.md), [approved V0.1 policy](decisions/0001-v01-implementation-policy.md), frozen [curriculum map](v0.1-curriculum-map.md) and [content inventory](v0.1-content-inventory.md), and the explicit M1.2 approval/resume instructions. See [M1.2 architecture](architecture/m1-2-collections.md) for contracts and supported syntax. This review does not change product requirements.

## 1. Files created or materially changed

Created (25 files, including this review):

- Six routes: `app/problem/temperature-iteration/page.tsx`, `app/problem/student-marks-total/page.tsx`, `app/problem/collection-boundary-repair/page.tsx`, `app/problem/cafe-sales-total/page.tsx`, `app/problem/average-marks-builtin/page.tsx`, `app/problem/average-temperatures-builtin/page.tsx`.
- Content: `content/m12-curriculum.ts`, `content/m12-bundle.ts`, `content/families/workspaces.ts`, `content/interactions/loops.ts`, `content/loops/boundary-rule.ts`, `content/schema/collection-profile.ts`, `content/schema/boundary-rule.ts`.
- Pure analysis/planning: `lib/step-engine/recognise-collections.ts`, `lib/step-engine/plan-collections.ts`, `lib/step-engine/boundary-diagnosis.ts`.
- Presentation: `features/problem/average-flow.tsx`, `features/teaching-errors/boundary-feedback.tsx`.
- Tests: `tests/fixtures/m12-programs.ts`, `tests/unit/m12-collections.test.ts`, `tests/unit/m12-content.test.ts`, `tests/e2e/m12-workspaces.spec.ts`, `tests/e2e/m12-micros.spec.ts`.
- Documentation: `docs/architecture/m1-2-collections.md`, `docs/m1-2-review.md`.

Modified (22 files):

- `README.md`, `scripts/validate-content.ts`, `app/inspect/micro-interactions/page.tsx`.
- `content/schema/arithmetic-profile.ts`, `content/schema/curriculum.ts`, `content/schema/problem.ts`, `content/variables/workspace-profiles.ts`.
- `features/code-editor/code-workspace.tsx`, `features/interactions/micro-inspector.tsx`, `features/problem/problem-workspace.tsx`.
- `lib/assessment/concept.ts`, `lib/assessment/correlation.ts`, `lib/assessment/functional.ts`.
- `lib/contracts/assessment.ts`, `lib/contracts/edit-plan.ts`, `lib/contracts/local-lifecycle.ts`, `lib/contracts/next-action.ts`, `lib/contracts/semantic.ts`.
- `lib/persistence/local-lifecycle-policy.ts`, `lib/step-engine/plan-safe-edit.ts`, `lib/step-engine/recognise.ts`, `lib/step-engine/select-next-action.ts`.

No prior test, dependency/lockfile, worker/runtime implementation, original authored workspace/micro file, approved planning document or canonical specification is changed. Generated build/vendor/test outputs remain ignored.

## 2. Approved M1.1 checkpoint

`fcec8c7c7a4442cc4962ad1e1bca7e55688bed79` — `feat: add foundations and variables curriculum content`. The checkpoint was pushed and local `main`, `origin/main` and GitHub `main` were verified equal, with a clean tree before M1.2. No checkpoint operation was repeated on resume. Current HEAD remains that commit; `main` tracks `origin/main`.

## 3. Loop skills

Exactly eight frozen canonical skills: `recognise_repetition`, `identify_loop_start_stop_update`, `trace_iterations`, `construct_loop`, `collection_iteration`, `accumulator_update`, `detect_boundary_error`, `transfer_repetition_pattern`. Their authored prerequisite/dimension/pattern metadata is in the version-2 composition. The nine M1.1 canonical skills and two historic compatibility records remain distinct. No historic skill evidence is renamed or automatically promoted.

## 4. Patterns and contexts

Loop patterns: `repeated_collection_processing`, `accumulator_loop`, `loop_boundary_debugging`. Builtin-average pattern: `builtin_average_store_output`. Added contexts: `temperature_readings`, `student_marks`, `library_book_pages`, `cafe_daily_sales`. Full composition: 17 canonical skills, two compatibility records, six patterns, eight contexts, nine workspaces, twenty micros and three transfer declarations. The unchanged M1.1 registry remains its compatibility view.

## 5. L1 — `temperature_iteration`

Non-empty `[18, 21, 19]`; exact stdout `18\n21\n19\n`. Three actions: collection → direct collection loop shell → body print of current item. Includes clickable prompt/reverse mappings, compact Anatomy/logic/pseudocode, all five Hints, recognition, atomic Next Step/Undo, real Run/Stop, technical errors, replay, separate assessments, attempt classification and local continuity. Printing a list once or copying three outputs cannot establish the iteration concept.

## 6. L2 — `student_marks_total`

Non-empty `[12, 15, 18]`; exact stdout `45\n`. Five actions: collection and once-only zero initialisation (independent) → loop shell → previous-total-plus-current-item body update → final output outside the loop. Real trace tests inspect pre-update totals `0, 12, 27` and resulting progression. Missing/replaced/reset accumulation does not satisfy the concept; builtin `sum` cannot prove explicit construction.

## 7. L3 — `collection_boundary_repair`

Non-empty `[40, 60, 50]`; authored broken starter uses `range(len(pages) + 1)` and `print(pages[index])`. It prints all three valid items and then raises a real IndexError. Safe output is exactly `40\n60\n50\n` without an exception. Supported assistance repairs one stop expression after a current evidenced failure; it does not replace the loop or reconstruct arbitrary missing code.

## 8. L4 — `cafe_sales_total`

Non-empty daily sales `[20, 35, 25]`; exact stdout `80\n`. Uses L2's `accumulator_loop` with different context, quantity meanings, vocabulary and result purpose. All workspace facilities are reused. This declares a transfer counterpart, not a mastery result or an automatic scaffold/eligibility transition.

## 9. Loop recognition

Pure real-Tree-sitter analysis under `loop-structural-v1`. Recognises literal collection, direct `for` target/iterable, header separately from body, initial zero before repetition, supported accumulator update, and final stored-total output. The L3 subset proves zero-start range, collection length/length-plus-one stop, matching indexed body output and safe boundary. Names and harmless setup ordering vary. Unknown aliases, nested/multiple/while loops, comprehensions, conditions, functions, imports or unproved expressions stay uncertain; Run remains available. The earlier recognisers retain their unchanged paths.

## 10. Loop safe editing and Next Step

Family dispatch extends the existing pure selector/planner and guarded application flow. Each candidate contains one semantic step and one operation. A minimal header plus `pass` is one shell action; replacing the sole placeholder with one authored body action is a later action. Final output is separate. Fresh source/problem/content/policy/runtime/selection correlation, reparse and exactly-one-step advancement remain mandatory. Unsupported learner bodies or ambiguous placement receive authored help.

## 11. Indentation and source preservation

Edits use dependency ranges rather than fixed line numbers. Body editing replaces only a sole `pass` token, retaining its uniform spaces/tabs, comments and surrounding source. Insertions preserve LF or CRLF and do not reorder/reformat existing statements. Mixed endings, shared statement lines and ambiguous positions fall back. Tests compare unaffected prefix/suffix exactly, including comments, blank lines, Unicode and CRLF; the existing transaction restores exact prior source through Undo. New variable names reuse authored defaults with deterministic `_2`, `_3`, … collision suffixes; existing names are never renamed.

## 12. Loop functional assessment

Uses actual current dedicated-worker Run and the authored exact fixed-script stdout, including every ordered output line and final newline. No trimming, numeric coercion or extra-output filtering. Errors, Stop, limits and stale evidence retain existing policy. One fixed non-empty fixture per workspace matches the learner-visible frozen contract; this is not proof over arbitrary datasets. Copied output may pass functionally and fail concept.

## 13. Loop concept assessment

Independently requires the current supported authored graph and coherent source-range/prerequisite evidence. Completion flags alone cannot establish it. Shell without body, missing/reset/replaced accumulator, copied output and builtin aggregation do not prove the required objective. Structurally correct code with wrong fixed values can pass concept while failing output. Unfamiliar valid Python is uncertain. Runtime exceptions do not automatically negate an otherwise demonstrated supported structure.

## 14. Loop Step Through

The existing Pyodide trace replay is reused without debugger redesign. Tests inspect actual worker line events, repeated items/indices and accumulator values, then navigate to those events in the learner UI. Pre-line meaning remains explicit. Previous/Next/Play/Pause read bounded recorded execution; no fabricated iteration summary, live breakpoint or watch is introduced. Replay does not modify code, count as code reveal or replace a fresh functional Run.

## 15. Teaching errors

Original raw Python errors and Unit 12 technical explanations are unchanged. New workspaces reuse them. L3's evidence-backed pedagogical paragraph is separate and appears only for a current supported diagnosis; technical IndexError handling does not imply that diagnosis.

## 16. Boundary misconception predicate

One rule: `off_by_one_boundary`, version 1, predicate `indexed-length-plus-one-v1`. Requires current exact L3 source/content/recognition, a proved literal integer list, zero-start length-plus-one range, sole matching indexed print body, actual latest failed IndexError on that body line, and exactly the valid-output prefix. Trace mode additionally requires the actual exception event with index equal to list length. Normal Run infers that next index from the complete proved structure/output/error location; it does not fabricate captured locals. Unknown subscripts, different bounds, unrelated IndexError and stale execution do not qualify.

## 17. Boundary repair

One candidate replaces only the proved stop range with `len` of the actual learner collection name. It requires explicit preview acceptance, reparse/semantic validation and existing exposure accounting. Prior collection/header/body evidence stays valid; only the boundary action advances. Exact Undo restores the defect and keeps exposure history. Every source revision, including restoring text, invalidates runtime authority; a fresh Run is required to diagnose or assess again. Ambiguity falls back to authored help, not typo guessing.

## 18. Exactly eight Loop micros

| ID | Form | Dimension |
|---|---|---|
| `micro_loop_repetition_mapping` | Keyword Mapping | decomposition |
| `micro_loop_collection_choice` | Quick Select | concept |
| `micro_loop_range_progression` | Quick Select | concept |
| `micro_loop_iteration_state` | Prediction | execution |
| `micro_loop_accumulator_trace` | Prediction | execution |
| `micro_loop_reasoning_order` | Sequence | decomposition |
| `micro_loop_boundary_defect` | Bug Hunt | debugging/transfer |
| `micro_loop_bound_consequence` | Manipulation | debugging/transfer |

Metadata, prompts, expected actions, feedback guidance, prerequisites, patterns/contexts and Pulse flags are tested against the frozen inventory. Only collection choice and range progression are Pulse-eligible after prior untimed practice; no Pulse mode is implemented. No variants or extra micros are added.

## 19. Reused micro architecture

Same versioned declarative micro contracts, pure evaluator and reusable keyboard renderer as M1.1. Content owns answers. The inspection route now exposes the full twenty-item pool and bounded real trace details for Loop fixtures. Required boundary/manipulation inspection uses actual worker execution; changing the bound invalidates the displayed result until its current fixture is inspected. This remains a content-inspection harness, not Session UI, learning progression or mastery persistence.

## 20. A1 — `average_marks_builtin`

Non-empty `[60, 75, 90]`; exact stdout `75.0\n`. Same collection → independent builtin SUM and COUNT → division stored under a distinct average name → print stored average. Compact logic visibly exposes the independent branches and maps them to authored pseudocode/code intentions. No empty-input fixture, zero-count conditional or Conditions topic is added.

## 21. A1 recognition and Next Step

`builtin-average-structural-v1` recognises named `sum(collection)`, named `len` of that same collection, distinct stored total/count division and output of that stored value. Learner names and SUM/COUNT statement order vary. Separate activations set up collection, total, count, stored quotient and output. Direct quotient print is preserved when the missing storage action is inserted; the planner does not rewrite it. A uniquely constrained incomplete named division requires consent; unfamiliar equivalent forms receive uncertainty/help.

## 22. A1 functional/concept separation

Canonical stored average passes both. Hard-coded `print(75.0)` and direct quotient print can pass functionally but fail the stored-average objective. Wrong non-empty source data can preserve concept while failing fixed output. A hard-coded count does not establish `len`; unfamiliar inline/comprehension forms remain uncertain rather than forced into canonical code. These builtin objectives establish no explicit-loop evidence.

## 23. A2 — `average_temperatures_builtin`

Non-empty `[18, 21, 24]`; exact stdout `21.0\n`. Shared builtin-average pattern in environmental temperature language, with total 63/count 3 and distinct stored average temperature. Same full workspace, atomic assistance, exact Undo, real execution/replay, assessment and local continuity. This is A1's transfer counterpart, not L1's iteration counterpart.

## 24. Transfer declarations

`student_marks_total` → `cafe_sales_total` shares `accumulator_loop` but changes `student_marks` to `cafe_daily_sales`. `average_marks_builtin` → `average_temperatures_builtin` shares `builtin_average_store_output` but changes `student_marks` to `temperature_readings`. Validation rejects same-problem/same-context/broken-pattern declarations. Prompts and quantity meanings differ; this is more than replacing numbers. No transfer/mastery state is derived; M2 retains that responsibility.

## 25. Local continuity

All six routes use existing matching problem/content identities and IndexedDB attempts. Loop/Average assessment tags are explicitly accepted in current/historical validation without redesigning storage. Source and assistance remain attempt-scoped. Reload recomputes recognition, requires fresh Run and does not restore raw trace, executable plan, consent or undo capability. Browser tests cover every route's restoration and the two transfer pairs' isolation. No cloud persistence or automatic historic evidence migration is added.

## 26. Assistance and classification

Existing classification policy is unchanged. Non-code-revealing Hints preserve category/strength; mappings, technical/pedagogical explanations and replay do not become code reveal. Next Step preview/application retains existing distinct-request exposure counting and exact Undo retains that history. Classification stays attempt-level and requires both current results; no Loop-specific labels, mastery promotion or session scheduling are added.

## 27. Validation

Full registry composition validates references, duplicate IDs, skill/step cycles, graph prerequisites, mappings, required objectives/fixtures, micro forms/dimensions/answer contracts and distinct-context transfers. Exact collection profiles bind fixed non-empty values, learning graph, execution contract and policy versions. The boundary schema admits only the one authored predicate and known problem/skill/remediation references. Tests reject malformed content and excluded topic references. The M1.1 bundle still validates independently and is unchanged.

## 28. Accessibility

Native buttons/selects/inputs retain keyboard operation. Production tests use Enter for forward/reverse phrase/logic/pseudocode mapping, Hints, Next Step, consent, Undo, Run/Stop and replay. Micro ordering controls and bounded field choices are keyboard-tested. Real Monaco has the existing accessible Python source label. New average branch buttons retain focus/click mappings and pressed state; boundary feedback is a status region. No screen-reader study, deployed-browser audit or complete WCAG certification is claimed.

## 29. Dedicated unit/integration result

Fresh resume run: **155/155 passed**, two test files, exit code 0. Tests use the real Python Tree-sitter Wasm grammar and cover frozen content/schema rejection, loop/body separation, accumulation gaps, alternate/Unicode names, stale source/version/evidence, coherent assessment dependencies, atomic progression, collision handling, placement, CRLF/comments/indentation, consented constrained repairs and boundary counterexamples. Typed runtime fixtures here test policy; actual execution is verified in production-browser tests.

## 30. Complete unit/integration result

Fresh resume run: **870/870 passed**, 21 files, exit code 0. Includes all 715 unchanged prior tests plus 155 M1.2 tests. Typecheck, lint and content validation also completed successfully on the resumed source.

## 31. Dedicated production-browser result

Fresh complete dedicated run against production `next start`: **52 total, 52 passed, 0 failed, 0 skipped, 0 flaky/retried, exit code 0**. Playwright reported **6.1 minutes**. Two isolated workers ran all 43 workspace tests and nine micro tests. Real Monaco, Wasm parsing, Pyodide, trace events and IndexedDB were used. The earlier interrupted/failed/partial runs are excluded from passing evidence; no test was removed or skipped to achieve this result.

The focused five Stop/restart checks previously completed successfully. A new keyboard fixture had encountered Monaco auto-indentation during multiline entry; the test now separately verifies exact keyboard editing of a comment during the infinite loop, stops the worker, and establishes/asserts the exact normal-program fixture for the clean Run. Runtime guarantees and all prior tests remain intact.

One subsequent new test incorrectly expected a stale repair's Accept button to disappear. The approved UI keeps the preview visible with acceptance disabled. Only that new assertion was corrected to require disabled acceptance and exact unchanged source; the focused stale-preview test then passed (1/1, 13.4 seconds, exit 0). No production change or prior-test change was made. The passing dedicated run used `--fully-parallel --workers=2`; committed runner settings, assertions, timeouts and runtime limits remain unchanged. Earlier failed/partial attempts are not passing final evidence.

## 32. Complete production-browser result

Fresh complete production-browser run using the repository's unchanged default single-worker settings: **251 total, 251 passed, 0 failed, 0 skipped, 0 flaky/retried, exit code 0**. Playwright reported **32.5 minutes**. This includes all 52 M1.2 cases, all 26 M1.1 cases and all 173 older regressions. No incomplete run is accepted as passing evidence.

An earlier optional two-worker fully parallel full-suite attempt stopped on the legacy Hint-verdict polling timeout (8 passed, 1 failed, 1 interrupted, 241 not run; 2.9 minutes; exit 1). Its failure snapshot still showed passing learner results. The unchanged Hint and interrupted Next Step/Undo tests then both passed serially (2/2, 39.3 seconds, exit 0). No assertion or product code was changed. This observation does not establish the precise timeout cause; the final regression gate uses the committed serial configuration.

## 33. Prior M1.1 regressions

All 26 prior browser tests and 67 prior dedicated unit tests remain unchanged. The unit portion passed in the 870-test gate. All **26/26 browser regressions passed** in the complete production run.

## 34. Unit 13 → Phase 1 regressions

All 173 older browser tests remain unchanged, including all 13 Phase 1 cases. All earlier unit tests passed in the complete unit gate. All **173/173 browser regressions passed**, including all **13/13 Phase 1 cases**; no weaker runtime, parsing, undo, preservation or assistance assertion was substituted.

## 35. Production build

Final production build after the complete browser suite **passed, exit code 0**, Next.js 16.3.8 webpack. All existing routes plus six new workspaces prerender successfully (13 static pages including framework/root/inspection pages). Assets are prepared locally from unchanged pinned packages; no CDN/LLM/student-code server runner is added. This is local production verification, not deployment smoke evidence.

## 36. Whitespace and scope audit

Pre-browser audit passed: canonical specification, AGENTS, implementation plan, approved policy, frozen curriculum documents, dependency pins, original authored content and all prior tests are unchanged. `git diff --check` and physical trailing-whitespace checks passed. New files use LF physically; learner CRLF remains explicitly tested. Generated `.next`, vendor/worker assets, Playwright HTML/traces and test results are ignored and are not staged. The final audit also passed after verification/documentation. All prior tracked test files and runner settings remain unchanged.

## 37. Known limitations

- An optional fully parallel full-suite attempt timed out in an unchanged legacy polling test; its precise cause is unproven. The unchanged default serial configuration subsequently passed every test. No production fix, timeout increase or weakened regression was used.
- This is the exact bounded frozen subset, not an arbitrary-Python static analyser. Unsupported valid programs remain runnable and uncertain; conservative recognition/planning can decline a correct alternative.
- Fixed non-empty contracts do not prove arbitrary-input generalisation or empty-list behaviour. Indexed alternatives outside L3, multiple/nested/while loops, Conditions/Functions curriculum and general typo recovery are not introduced.
- Boundary diagnosis is deliberately narrow. An unrelated IndexError never suffices. Normal Run proves the invalid next index from supported structure and actual output/error location rather than captured locals; trace mode additionally verifies captured exception state.
- L3 repairs the evidenced stop in the authored family; assistance does not reconstruct arbitrary deleted/mixed indexed programs. Mixed line endings, competing roles and learner-authored body replacement can produce Hint fallback.
- Assistance, local continuity and trace limits retain their earlier limits. Raw trace is transient. IndexedDB is browser-local, not cloud backup.
- Transfer declarations do not implement learner eligibility, adaptive scaffolding, mastery or sessions. The micro inspector does not replace a session flow. AC-30's novice explanation/transfer study and deployment/assistive-technology/cross-browser verification remain future release gates.

## 38. Git and resume state

Resume inspection found `main`, HEAD `fcec8c7c7a4442cc4962ad1e1bca7e55688bed79`, upstream `origin/main`, no staged files, 22 modified tracked files and 24 new files before this review was added. No old browser/build process remained. Existing generated artifacts were ignored; normal build/test commands refresh them. No reset/revert/regeneration or checkpoint operation was performed on resume. Final state: local main and origin/main remain at that exact HEAD; 22 modified tracked files and 25 new files (47 total), all unstaged, with an empty index. The production test server and final build processes exited. A separate existing development server is running and was left untouched; it was not used by the production-browser suite on port 3100. M1.2 remains unstaged, uncommitted and unpushed.

## 39. Stop boundary

M1.3 has not begun. No M1.4 is proposed. No additional curriculum, Session planning/UI, per-skill mastery, adaptive scaffold engine, Supabase/cloud persistence, Conditions/Functions/OOP/recursion/algorithms curriculum, live debugger, Focus Mode or AI/LLM feature was added. After all required gates complete, stop for product-owner review; do not commit/push M1.2 or start the final M1 batch without approval.
