# M1.1 review — content foundation, Python Foundations and Variables/Arithmetic

Review date: 7 October 2026 (Australia/Brisbane).

**M1.1 is complete for review:** all required local verification checks passed. M1.1 remains unstaged, uncommitted and unpushed. M1.2 has not begun.

Authority: [canonical specification](../Product_Specification_v1.0.md), [approved implementation policy](decisions/0001-v01-implementation-policy.md), frozen [curriculum map](v0.1-curriculum-map.md) and [inventory](v0.1-content-inventory.md). Architecture and scope decisions are recorded in [M1.1 architecture](architecture/m1-1-content.md). Relevant specification: Sections 6–13, 15, 18, 21–23 and AC-02, AC-07–19, AC-25, AC-27–29 within this batch. Full V0.1 release gates are not claimed.

## 1. Files created or materially changed

Created (21 files):

- `app/inspect/micro-interactions/page.tsx`
- `app/problem/shopping-subtotal/page.tsx`
- `app/problem/travel-distance/page.tsx`
- `content/curriculum.ts`
- `content/interactions/foundations-variables.ts`
- `content/m1-bundle.ts`
- `content/schema/arithmetic-profile.ts`
- `content/schema/curriculum.ts`
- `content/schema/micro.ts`
- `content/variables/multiplication-workspaces.ts`
- `content/variables/workspace-profiles.ts`
- `features/interactions/micro-inspector.tsx`
- `features/problem/anatomy-annotation.tsx`
- `lib/content/anatomy-draft.ts`
- `lib/content/evaluate-micro.ts`
- `tests/e2e/m1-micros.spec.ts`
- `tests/e2e/m1-workspaces.spec.ts`
- `tests/unit/m1-arithmetic.test.ts`
- `tests/unit/m1-content.test.ts`
- `docs/architecture/m1-1-content.md`
- `docs/m1-1-review.md`

Modified (19 files):

- `README.md`: current approved checkpoint, M1.1 scope/routes and validation documentation.
- `features/assessment/session.ts`: use authored arithmetic assessment profile/tag.
- `features/code-editor/code-workspace.tsx`: choose matching assessment profile.
- `features/problem/problem-workspace.tsx`: choose matching presentation; V2-only optional annotation.
- `lib/assessment/assess.ts`: validate the matching arithmetic contract.
- `lib/assessment/concept.ts`: coherent multiplication evidence and corresponding wording.
- `lib/assessment/correlation.ts`: preserve exact snapshot correlation with the new policy tag.
- `lib/assessment/functional.ts`: report the authored target rather than hard-coded 15.
- `lib/contracts/assessment.ts`: addition/multiplication assessment tag union.
- `lib/contracts/edit-plan.ts`: addition/multiplication authoring and recognition tags.
- `lib/contracts/local-lifecycle.ts`: preserve the historical finding's assessment tag.
- `lib/contracts/next-action.ts`, `lib/contracts/semantic.ts`: recognition tag union.
- `lib/debugger/replay.ts`: matching per-problem recognition policy for meaning links.
- `lib/persistence/local-lifecycle-policy.ts`: validate descriptive findings against their own problem policy.
- `lib/step-engine/plan-safe-edit.ts`: authored operator/defaults with existing safety validation.
- `lib/step-engine/recognise.ts`: authored product recogniser using existing ordered structural evidence.
- `lib/step-engine/select-next-action.ts`: matching recognition version checks.
- `scripts/validate-content.ts`: validate and explicitly label the M1.1 partial bundle.

No prior test, dependency manifest/lockfile, runtime implementation, V1 authored profile, catalog, canonical specification, AGENTS, policy or frozen planning document changed. Ignored build/vendor/worker assets and Playwright output are not implementation files.

## 2. Registry and schema changes

Curriculum schema/version 1 declares `m1.1-partial`; micro schema/content version 1 covers six forms. Workspace schema 2/content version 1 reuses the existing compatible contract. Each new workspace has four atomic steps, four linked reasoning nodes, four pseudocode actions, four phrase mappings, five Hints, one functional contract and one required concept objective. Exact authored planning and assessment profiles are versioned separately.

The partial validated bundle has three executable workspaces and twelve micros. It does not claim that the full nine-workspace/twenty-micro frozen inventory is published or Session-ready.

