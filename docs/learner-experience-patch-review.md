# Learner experience patch on the M3.2 working tree

Review date: 8 October 2026 (Australia/Brisbane).

Status: all available local verification completed. The full final production-browser suite passed 301/301 in 13.7 minutes, exit code 0. Nothing staged, committed or pushed. No new product phase or M4 work begun.

Authority: the Product Owner's focused patch request, read from the supplied attachment, and [the canonical specification](../Product_Specification_v1.0.md), Sections 2.4, 3, 5.1–5.3, 7.2/7.4, 20.2–20.3, 22.5–22.6 and AC-01/03/04/06/27. The explicit request changes the Welcome CTA to **Start Quick Practice** and requires an intro before the first task. This supersedes the older CTA wording while preserving the specification's at-most-two-action guest entry. No canonical document or learning policy was rewritten.

## Files changed by this patch

The current tree contains **42 changed files: 19 modified tracked files and 23 new files**. The existing M3.2 scope is 27 files; this UX patch touches 16 files. `tests/e2e/cloud-sync.spec.ts` belongs to both scopes, so it is counted once in the total. The baseline inventory is recorded in the pre-patch M3.2 review; these counts do not attribute all dirty files to the UX patch.

### Existing M3.2 scope preserved

Eight modified tracked files:

- `features/persistence/cloud-account.tsx`
- `features/persistence/local-attempt-session.ts`
- `features/session/continuity.ts`
- `lib/persistence/cloud/browser-session.ts`
- `lib/persistence/cloud/supabase-adapter.ts`
- `lib/persistence/code-arrange-store.ts`
- `lib/persistence/indexeddb-attempt-store.ts`
- `scripts/prepare-assets.mjs`

Nineteen new baseline files:

- `features/persistence/learner-data-controls.tsx`
- `lib/contracts/sync.ts`
- `lib/persistence/learner-memory.ts`
- `lib/persistence/idb-deadline.ts`
- `lib/persistence/cloud/device-delete.ts`
- `lib/persistence/cloud/import-history.ts`
- `lib/persistence/cloud/learner-export.ts`
- `lib/persistence/cloud/sync-browser.ts`
- `lib/persistence/cloud/sync-engine.ts`
- `lib/persistence/cloud/sync-policy.ts`
- `lib/persistence/cloud/sync-store.ts`
- `supabase/migrations/202610070002_sync_and_deletion.sql`
- `tests/unit/cloud-sync.test.ts`
- `tests/unit/cloud-sync-rls.test.ts`
- `tests/unit/cloud-sync-adapter.test.ts`
- `tests/unit/idb-deadline.test.ts`
- `tests/e2e/cloud-sync.spec.ts`
- `docs/architecture/m3-2-sync-and-controls.md`
- `docs/m3-2-review.md`

### UX patch scope

Modified presentation files:

- `app/page.tsx`: compact landing page.
- `app/globals.css`: landing/intro/task presentation, responsive wrapping and button hierarchy.
- `app/layout.tsx`: learner-facing title/description, replacing the infrastructure-preview title.
- `app/session/page.tsx`: Quick Practice heading and bounded page width.
- `features/session/session-surface.tsx`: current task progress/type/instruction and navigation priority.
- `features/session/workspace-handoff.tsx`: the same current task position and Write Python instruction in the actual workspace.
- `features/interactions/micro-inspector.tsx`: mechanics guidance, readable fields and primary Check reasoning; avoid repeating the visible form title in sessions.
- `features/interactions/code-arrange-lab.tsx`: Arrange Code orientation and Run and Observe header; primary Finish task. Execution, timing, order/indentation, scoring and save logic unchanged.

New presentation files:

- `app/practice/page.tsx`: lightweight static entry orientation.
- `features/interactions/task-guidance.tsx`: shared text labels, mechanics instructions and decorative inline SVG icons.

Test/documentation files:

- `tests/e2e/practice-clarity.spec.ts`: four focused browser tests.
- `tests/e2e/session.spec.ts`: new CTA and intro click in entry helper/direct entry; update the obsolete one-action test title to the approved two-action flow.
- `tests/e2e/cloud-local.spec.ts`: new CTA and intro click only.
- `tests/e2e/learning-summary.spec.ts`: new CTA and intro click; two four-step loops additionally wait for each real source change before the next keyboard request.
- `tests/e2e/cloud-sync.spec.ts`: new CTA and intro click, plus an explicit task-visible precondition before disconnecting the loaded-offline test; all nine M3.2 scenarios and their assertions retained.
- `docs/learner-experience-patch-review.md`: this review.

