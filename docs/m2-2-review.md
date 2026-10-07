# M2.2 review: Full Learning Session Orchestration

Date: 7 October 2026 (Australia/Brisbane). **Complete for review: 988/988 unit/integration tests and 279/279 production-browser tests passed.** M2.2 remains uncommitted and unpushed.

Authority: [canonical specification](../Product_Specification_v1.0.md), [AGENTS](../AGENTS.md), approved V0.1 decisions and the explicit M2.1 approval/M2.2 instruction. Relevant specification: Sections 5?7, 14, 20?22; AC-01?06/25/27 foundations. This does not claim full V0.1/release acceptance. See [architecture](architecture/m2-2-session.md).

## 1. M2.1 checkpoint

Approved M2.1 was committed and pushed as **`d3fdecbd66e2aa74d8f55d3f3f649b313e7479f3`**, `feat: add interactive syntax and logic lab`. Local main, origin/main and GitHub main matched that commit; main tracked origin/main and the tree was clean before M2.2. Only approved M2.1 files were checkpointed.

## 2. Files created or materially changed

Created:

- `app/session/page.tsx`: session route and orientation shell.
- `app/inspect/infrastructure/page.tsx`: relocated unchanged infrastructure harness, relative import adjusted.
- `lib/contracts/session.ts`: strict versioned plan/task/event/storage contracts.
- `lib/session/planner.ts`: deterministic frozen-content selection and plan validation.
- `lib/session/state.ts`: pure progression, retries, meaningful events and restoration guards.
- `lib/persistence/session-store.ts`: native IndexedDB sessions/active pointer and compare-and-swap.
- `features/session/continuity.ts`: local/visit-only continuity and save feedback.
- `features/session/session-surface.tsx`: task composition, navigation and factual completion/review.
- `features/session/workspace-handoff.tsx`: actual attempt link, flush and same-session return.
- `tests/unit/session.test.ts`: 69 dedicated planner/state/continuity cases.
- `tests/e2e/session.spec.ts`: 11 dedicated production-browser scenarios.
- `docs/architecture/m2-2-session.md`: architectural and orientation decisions.
- `docs/m2-2-review.md`: this report.

Modified:

- `app/page.tsx`: guest Welcome replaces infrastructure entry.
- `app/layout.tsx`: current learner metadata; Monaco stylesheet no longer global.
- `app/globals.css`: Welcome focus/entry and handoff styling.
- `features/code-editor/python-editor.tsx`: stylesheet loaded with the real editor.
- `features/interactions/micro-inspector.tsx`: reusable renderer accepts session drafts/submissions/restoration; inspector remains available.
- `features/interactions/code-arrange-lab.tsx`: optional session scope and Finish callback; all existing Lab behaviour retained.
- `features/problem/problem-workspace.tsx`: optional session handoff composition beside the same full workspace.
- `lib/persistence/code-arrange-store.ts`: optional session-prefixed Lab keys; standalone keys unchanged.
- `scripts/validate-content.ts`: 10/13/15 session witnesses and current validation messages.
- `tests/e2e/infrastructure.spec.ts`: **only** setup URL `/` ? `/inspect/infrastructure`; every assertion unchanged.
- `README.md`: approved checkpoint, current routes/session and scope.

Canonical specification, AGENTS, approved initial policy, implementation plan, dependency pins/lockfile and all authored content/learning policies remain unchanged. No curriculum was created, renamed, cloned or replaced.

## 3. Session-plan contract

Schema 1 pins bundle `v01-m1.3-m2.1`, policy `session-orchestration-v1`, exact seed, normalized eligibility and ordered task records. Tasks pin content ID, content version 1, presentation version 1, kind and existing form. Session records own UUID, revision, current index, latest task snapshots, start/completion timestamps and capped meaningful events. No mastery or overall correctness field exists.

## 4. Seeded planner

Pure editor/React-independent hash ranking and bounded backtracking use frozen registry/graph references. Same registry, seed and effective eligibility produce the same ordered plan without mutating inputs. Different seeds can choose different valid paths. Eligibility includes explicit topics, supported prior orientation, declared transfer sources and exclusions; it contains no inferred weakness/mastery.

## 5. 10?15 task enforcement

Plan schemas and validators enforce exact requested lengths in 10?15. Invalid lengths reject; insufficient/constraint-incompatible pools return typed `content-shortage`, never shorter sessions or cloned prompts. Tests cover 10, 13 and 15. The current guest UI uses the safe 13-task Variables path; broader scopes/lengths are pure planner capabilities, not an adaptive selector.