## 3. Canonical skill registry

Exactly nine canonical IDs are implemented:

`python_read_assignment`, `python_read_output`, `python_predict_execution`, `identify_information_to_store`, `create_assignment`, `update_value`, `trace_variable_state`, `store_calculated_result`, `print_result`.

Their authored prerequisites and evidence dimensions are retained. Associations with not-yet-implemented patterns remain in the frozen map, outside the explicitly partial runtime registry. There is no skill mastery state or automatic evidence promotion.

## 4. Compatibility-skill handling

`define_numeric_variables` specialises `create_assignment`; `display_variable` specialises `print_result`. Both use `retain-original-no-automatic-credit`. Existing V1 references and historic records retain their IDs. New content uses canonical skills; no aliases silently duplicate or migrate credit.

## 5. Patterns and contexts

Patterns: `assignment_then_output`, `combine_store_display`.

Contexts: `fixed_numbers`, `named_values`, `shopping_units`, `travel_distance`.

Only `python_foundations` and `variables_arithmetic` topics are active in this bundle. Frozen Loop/average topics, patterns and contexts are not implemented.

## 6. V1 preservation

`add_two_numbers` keeps schema 2/content version 1, fixed 5/10 → `15\n`, all authored IDs, Hint content, starter source and the three `addition-*-v1` policy tags. Its catalog and four authored profile/content files are byte-for-byte unchanged from approved Unit 13 `03b97a8`. Shared modules dispatch the original addition behavior for V1. Existing unit and browser test files are unchanged from that checkpoint; their final results are recorded below.

## 7. V2 implementation

`shopping_subtotal`, `/problem/shopping-subtotal`: price 4, quantity 3, expected `12\n`. Default names: `unit_price`, `quantity`, `subtotal`; learner names are preferred. Stable steps: `shopping_subtotal_step_first`, `_step_second`, `_step_store`, `_step_output`. Required objective: `shopping_subtotal_objective_stored_product`.

Connected prompt/logic/pseudocode/code mappings, Anatomy, Guided first structure, five immutable Hints, real Run/Stop/replay, atomic Next Step/consent/Undo, separate assessment, existing attempt classification and local continuity are functional. Optional keyboard-accessible annotation converts correct authored phrase roles into a draft reasoning plan and reverse mappings; it never generates Python or claims an assessed decomposition result.

## 8. V3 implementation

`travel_distance`, `/problem/travel-distance`: speed 12, time 2, expected `24\n`. Defaults: `speed`, `time`, `distance`. Stable steps: `travel_distance_step_first`, `_step_second`, `_step_store`, `_step_output`; objective `travel_distance_objective_stored_product`. It uses the same verified connected workspace boundaries with separate content and problem-scoped attempts. Transfer is declared, not awarded. Direct entry retains safe Guided structure rather than assuming earlier orientation.

## 9. Arithmetic recogniser extensions

The existing Tree-sitter recogniser now selects `stored_input_product` and `*` for these authored profiles under `multiplication-structural-v1`. V1's `stored_input_sum` and `+` are preserved. Real Python Wasm grammar supplies source ranges, assignment/binary/call structure, identifier evidence and ordered dependencies.

Recognised alternatives include changed names, reversed inputs/operands, descriptive/Unicode names, parentheses, comments, whitespace and supported semicolon layouts. The concept chain must connect two numeric assignments to calculation, distinct storage and output. Source/version correlation and high-confidence evidence checks remain mandatory. Unsupported tuple assignment, aliases, larger expressions or unfamiliar constructs yield uncertainty/help; Run remains usable.

## 10. Next Step extensions

The unchanged selector/planner/application policies consume per-problem operator, names and fixed defaults. Empty source → one first assignment; one fixed input → only its missing counterpart; two inputs → one stored product; stored result → one print; complete source → no edit. Direct print is retained when storage is inserted.

Placement follows verified dependencies and safe statement boundaries. Names are reused; an incompatible default result name gets deterministic `_2`, `_3`, … suffixes without renaming learner bindings. One operation must reparse and advance exactly one step while preserving earlier steps and unrelated source. Syntax is prioritised; a uniquely constrained `answer=x*` completion requires explicit acceptance. Ambiguous repairs/runtime NameError correction return authored help. Exact Undo and stale guards remain unchanged.

