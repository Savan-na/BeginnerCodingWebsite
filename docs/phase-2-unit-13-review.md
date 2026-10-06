# Phase 2 Unit 13 review: First Learner UX Simplification and Interaction Repair

Review date: 7 October 2026 (Australia/Brisbane).

**Unit 13 is complete for review:** all 648 unit tests and all 173 production-browser tests passed. Unit 13 is unstaged, uncommitted and unpushed. Focus Mode is postponed; Unit 14 has not begun.

Authority: explicit product-owner Unit 13 UX decisions, the [root canonical specification](../Product_Specification_v1.0.md) (Sections 8–10, 12.6–12.7, 15.7, 20–22; first-workspace AC-02/07–19/25/27–29), AGENTS and the unchanged approved V0.1 policy. This is the normal learner workspace correction pass, not V0.1 release completion.

## 1. Changed files

Created:

- `content/schema/learner-presentation.ts`
- `content/variables/add-two-numbers-presentation.ts`
- `lib/contracts/learner-inspection.ts`
- `lib/presentation/runtime-view.ts`
- `lib/presentation/next-step-feedback.ts`
- `tests/unit/learner-ux.test.ts`
- `tests/e2e/learner-ux.spec.ts`
- `tests/e2e/learning-evidence.ts`
- `docs/unit-13-legacy-test-conflicts.md`
- `docs/architecture/unit-13-learner-ux.md`
- `docs/phase-2-unit-13-review.md`

Materially changed production/documentation files:

- `app/globals.css`, `app/problem/add-two-numbers/page.tsx`
- `features/problem/problem-workspace.tsx`
- `features/code-editor/code-workspace.tsx`, `features/code-editor/python-editor.tsx`
- `features/next-step/next-step-panel.tsx`
- `features/hints/hint-panel.tsx`
- `features/assessment/assessment-results.tsx`, `features/attempt/attempt-result.tsx`
- `features/debugger/trace-panel.tsx`
- `features/teaching-errors/teaching-error-panel.tsx`
- `features/persistence/local-save-status.tsx`, `features/persistence/local-data-controls.tsx`
- `scripts/validate-content.ts`, `README.md`

Reported legacy presentation migrations: `tests/e2e/assessment.spec.ts`, `attempt-classification.spec.ts`, `authored-problem.spec.ts`, `learner-next-step.spec.ts`, `local-attempt.spec.ts`, `local-lifecycle.spec.ts`, `teaching-errors.spec.ts`, `trace-replay.spec.ts`. Readiness-label-only changes: `edit-application.spec.ts`, `edit-planner.spec.ts`, `next-action.spec.ts`, `semantic-recognition.spec.ts`. Three teaching-action label assertions changed in `tests/unit/teaching-error-ui.test.ts`.

No semantic recogniser, selector, planner, transaction/undo port, learner flow, assessment/classification policy, worker/runtime implementation, persistence schema/coordinator, original problem/Hint registry, dependency/lockfile or Phase 1 browser test changed. Generated build/vendor/browser artifacts remain ignored.

## 2. Before/after learner hierarchy

Before: long logic/dependency paragraphs and pseudocode paragraphs above code; repeated saving explanations; right-pane Why far from its control; continuously changing assessment/classification before output; idle Debug instructions; permanent disabled Undo/Stop; raw assistance histories; parser diagnostics below.

After: left problem phrases → five visual reasoning nodes → optional Anatomy/full contract; centre compact pseudocode → Hint → labelled editable Python with Run/Step Through → Next Step and adjacent outcome/Why/repair → local-save status/data controls; right quiet Output & errors until action, then current output/error and evidence-based checks or prominent actual replay. Persistent prose is replaced by native disclosures where appropriate.

Visual inspection used production screenshots of initial, Run, Next Step and Step Through states. The initial 1366×768 view exposes the problem, logic, editor, Run, Hint, Next Step and Step Through without reading instructional paragraphs; visible text is under 300 words. The editor moved from baseline y≈1295 to y≈462. Initial whole-page height reduced from approximately 2479 to 1171 pixels at that viewport. Exact heights can vary with content, fonts and viewport.

## 3. Programming Logic

The authored schema/version 1 profile `addition_learner_presentation` references `add_two_numbers` content version 1. Input / Input / Process / Store / Output use restrained semantic colours plus explicit role labels and arrows. Process and Store both map to original `add_logic_sum`; this visual separation does not split the atomic stored-sum semantic step or add assistance actions. Keyboard forward/reverse phrase mapping remains available, including both addition and storage meanings.