## 6. Form-cap enforcement

At most three occurrences of every existing form, validated during selection and restoration. Code Arrange remains **Sequence**, not a renamed extra allowance. Exactly one substantial workspace and distinct content IDs are enforced; the Lab and full-workspace presentation of one content ID cannot both fill the same session.

## 7. Prerequisite ordering

Declared micro entry requirements and workspace skill prerequisites are checked against explicit prior orientation plus instruction reviewed earlier in the plan. Workspace entry also requires Foundations output/prediction orientation, at least three prior short tasks and a same-pattern recognition/decomposition primer. This follows M1.3's supported-orientation witnesses. Explicit review grants orientation, not successful construction, a completed skill or independent transfer qualification; merely opening an item does not advance the session.

## 8. Deterministic first-session path

Approved witness A, with full Lab A for statement order:

`micro_py_assignment_role` ? `micro_py_output_mapping` ? `micro_py_print_value` ? `micro_py_statement_order` (Code Arrange) ? `micro_py_two_assignments` ? `micro_var_stored_information` ? `micro_var_assignment_before_use` ? `micro_var_calculation_mapping` ? `micro_var_input_process_output` ? `shopping_subtotal` (full workspace) ? `micro_var_reassigned_value` ? `micro_var_arithmetic_state` ? `micro_var_direct_print_storage`.

Forms: Quick Select 3; Prediction 3; Keyword Mapping 2; Sequence 2; Bug Hunt 1; Manipulation 1; Problem Workspace 1. Recognition, mapping, prediction and decomposition precede implementation. No blank-editor-first demand.

## 9. Welcome entry

`/` provides one primary keyboard-operable guest action, ?Try a learning session?. One Enter reaches the first meaningful question. No account prompt, Monaco model, editor assets or Python Wasm initialization is required for entry. Existing sessions resume via the stored active pointer; completed sessions offer factual review and explicit Start another session.

## 10. Session route/state

`/session?id=<UUID>` identifies the stable active or completed session. `/session?start=1` starts/resumes; explicit `?new=1` creates a fresh seed/session. History replacement preserves a stable session URL. State policy owns start, draft, submit, actual attempt link, finish and navigation; page components do not calculate learner evidence.

## 11. Micro renderer integration

The same declarative renderer handles Quick Select, Sequence, Prediction, Keyword Mapping, Bug Hunt and Manipulation. Optional callbacks save current fields/order and meaningful submissions. Existing authored feedback and real fixture execution remain authoritative; required execution gates remain. Internal inspection metadata is hidden in the learner session, still available in the existing inspection harness. Finished responses are reviewable and protected from answer changes.

## 12. Code Arrange integration

The same M2.1 Lab component retains rectangular cards, ordering, indentation, keyboard controls, real Play, actual trace/state/stdout, productive failure and independent arrangement findings. The selected short presentation has a session-scoped storage key. B/C remain supported planner presentations when structurally eligible; supplied code never grants loop-construction or syntax-recall evidence.

## 13. Practice Timer integration

Count-up only, using the existing timing policy. Finish is explicit and freezes time; replay Pause does not finish the activity. No timeout, auto-submit, speed grade or elapsed-time eligibility authority was added. Stored elapsed/finished state is bounded; execution/trace remains transient on reload.

## 14. Problem Workspace integration

The session enters the existing shopping subtotal problem route with a session query parameter. The same Monaco, Hint, Next Step, Run/Stop, Step Through, teaching errors, separate assessments, attempt policy and local continuity are retained. No duplicate simplified workspace or changed learning policy was introduced.

## 15. Workspace return

Entry flushes session changes before navigation. The actual local attempt ID is linked on load. Explicit return flushes the existing workspace continuity, records task finish and returns to the same session/index/plan. Prior source/help remain in that attempt; review does not reset or erase them. Finishing/leaving a task is not a claim of functional/concept success. Starting a new attempt remains the existing explicit workspace lifecycle; a finished task's review still permits session return. Back/reload preserve the session.

## 16. Local session persistence

Native IndexedDB in the existing product database/store, with session and active-pointer prefixes. Latest draft saves debounce 350 ms; meaningful events save immediately. Revision compare-and-swap rejects competing tabs and deleted-record resurrection. Storage failure preserves visit-only memory with honest warnings; full reload cannot retain unavailable-storage memory. Scoped Lab records and workspace records keep their existing independent save feedback. No cloud/account/server telemetry was added.