## 11. Functional-assessment contracts

V2 expects exactly `12\n`; V3 exactly `24\n`. Both are fixed-script contracts with 5,000 ms runtime bounds. No trimming, numeric coercion, newline conversion or extra-output filtering is allowed. Current normal-Run evidence must match source, revision, attempt/problem/content, policy and run identity. Editing/Next Step/Undo invalidates earlier runtime authority; fresh Run is required. Exceptions and runtime failures fail independently of concept evidence. Trace replay is inspection, not a functional pass.

## 12. Concept-assessment contracts

`multiplication-assessment-v1` requires a coherent chain: two named numeric inputs → multiplication → distinct stored product → print of that stored name. Direct print and hard-coded output can pass functionally but fail conceptually. A supported product program using different fixed values can pass conceptually but fail the authored output contract. Exceptions do not erase independently established structure. Unsupported valid Python returns uncertain instead of a false concept FAIL. Help use changes assistance evidence, never these verdicts for identical program/evidence.

## 13. Foundations micros implemented

| Exact ID | Form | Primary skill / dimension |
|---|---|---|
| `micro_py_assignment_role` | Quick Select | `python_read_assignment` / concept |
| `micro_py_print_value` | Prediction | `python_read_output` / execution |
| `micro_py_statement_order` | Sequence | `python_predict_execution` / decomposition |
| `micro_py_two_assignments` | Prediction | `python_predict_execution` / execution |
| `micro_py_output_mapping` | Keyword Mapping | `python_read_output` / concept |

## 14. Variables micros implemented

| Exact ID | Form | Primary skill / dimension |
|---|---|---|
| `micro_var_stored_information` | Quick Select | `identify_information_to_store` / concept |
| `micro_var_calculation_mapping` | Keyword Mapping | `store_calculated_result` / decomposition |
| `micro_var_input_process_output` | Sequence | `store_calculated_result` / decomposition |
| `micro_var_reassigned_value` | Prediction | `update_value` / execution |
| `micro_var_direct_print_storage` | Quick Select | `store_calculated_result` / concept |
| `micro_var_arithmetic_state` | Manipulation | `trace_variable_state` / execution |
| `micro_var_assignment_before_use` | Bug Hunt | `create_assignment` / debugging/transfer |

Each carries authored prompt/action, feedback, skill references, prerequisites, pattern/context, dimension, before/after placement and Pulse metadata. Five are Pulse-eligible with prior untimed practice required; no timed Pulse is implemented.

## 15. Renderer/evaluation architecture

Pure `evaluateMicro` validates categorical field responses, explicitly numeric responses and constraint-based card order. Equivalent finite decimal spellings such as `7`, `7.0`, ` 7 ` are accepted for marked numeric answers; unrelated extra answers, non-finite values and expressions are rejected. The sequence with two inputs accepts either prerequisite-compatible input order.

The reusable client renderer is composed only in `/inspect/micro-interactions`, an untimed content inspection harness. It provides all six forms without Session selection or eligibility claims. Bounded fixture composition accepts only authored numeric choices. Manipulation and Bug Hunt must execute their current fixture through the actual worker before reasoning is checked; trace locals and the real NameError are visible. No fabricated runtime data is used in browser tests.

## 16. Deterministic feedback

Authored correct/incorrect feedback explains the specific role, state transition, dependency, stored-result distinction or repair. It is repeatable and zero-LLM. Feedback never mutates workspace source, fabricates a Hint or changes mastery. Mapping and V2 annotation produce authored reasoning only.

## 17. Validation rules and result

Strict schemas reject malformed records and unknown fields/forms/dimensions. Validation checks unique IDs, references, required objectives, non-overlapping phrase anchors, mapping/pseudocode/step agreement, all five Hint categories, step/logic/skill graph cycles, exact compatibility records, canonical-only new content, sequence cycles/cards, complete field answers, bounded fixture substitutions, exact profiles and fixed output/timeout, presentation links and transfer integrity.

`npm run validate:content` passed: nine canonical skills, two compatibility records, three workspaces, twelve micros and one declared transfer; original expectation/synthetic fixtures and five teaching-error explanations also passed. The output explicitly labels the bundle partial and the later Session inventory deferred.

## 18. Transfer declaration