## 4. Pseudocode

The four authored lines are `SET first_number`, `SET second_number`, `result ← first_number + second_number`, `PRINT result`. They reference the existing four pseudocode IDs. Default names illustrate meaning and do not impose learner names. No fixed numeric Python assignment or executable full Python answer is revealed by opening logic/pseudocode. The original problem graph, concept objectives, execution contract and Hint content/classification remain unchanged.

## 5. Removed learner diagnostics

No Hint/Next Step event timeline, applied/revealed counter, repeated saved-help provenance paragraph or parser syntax-tree inspection is rendered in the normal learner UI. Internal metadata remains in typed records rather than learner prose. The root infrastructure inspection route retains its existing diagnostic surface.

## 6. Retained internal evidence

Actual Hint category/strength/band/reveal records and Next Step request/resolution/exposure/application/repair/undo/redo/rejection histories remain intact. The unchanged attempt policy and local continuity receive the same records. A read-only local `readLearningEvidence()` property returns a structured clone of actual current assessment, classification, teaching state and assistance history for tests/audit. It has no editing, execution, acceptance or persistence capability, no network destination and no hidden DOM timeline.

## 7. Before Run

“Run your code to see the result.” No current stdout, comparison, functional/concept result or attempt label is mounted. Typing still triggers internal deterministic semantic analysis, but creates zero Python workers/executions and no observed output. Reload/new-attempt boundaries start quiet even if compatible source/help are restored.

## 8. After Run

The hierarchy is raw program output/Python error → runtime status → prominent Expected vs Observed → separate Functional result → Concept result → current-attempt label. Raw Python errors and current authored teaching explanations remain visible. Detailed assessment/classification reasons and exact stdout-comparison policy remain accessible in disclosures. Functional comparison still requires exact `15\n`; extra output/whitespace never silently passes.

## 9. After source edit

Current findings/comparison disappear; the pane says “Code changed — Run again to check this version.” Raw earlier output/error can be expanded under “Earlier result,” clearly historical. Revision-aware existing correlation rejects old success, including exact text restoration through Undo. No automatic execution occurs. Fresh Run restores current checks.

## 10. Next Step defect evidence

Actual baseline production reproduction used real Monaco, Tree-sitter and the approved engine. A normal click successfully added `first_number = 5\n`; a silent engine no-op was not reproduced. The measured UI defect was poor placement: the editor initially started y≈1295, and after activation Why was approximately 1050 pixels above the scrolled viewport. The status/edit were visible after the browser scrolled to the control, but the teaching explanation was detached. This is demonstrated evidence for a visibility defect; the precise cause of the product owner's original no-response instance remains unknown.

## 11. Corrected Next Step

The feedback and exact repair/Why context are adjacent to the control. Browser coverage checks the explanation and real code highlight in the viewport immediately after click, without first scrolling to Why. Each request yields one applied action, acceptance-required repair, authored Hint fallback, structural completion or readable failure/retry state. Failed same-origin module loading can Retry using a fresh URL and then apply a real step. Unexpected request rejection is surfaced rather than becoming an unhandled silent UI failure. Existing engine freshness, bounded analysis and transaction safety remain authoritative.

## 12. Feedback

Successful application says “Next step added”; completion says “No further structural step. Run to check.” Repair and Hint outcomes are concise and preserve their distinctions. Why remains keyboard-operable and authored. Busy feedback describes checking one step without exposing internal event phases. Unknown detailed safety failures are preserved verbatim rather than obscured by generic success text. Manual edits do not scroll the page back to old assistance.

## 13. Undo visibility

Undo Next Step exists only for an eligible exact receipt. Application reveals it; consuming it or making an invalidating manual edit hides it. Native sequential undo/redo, preserved exposure history, exact prior source/selection and stale receipt rejection remain unchanged. Disappearing Undo/repair controls return focus to the stable Next Step control.

## 14. Stop visibility

Learner Stop exists/enables only during worker loading/running. Idle/terminal states remove it; Stop returns focus to Run. Real infinite-loop termination, fresh-worker restart, hard deadlines and stale worker callback rejection remain unchanged. Phase 1's root inspection route intentionally retains its original disabled idle Stop assertion.

## 15. Rename

Learner `Debug` is now `Step Through`; the authored-error action is `Inspect with Step Through`. Internal execution mode and replay policy identifiers are unchanged. This explicitly describes captured trace replay, not live paused execution.