## 17. Content-version pinning

Bundle/schema/policy/content/presentation versions and all references/plan constraints validate before restoration and writes. Unknown field IDs, malformed card order, invalid task-state kinds or skipped predecessors reject. Incompatible records remain untouched; they are not reinterpreted or silently migrated to a new plan. Restored sessions do not rerandomize.

## 18. Interaction/session events

Meaningful local events: `session_started`, `interaction_started`, `interaction_answered`, `interaction_finished`, `workspace_attempt_linked`, `session_completed`. Submission records bounded responses/correctness; Lab Finish records separate arrangement findings and bounded elapsed time. Workspace links actual source/assistance storage through attempt identity. Events cap at 256 with explicit `eventsCapped`; saturation never erases earlier events or creates unlimited history.

## 19. Privacy/no fine-grained telemetry

No per-key, drag-coordinate, movement, timer-tick or replay-frame event stream. Only latest unfinished snapshots and meaningful responses/actions are persisted. No remote analytics or LLM calls. Raw workspace trace/runtime authority stays transient; learner source remains private in its existing local boundary.

## 20. Retry/feedback

Incorrect micro feedback remains on the current task. Editing clears its current submission/feedback; Check records a new meaningful response. Authored reasoning feedback precedes the explicit reviewed Continue action. Lab supports real productive failures and revision until explicit Finish. Incorrectness or elapsed time cannot auto-advance.

## 21. Progress/navigation

Visible `n of 13` plus form/title orients the learner without grading. Previous reviews finished work; forward navigation cannot skip unfinished predecessors. Continue/Finish session availability follows explicit state, not hidden timer rules. Workspace and Lab Finish are learner-controlled; after returning/finishing, the learner chooses Continue.

## 22. Factual end-of-session review

All explicit task finishes set one completed timestamp/event. The surface reports finished task count and encountered forms, with each completed task available to review. No total score, mastery percentage, promotion, capability inference or adaptive summary appears.

## 23. Accessibility

Keyboard browser evidence covers Welcome Enter, Check/retry, task navigation, card movement/real Play/Finish, workspace entry/Run/Step Through/return and session completion/review. Controls retain labels, visible focus and text/status feedback; colour is not the only state signal. Practice Timer is not an every-second live announcement. No screen-reader audit or novice study is claimed; these remain release verification.

## 24. No mastery implementation

No No Evidence/Exploring/Developing/Reliable/Independent skill states, mastery aggregation or scaffold adaptation were introduced. Existing attempt classification remains unchanged inside the reused workspace and must not be interpreted as a session-level mastery award.

## 25. No adaptive recommendation

Seeds, explicit structural eligibility, prerequisite review and safe initial ordering select content. No learner weakness inference, automatic transfer award, evidence-triggered rematch or final summary policy exists. Exactly one substantial workspace remains the standard-session contract.

## 26. Dedicated M2.2 unit/integration tests

**69/69 passed.** Planner lengths/reproducibility/40 seed witnesses/variation/caps/identity/prerequisites/shortage/version rejection; explicit progression/retries/finish/completion/bounded events; restored latest drafts/plan/seed; compare-and-swap conflicts; save failure, invalid restoration structures and same-visit rejection of a confirmed deleted record. Production storage is additionally exercised by browser tests.

## 27. Complete unit/integration suite

**988/988 passed across 23 files**, including all **919 prior tests**. Exit code 0; no prior unit tests changed, skipped or removed.

## 28. Dedicated production-browser tests

**11/11 passed** against production `next start`, exit code 0 (25.2 seconds). Welcome with no heavy assets/account; retry/review; pinned reload/draft; full real Lab/timer; complete keyboard 13-task journey with actual workspace Python stdout `12\n` and actual Step Through; incomplete-workspace help/source continuity; no skip/time authority; two tabs; incompatible version; unavailable storage; bounded meaningful events and deleted-record rejection.

Two earlier test-development failures were resolved honestly: the no-heavy-assets check found global editor CSS loading (now scoped to Monaco), and keyboard Enter was sent before Lab controls became enabled (the new test now explicitly waits for enabled controls). Failed/interrupted runs were not counted as completed gates.

## 29. Complete production-browser suite

**279/279 passed across 20 files** against the final production build, exit code 0, **12.9 minutes**. This includes 11 M2.2 tests and all 268 retained prior regressions. A first full run also passed 279/279; the suite was rebuilt and repeated after the final deletion-cache fix. Interrupted/failed development runs were not counted.