Shopping subtotal → travel distance shares `combine_store_display` while context, quantities, units, vocabulary and result purpose change. Source/target existence, matching pattern and distinct contexts are validated. Browser metadata identifies the declaration. No mastery, successful-transfer award, recommendation, Session insertion or scaffold adaptation is inferred.

## 19. Persistence compatibility

Existing IndexedDB schema and continuity/lifecycle boundaries are reused. Exact source and Hint/Next Step history restore within each problem; source/evidence isolation is tested between V2/V3. Plans, consent, undo capabilities, runtime and replay authority remain transient. Historical descriptive findings preserve the correct assessment tag and reject a tag from the wrong problem policy. Older V1 records keep their original tags. Annotation/micro responses are not persisted or promoted. There is no cloud/account/Supabase work.

## 20. Accessibility

New flows use labelled controls, native selects/inputs, keyboard-activatable buttons, Sequence movement buttons and readable live/status feedback. Browser tests exercise forward/reverse mappings, all five Hints, Next Step, Undo, Run, repair consent, replay, Stop, micros and V2 annotation using keyboard interactions. Existing keyboard/focus regressions remain unchanged. This is desktop Chromium flow verification, not full WCAG certification or novice usability research.

## 21. Dedicated M1.1 unit/integration tests

`npm test -- tests/unit/m1-content.test.ts tests/unit/m1-arithmetic.test.ts`: **67/67 passed**, two files, exit 0 (355 ms). Content/evaluation/annotation coverage: 31; arithmetic real-parser/profile/assessment/planning/persistence coverage: 36. Determinism, supported alternatives, uncertainty, source preservation, collision handling, direct print, constrained repair, stale proposals/plans/evidence and exact output distinctions are covered. Typed unit runtime fixtures test policy; real runtime is separately exercised in production-browser tests.

## 22. Complete unit/integration total and static checks

`npm test`: **715/715 passed across 19 files**, exit 0 (638 ms): all 648 unchanged prior tests plus 67 M1.1 tests. Typecheck passed; lint passed with zero warnings. No test was deleted, skipped, disabled or weakened.

## 23. M1.1 production-browser tests

Dedicated production command: `npm run test:e2e -- tests/e2e/m1-micros.spec.ts tests/e2e/m1-workspaces.spec.ts --max-failures=0`.

**26/26 passed**, zero failures/skips, exit 0, 51.7 seconds: twelve micro tests and fourteen workspace tests. They exercise real editable Monaco, Tree-sitter, worker Run/replay, separate results, actual exceptions, infinite-loop responsiveness/Stop/restart, guarded edits/consent/Undo, exact source preservation, stale results, assistance/reload isolation, transfer metadata and annotation.

## 24. Complete production-browser regression results

`npm run test:e2e -- --max-failures=0` completed: **199 total, 199 passed, 0 failed, 0 skipped**, exit **0**, duration **542,879.632 ms (9 minutes 2.880 seconds)** from the completed HTML report (console: 9.0 minutes). The HTML report records 199 expected results, zero unexpected/flaky/skipped tests and no retry-based passes. The interrupted 198-test run is not used as final verification. This fresh run used production `next start`, desktop Chromium, one worker and no retries. All 173 prior tests remain unchanged.

| Prior group | Required count | Final result |
|---|---:|---|
| Unit 13 learner UX | 27 | Passed |
| Unit 12 teaching errors | 22 | Passed |
| Unit 11 real trace replay | 18 | Passed |
| Unit 10 attempt lifecycle | 18 | Passed |
| Unit 9 local continuity | 19 | Passed |
| Unit 8 classification | 12 | Passed |
| Unit 7 dual assessment | 12 | Passed |
| Unit 6 learner Next Step | 8 | Passed |
| Unit 5 guarded application/Undo | 7 | Passed |
| Unit 4 safe planning | 4 | Passed |
| Unit 3 read-only selection | 3 | Passed |
| Unit 2 recognition | 5 | Passed |
| Unit 1 mapping/Hint | 5 | Passed |
| Phase 1 infrastructure | 13 | Passed |
| Prior total | 173 | Passed |
| M1.1 | 26 | Passed |
| Complete total | 199 | Passed |

## 25. Production build and diff sanity