## 16. Step Through presentation

Replay is the leading right-pane surface after explicit capture. The initial selected event is the first actual mappable `line` event with an actual Monaco highlight, event position/text and table of captured variables. Earlier call/prefix events are retained and reachable with Previous; no event is fabricated or reordered. Empty/unmappable source keeps an honest unsupported state. No breakpoints, red dots, continue-to-breakpoint, step-over/into/out or watches are introduced.

## 17. Variables

A semantic table has Variable and Current value columns, row headers and a caption. Values are the existing real bounded captured representations. Missing captured names show “Not created yet”; a real None displays `None`. A disclosure explains frame/capture limits and that pre-line events show state before execution. No value is inferred from source or a reference answer.

## 18. Previous/Next

Each activation moves exactly one captured event. Position, current line, Monaco highlight and variables follow that event. Prefix events and both boundaries remain covered; navigation does not execute Python, edit source or manufacture a mapping. Source edits clear trace authority and overlays, including Undo returning old text.

## 19. Play/Pause

Play advances the same immutable event sequence at the existing interval, with the original reduced-motion slower pacing. Pause stops replay movement only. End-of-trace stops playback; obsolete timer IDs cannot advance a newer replay. No second worker execution or source change occurs during playback.

## 20. Source preservation

Mappings, Hint, rendering, result gating and replay never edit source. Next Step alone still uses the approved guarded one-operation planner/application boundary; repairs need explicit consent. Exact unrelated comments, whitespace, Unicode identifiers and alternative learner names remain preserved. Rendering and inspection do not replace source or impose canonical answer formatting.

## 21. Assessment/classification invariance

Functional and concept policies remain separate and unchanged. Direct print/hard-coded output still pass functionally but fail the storage objective; supported concept structure can fail functionally; unfamiliar valid forms stay uncertain. Assistance history affects attempt classification only, never identical-source verdicts. Step Through itself adds zero code-revealing help and is unavailable as normal-Run authority. Independent / Guided Independent / Supported thresholds are unchanged.

## 22. Persistence invariance

No IndexedDB schema, source-save cadence, compare-and-swap, archived/reset/export/deletion scope or recovery policy changed. Reload preserves only authorised source/help; it does not revive current Run, trace, teaching authority, acceptance or Undo capabilities. Safety dialogs, safe default focus, cancellation, conflict recovery and honest pending/local-only status remain intact. Saving/backup details moved into disclosure; no cloud backup is implied.

## 23. Accessibility and hands-on UX check

Native buttons/disclosures, keyboard mapping, tab focus, live announcements, dialog Escape/cancellation and colour-independent semantic labels remain. The value table adds semantic headers/caption. Removed Undo/Stop controls restore focus to stable actions. Reduced motion retains slower reading intervals without animation.

The seven-question first-beginner visual check:

| Question | Visible answer |
|---|---|
| What problem? | Title and underlined left-pane prompt |
| Rough logic? | Five labelled flow nodes and four compact pseudocode lines |
| Where to write? | Centre Python source heading and real editable Monaco |
| How to run? | Run beside the source heading |
| Where is output? | Right Output & errors, quiet prompt before Run |
| What if stuck? | Hint above code, Next Step directly below it |
| How to inspect? | Step Through beside Run, then actual highlighted replay |

Production screenshot inspection finds no obvious internal engineering/event prose in the default view. This is visual/keyboard verification, not a novice research study or a full accessibility/deployed-browser release certification.

## 24. New Unit 13 verification

27 pure/static unit tests and 27 production-browser scenarios cover authored profile validation, compact source-free pseudocode, visible-result freshness, first real line, captured None/missing states, evidence invariance, lack of internal timelines, quiet pre-Run UI, typing without execution, output/error hierarchy, stale collapse, every Next Step outcome, failure Retry, actionable Undo/Stop, no debugger affordance, replay navigation/values/playback, keyboard focus, source preservation and unchanged classification. The extra scroll regression ensures manual edits do not jump back to prior help.

## 25. Complete unit suite

648 passed across 17 files: 621 prior tests plus 27 Unit 13 tests. The only prior unit assertion changes are the three explicitly reported learner action-label checks. Typecheck, lint (zero warnings) and content validation passed on the latest implementation; the new presentation is included in validation.

## 26. Production-browser result