## 30. Prior regressions

All retained prior scenarios passed; no assertions were weakened, skipped or deleted. Only the Phase 1 setup URL changed to the relocated identical harness.

| Retained suite | Passed |
|---|---:|
| Phase 1 infrastructure | 13/13 |
| Unit 1 authored problem/mapping/Hint | 5/5 |
| Unit 2 semantic recognition | 5/5 |
| Unit 3 read-only next action | 3/3 |
| Unit 4 safe-edit planning | 4/4 |
| Unit 5 application/undo | 7/7 |
| Unit 6 learner Next Step | 8/8 |
| Unit 7 separate assessment | 12/12 |
| Unit 8 attempt classification | 12/12 |
| Unit 9 local continuity | 19/19 |
| Unit 10 local lifecycle | 18/18 |
| Unit 11 real trace replay | 18/18 |
| Unit 12 teaching errors | 22/22 |
| Unit 13 learner UX | 27/27 |
| M1.1 micros/workspaces | 26/26 |
| M1.2 loop/average micros/workspaces | 52/52 |
| M2.1 Code Arrange | 17/17 |
| Total retained prior regressions | **268/268** |

## 31. Build and other checks

Typecheck passed; lint passed with zero warnings; content validation passed (17 skills, 9 workspaces, 20 micros, 3 transfers, 3 Code Arrange presentations and 10/13/15 session witnesses). **Production build passed**, exit code 0: 16 static pages including not-found, Welcome, Session, infrastructure inspection and all existing learning routes. Dependency pins/lockfile are unchanged; a new dependency/security-audit result is not claimed.

## 32. Whitespace/scope audit

`git diff --check` passed. All 24 modified/new files were checked for trailing whitespace: zero violations. Eleven tracked files are modified and thirteen files are new. The relocated infrastructure harness is byte-equivalent after the sole relative-import adjustment. Existing test assertions are unchanged; all prior unit/test files remain unchanged except the documented single setup URL. Canonical specification, AGENTS, approved decision records, implementation plan, dependency pins/lockfile and authored content/policies show no diff. No staged files, new dependency or excluded feature.

## 33. Known limitations

- Guest entry currently presents the safe 13-task Foundations/Variables path; generic planner tests support 10/15 and broader explicit eligibility, but no adaptive/topic selection UI is claimed.
- Reviewed orientation follows approved M1.3 supported witnesses; it does not establish skill mastery. Novice review remains necessary before claiming pedagogy validated.
- Bounded deterministic search and a finite pool cannot guarantee every requested scope/novel session. Unsupported pools fail instead of cloning.
- Local storage can fail or lose unsaved work on abrupt shutdown. Visit-only state survives same-tab SPA transitions, not full reload. Independent Session/Lab/workspace saves are not one cross-component atomic transaction.
- Raw Run/trace authority is never restored. Session records link existing attempts/source/help; no new historical assessment snapshot was added. M2.3 must use fresh/valid correlated evidence, not infer success from task finish.
- Event history has an honest saturation flag. A future evidence policy must account for incomplete/capped history.
- Legacy workspace export omits Session/Lab records as unsupported and reports omission counts. Complete export/cloud/retention belongs to M3/release gates. Product-wide shared-store deletion still applies.
- Production browser evidence is local Chromium only, not deployed/cross-browser/accessibility/ownership release acceptance.
- An optional historical workspace assessment-capture addition was rejected by automatic approval review, which identified it as deferred M2.3 evidence work. It was not applied or bypassed; existing source/help linkage remains in scope.

## 34. Git status

Local `main` tracks `origin/main`; HEAD and origin/main remain **`d3fdecbd66e2aa74d8f55d3f3f649b313e7479f3`**. The working tree contains the 11 modified tracked and 13 new M2.2 files listed in Section 2. Nothing is staged. **M2.2 has not been committed or pushed.** Generated assets/browser output remain ignored. The M2.1 checkpoint was verified against GitHub before implementation; no new remote checkpoint is claimed for M2.2.

## 35. M2 boundary and next activity

**M2.3 has not begun.** No M2.2 commit/push. Stop for review. Following approval/checkpoint, the next and final M2 batch is M2.3 ? Evidence + Summary + Rematch: pure evidence aggregation using actual bounded records, distinct skill/dimension/attempt/scaffold policies, factual evidence-based summary and eligible later-session rematch. It requires separate approval. There is no M2.4, and no cloud/account work is included here.