Final `npm run build` **passed**, exit 0, after the final application/test source was established. Prepared same-origin Monaco/parser/Wasm/Pyodide worker assets, compiled, type-checked and generated static routes `/`, `/_not-found`, `/inspect/micro-interactions`, `/problem/add-two-numbers`, `/problem/shopping-subtotal`, `/problem/travel-distance`. Dedicated and full browser runs use this artifact, not `next dev`.

Tracked whitespace check and protected-file checks passed before browser verification. Final tracked/untracked whitespace, line-ending and scope audit passed. All twelve micro IDs and 108 metadata fields (topic, primary/secondary skills, form, dimension, prerequisites, pattern, context, Pulse) match the frozen inventory. Documentation links, code fences and all twenty-eight requested report sections were checked. No dependency install, new dependency, deployment or application-side debug logging is intended; generated artifacts stay ignored. No current security audit was requested/run in this continuation; historical audits are not claimed as a new result.

## 26. Known limitations and strict scope

- Only the frozen M1.1 partial registry, Foundations/Variables skills, V1 preservation, V2/V3, five Foundations and seven Variables micros, reusable deterministic renderer/evaluation, required arithmetic generalisation and transfer declaration are included.
- Recognition is conservative straight-line binary arithmetic, not general Python understanding. Supported semicolon source may be recognised yet receive safe planner fallback when insertion placement is ambiguous. Aliases, larger expressions, functions or unfamiliar constructs may remain uncertain; Run stays available.
- Input roles retain the existing data-flow/source-order binding for interchangeable operands; recognition does not infer real-world meaning from learner variable names. Fixed targets check these scripts, not arbitrary-input correctness. Exact stdout and concept checks remain independent. Direct print plus newly inserted storage can temporarily leave the stored-result output objective incomplete.
- Direct V3 entry retains Guided cues; prior orientation, eligibility and reduction of automatic cues are not implemented or claimed. The transfer relationship is not proof of a learner's independent transfer.
- Micros are independently inspectable, untimed and ephemeral. No Session assembly, eligibility enforcement, micro evidence persistence, timed Pulse, mastery or adaptive scaffolding is added. V2 annotation is an ephemeral reasoning draft, not an automatic assessed dimension.
- Local continuity is browser-only; storage limits/failures and competing tabs retain existing explicit behavior. There is no cloud backup or account sync.
- Real workers protect responsiveness but are not hardened security sandboxes. Browser checks are local production Chromium, not deployment/other-browser/mobile verification or novice research.
- Loop curriculum, A1/A2 averages, Session planner/UI, mastery, scaffold adaptation, cloud/Supabase, new topics, Conditions, Functions and Focus Mode are absent. Existing arbitrary Python Run can execute a loop fixture for Stop testing; this does not implement Loop curriculum. Zero LLM calls/dependencies remain.

## 27. Git working-tree status

Approved curriculum documents were committed/pushed as **`b4e7b904a8668b4449fe90bce4afa496d90eb0ec`**, `docs: freeze v0.1 curriculum and content inventory`. Resume inspection found local `main` tracking `origin/main`, HEAD at that commit, nothing staged, valid M1.1 work intact and no application test/build process still running. Old generated reports required no destructive cleanup and were replaced by normal test commands.

Final verification: local `main` tracks `origin/main`; local HEAD, `origin/main` and GitHub `main` all remain at **`b4e7b904a8668b4449fe90bce4afa496d90eb0ec`**. There are **19 modified tracked files and 21 untracked new files**, listed above, with **nothing staged**. M1.1 remains **unstaged, uncommitted and unpushed**. Protected documents, dependency pins and authored V1 policies remain unchanged. No application test/build server remains active after verification; generated reports/assets stay ignored.

## 28. Stop boundary and exact next batch

**M1.2 has not begun.** Stop for product-owner review of M1.1. Only after approval, the next proposed batch is **M1.2 — Loops + builtin averages**: frozen L1–L4/A1–A2 and eight Loop micros, remaining registry/pattern/context declarations, explicit loop/boundary recognisers/planners/assessment and average objectives kept separate from explicit accumulation. It must preserve fixed non-empty dataset contracts, one-action edits, actual trace/Run/Stop, conservative uncertainty and all existing regressions. The later M1.3 is the complete bundle audit, not an extra curriculum batch. No Session/UI/mastery/Focus/cloud scope is implied.