**Final complete production-browser run: 173 passed in 8.4 minutes, exit code 0.** The affected teaching-error suite plus all new UX tests also passed separately: 49/49 in 1.8 minutes. There were no skipped tests or retries.

The first complete production run finished with 168 passed and four failures, all from one obsolete hidden unavailable-panel assertion in Unit 12 after quiet reload/new-attempt/recovery. The exact conflict was reported before migration. It now checks the actual teaching policy state/source plus no visible explanation/highlight/raw error restoration. All safety requirements remain. The successful final run supersedes that failed attempt; it does not erase the failure history.

## 27. Every prior regression group

All groups completed successfully in the final production run:

| Group | Passed / required |
|---|---:|
| Unit 12 teaching explanations | 22 / 22 |
| Unit 11 trace replay | 18 / 18 |
| Unit 10 local lifecycle | 18 / 18 |
| Unit 9 local continuity | 19 / 19 |
| Unit 8 attempt classification | 12 / 12 |
| Unit 7 assessment | 12 / 12 |
| Unit 6 learner Next Step | 8 / 8 |
| Unit 5 guarded edit application | 7 / 7 |
| Unit 4 safe planning | 4 / 4 |
| Unit 3 read-only selection | 3 / 3 |
| Unit 2 semantic recognition | 5 / 5 |
| Unit 1 authored mappings/Hint | 5 / 5 |
| Phase 1 infrastructure | 13 / 13 |
| Prior total | 146 / 146 |
| Unit 13 UX | 27 / 27 |
| Complete total | 173 / 173 |

No browser test is deleted, skipped, retried, disabled or broadened to accept an imprecise result. Presentation migrations were reported with exact assertions before edits. Current normal-Run UI verdict assertions remain, with separate internal inspection for pre-Run/stale findings and assistance records. See the [conflict inventory](unit-13-legacy-test-conflicts.md).

## 28. Production build and other checks

Production `npm run build` passed, including local asset preparation, TypeScript and static routes `/`, `/_not-found`, `/problem/add-two-numbers`. The final browser suite used that production build, not the development server. Typecheck, lint with zero warnings, content validation, all 648 unit tests and tracked/untracked whitespace checks passed. No required local verification check remains unrun.

Dependency pins and lockfile are unchanged; zero LLM calls/dependencies are preserved. No dependency installation or deployment occurred. The authoritative root/policy files and core recogniser/selector/planner/application/assessment/classification/replay/runtime/persistence modules are unchanged.

## 29. Remaining limitations

- The original reported silent no-response engine instance was not reproduced. The offscreen teaching-context defect was reproduced and covered, with retry added for real bundle loading failure.
- Step Through opens on the first real line, which can be event 2 rather than event 1. Preceding actual events remain available. It remains bounded replay and is not a live debugger.
- Missing captured variables can reflect another frame or capture limits; the disclosure qualifies “Not created yet.” Values stay actual bounded representations.
- This presentation profile covers the existing one problem. No additional curriculum, content registry expansion, recommendation, session, authentication, cloud persistence or adaptive scaffolding was added.
- Chromium desktop production-local verification and expert visual inspection do not establish novice learning effectiveness, other-browser/mobile usability, deployment readiness or full accessibility certification.
- Optional Why/mapping/Hint/Anatomy details can expand the page. The default is substantially shorter, but the product owner should repeat the hands-on review before another feature is added.

## 30. Git checkpoint/state

Approved Unit 12 was staged completely after unchanged authority checks, committed and successfully pushed as **`4b2cef519175c7728132481e5eb364d35e4239c0`**, `feat: add deterministic beginner error explanations`. Local `main`, tracking `origin/main` and GitHub `main` matched, and the tree was clean before Unit 13.

Final state: local `main` tracks `origin/main`; both remain at `4b2cef5`. There are **28 modified tracked files and 11 new files**, all listed above. Nothing is staged, committed or pushed for Unit 13. The root specification, AGENTS, implementation plan and approved V0.1 policy are unchanged. Ignored generated assets/build/screenshots are not staged.

## 31. Exact next recommendation

Stop implementation and ask the product owner to repeat the seven-question hands-on review on `/problem/add-two-numbers`: start empty, use Hint and Next Step, Undo once, Run, edit and Run again, then Step Through/Previous/Next/Play/Pause. Gather a short observed novice walkthrough before adding another capability. After acceptance, seek explicit approval for a Unit 13 checkpoint and the next scoped unit. Do not automatically resume the postponed Focus Mode proposal. No Unit 14 work has begun.