The existing uncommitted M3.2 work was preserved. The canonical specification, AGENTS, approved policies, content inventory, curriculum/evidence/session-planning logic, sync/RLS/deletion logic and dependency pins were not changed by this patch. The pre-existing M3.2 files remain part of the dirty working tree, separately inventoried in [its review](m3-2-review.md).

## Homepage, CTA and entry

The hero presents the requested headline and short subheadline, a single primary **Start Quick Practice** CTA and a secondary **See how it works** link. The secondary link reaches the in-page activity section rather than opening a tutorial maze. Three concise cards explain choosing, arranging and observing; the before-start checklist states 13 tasks, mixed forms, one full coding task, available help and no countdown.

One hero and three feature visual slots use existing-source HTML/CSS/inline SVG illustrations. They have stable `data-asset-slot` markers for future static/animation assets, no broken paths, no new asset dependency and no autoplay. They do not reveal an authored solution.

The primary entry goes to `/practice`, a static Quick Practice intro explaining the five expected actions and reassuring learners that each task gives an instruction. **Start practice** then enters the existing `/session?start=1` creation boundary. Orientation itself creates no session or evidence. No registration is required. Existing bookmarked/session-resume URLs continue to restore their original session directly; the intro does not interrupt every return or rematch. A sample task was intentionally omitted to avoid adding a separate curriculum/persistence path.

## Task guidance and visual distinction

Every active session task shows **Task N of M**, a readable type label, a decorative icon and one direct instruction near the top. Position comes from the existing session record; it is not hard-coded to 13 for resumed 10/15-task plans. The session workspace also carries its exact position/type/instruction after navigation into the real editor.

| Presentation | Instruction mechanics |
|---|---|
| Quick Select | Choose or enter an answer, matching the actual field, then Check reasoning |
| Arrange Steps | Move steps into order, then Check reasoning |
| Arrange Code | Move code lines into order; indent only when the activity supports loop indentation; then Play |
| Predict Output | Read code, choose or enter the prediction, then Check reasoning |
| Write Python | Write a short Python solution, then Run |
| Run and Observe | Play to watch execution and changing values |
| Keyword Mapping | Match phrases to their roles, then Check reasoning |
| Bug Hunt | Choose or enter an answer about the bug, then Check reasoning |
| Manipulation | Change the value, Inspect execution, then Check reasoning |

Accent backgrounds/borders vary by form, with text and distinct icons so color is never the only cue. Code Arrange retains supplied code cards and explicit keyboard move/indent controls. Run and Observe belongs to its real replay panel, not an invented extra session form. Authored prompts, expected actions, feedback and answer rules remain untouched; guidance explains controls, not answers. Help strength/evidence is unchanged.

Existing action names, including **Check reasoning**, **Inspect execution**, **Play**, **Run** and **Continue**, are kept so instructions accurately name usable controls. No placeholder or fake action was introduced.

## Button hierarchy and responsive behavior

Filled dark-green primary controls lead entry, checking, Play/Run and continuation. Outlined secondary links/buttons support exploration and review; Previous task/Back are quiet. Focus remains visible. Existing disabled/action availability rules are unchanged.

The landing hero has two balanced columns, feature cards wrap into rows, and the intro uses a compact bounded panel. Readable line lengths, flexible columns, real gaps, wrapped controls and responsive breakpoints handle smaller windows without shrinking every label. Micro fields have visible labels and bounded full-width inputs/selects; code-card/table content can wrap safely. Footer data controls retain their semantics and get bounded margins/wrapping.

Browser tests check document/control bounds at 1,440, 960, 800, 720 and 600 CSS pixels across the landing page, intro and active session. 960/800 model the CSS viewport available from a 1,200px window at 125%/150% zoom; separate 150% root-text scaling checks the narrow intro. These are reflow/text-scaling checks, **not a claim of manually changing the native browser zoom menu**. Desktop landing and narrow enlarged-text intro screenshots were visually inspected; no clipping or button collisions were observed.

## Accessibility

Semantic headings, navigation links and lists remain. Task position/type/instruction are readable text, not color-only graphics. SVG icons are decorative and excluded from keyboard/screen-reader focus. Controls retain distinct accessible names and visible focus rings. The entry is keyboard-operable in two activations. The intro is a normal page, with no modal focus trap. Existing Code Arrange keyboard alternatives and runtime announcements are retained. Full assistive-technology certification and native browser-zoom/manual novice review remain separate checks.

## Verification

| Check | Result |
|---|---|
| Typecheck | Passed after final presentation edit |
| Lint | Passed, zero warnings, after final presentation edit |
| Content validation | Passed; existing content inventory/session witnesses unchanged |
| Complete unit/integration suite | 1,380 passed across 33 files |
| Production build | Passed after final presentation edit; `/practice` is static |
| New focused browser tests | Four passed on the final build |
| Entry/session/cloud/summary browser subset | 33 passed in 6.0 minutes; exit 0 |
| Complete production-browser suite | 301/301 passed in 13.7 minutes; exit 0; all 297 preceding regressions plus four new UX tests |
| Final full-run failures / skips / retries / observed flakes | 0 / 0 / 0 / 0; retries are not configured |
| Responsive checks | Passed on the final build at all five widths plus enlarged text |
| Whitespace/scope audit | Passed for tracked and all new files; protected policies/content/pins unchanged |
| Additional client/source/worker secret scan | Passed: 215 files; only existing browser-safe configuration names |

The tracked legacy test files were mechanically compared with HEAD after reversing the entry selector/click, obsolete test title and additional source-change waits; their original assertions remain exact. No assertion was removed, relaxed, skipped or disabled. The fourth modified browser file is the pre-existing uncommitted M3.2 test file: entry selectors/clicks were updated and one stronger readiness assertion was added before disconnecting its loaded-offline scenario. No runtime, semantic, undo, assistance, evidence, export, deletion or sync expectation was weakened.

The first focused subset stopped with ten passes, one timeout and 22 tests not run: the loaded-offline test disabled connectivity before the newly introduced navigation had finished. Its page snapshot showed a navigation-load failure, not a loaded session failure. The corrected setup now asserts the first task is visible before disconnecting; no production change, deadline extension or existing offline assertion change was made for that race.

The next focused run stopped with 17 passes, one functional-result expectation failure and 15 tests not run. Trace inspection showed three applied assignments without output after four keyboard requests: an enabled-state assertion could finish before React rendered the pending state, letting another request arrive during processing. The two existing four-step loops now additionally wait for source to change after each accepted request. All original enabled/result/evidence assertions remain, and production Next Step behavior was not altered for this test synchronization issue.

The interrupted full run had only 82 completed passes and no final summary; its process was no longer running on resume. It was not counted as a successful full suite. The resumed complete run discovered 301 tests, logged 301 passing test entries and completed with `301 passed (13.7m)` and exit 0. No automatic retries or flakes occurred in this final run. The two earlier synchronization failures above remain disclosed rather than being erased by the final green result.

Final full-run evidence: `D:\Desktop\ux-patch-all-browser-resume.log`. Focused 33-test evidence: `D:\Desktop\ux-patch-entry-regressions-verified.log`. Unit and build evidence: `D:\Desktop\ux-patch-unit-final.log` and `D:\Desktop\ux-patch-build.log`. Previously completed checks were reused where no affected implementation changed; only this review documentation changed during the resumed verification.

## Production behavior boundary

This UX patch changes presentation and entry orientation only. It does **not** change curriculum, authored answers, session planning, evidence policy, attempt classification, mastery/evidence state rules, Practice Timer semantics, Code Arrange assessment, Run/Stop, Step Through, Functional/Concept assessment, or M3.2 sync/export/delete behavior. Existing session state, evaluator, learning policy, runtime/worker and persistence implementations remain authoritative. The four legacy browser files changed only as inventoried above; no original learning assertion was removed or weakened.

## Limitations and Git

The visual slots contain minimal illustrations, not final animation assets. Sample-task and standalone explainer-modal flows were omitted; the real in-page explainer remains. English mechanics copy needs another non-native learner review. Automated Chromium reflow does not replace native browser zoom, assistive-technology and broader browser testing. The intro describes the default 13-task practice; an existing active session may resume a 10/15-task plan, whose task headers show its actual count. Pre-existing M3.2 hosted Supabase/Auth/API and release validation debt is unaffected.

The working tree retains the uncommitted M3.2 implementation plus this patch: 19 modified tracked files, 23 new files, zero staged files. Local branch is `main`, tracking `origin/main`; HEAD and the local tracking ref remain `546efd4a9be8baa32a6c5a8a69fcfd6e7a79e592`. No remote write was attempted. Nothing was committed or pushed. No new phase, M3.3, M4, curriculum content, or learning/persistence policy work began. Stop for Product Owner review.
