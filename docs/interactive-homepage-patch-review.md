# Interactive Visual Homepage Patch review

Review date: 8 October 2026 (Australia/Brisbane).

Status: **complete for review**. All 1,399 unit/integration tests and all 309 production-browser tests passed. No commit, push or M4 work.

Authority: the Product Owner's approved Interactive Visual Homepage Patch request and [canonical specification](../Product_Specification_v1.0.md), Sections 1–3, 5.1, 7.6, 8.3, 12.2–12.7, 19.3–19.4, 20.2–20.3, 21–22; relevant behavior AC-07/15/16/17/27. This is an explicitly unscored product demonstration, not another curriculum item or a claim of release completion. [Transformer Explainer](https://poloclub.github.io/transformer-explainer/) was inspected only for the requested interaction principles; none of its code, assets, wording, branding or layout was copied.

## 1. Current HEAD

`546efd4a9be8baa32a6c5a8a69fcfd6e7a79e592` — approved M3.1 checkpoint. Local `main` tracks `origin/main`; HEAD and the local tracking ref remain at that checkpoint. No remote write was attempted.

## 2. Total working-tree scope

Three distinct uncommitted layers remain:

- Existing M3.2: 27 files, separately inventoried in [M3.2 review](m3-2-review.md).
- Approved Learner Experience Patch: 16 touched files, separately inventoried in [its accepted review](learner-experience-patch-review.md); one overlaps M3.2.
- Interactive Visual Homepage Patch: 10 touched files, two overlapping the preceding UX patch.

Unique total: **50 files**, comprising 19 modified tracked files and 31 new files. No files staged. The prior 42-file baseline was recorded before this patch with SHA-256 hashes of all 295 existing tracked/untracked repository files. Comparing those hashes identifies only `app/page.tsx` and `app/globals.css` as changed baseline files; no attribution is inferred merely from dirty Git status.

## 3. New interactive-homepage inventory

Modified:

- `app/page.tsx`: delivers the validated frozen example and replaces the static hero visual with the explainer; moves the existing secondary anchor to it.
- `app/globals.css`: additional scoped demo layout, code cards, selected stages, state/output presentation and responsive/reduced-motion styles.

New:

- `features/homepage/example.ts`: server-side frozen example selection and validated authored card/step bindings.
- `features/homepage/interactive-programming-explainer.tsx`: transient shell, keyboard stepper, READ mapping and stage transitions.
- `features/homepage/demo-code-cards.tsx`: reusable readable cards and explicit movement/indent controls.
- `features/homepage/demo-execution.tsx`: current actual execution, trace, variables, stdout/errors and replay controls.
- `lib/homepage/demo.ts`: typed presentation contracts, authored mapping resolution, stage navigation and current evidence-to-view derivation.
- `tests/unit/homepage-demo.test.ts`: 19 focused tests.
- `tests/e2e/interactive-homepage.spec.ts`: eight production-browser scenarios.
- `docs/interactive-homepage-patch-review.md`: this review.

## 4. Overlap with existing M3.2

None. All M3.2 files, including its untracked migration, sync/export/delete code, deadline fix, tests and review, retain their exact pre-patch hashes. No Supabase, RLS, auth, queue, reconciliation, export, delete or retention work was undertaken.

## 5. Overlap with the approved Learner Experience Patch

Only `app/page.tsx` and `app/globals.css`: the explicitly requested interactive hero replacement and its presentation styles. Headline, CTA hierarchy, `/practice` intro, task guidance, before-start checklist and supporting cards remain. The four `data-asset-slot` markers remain compatible with the accepted tests; the hero marker now identifies the real explainer rather than a static illustration.

All 301 preceding browser tests remain byte-for-byte unchanged, including the stronger loaded-session and per-source-edit waits. No legacy assertion or entry-path fixture needed another change.

## 6. Reused authored example

**`temperature_iteration`, content version 1 / Code Arrange presentation version 1.** Reused from `content/interactions/code-arrange.ts`, with the matching validated workspace prompt/mappings from `content/families/workspaces.ts`. This is the simplest existing three-card example that demonstrates collection setup, loop indentation and changing current-item state:

```python
readings = [18, 21, 19]
for reading in readings:
    print(reading)
```

Original initial scramble: output, collection, loop; all at depth zero. No curriculum file changed. No new skill, answer, prerequisite, content identity, pattern/context relationship or assessment rule was created. The expected stdout is used only in tests; the UI receives displayed output from the worker result.

## 7. READ

The initial frame shows the short original problem, one selected authored meaning and three compact related code lines. A complete READ → ARRANGE → RUN → UNDERSTAND stepper exposes the whole interaction without requiring initial clicks. Only the current stage's controls are rendered.

## 8. Language/code mapping

Existing phrases `temperature readings`, `every reading` and `print each reading` link to collection, loop and output cards through existing semantic step IDs. The example adapter resolves those IDs using the existing `numeric_collection`, `collection_loop_shell` and `iteration_output` recogniser identities. It validates that each card has an authored mapping, rather than inventing language semantics.

Clicking or focusing a phrase selects its authored role/meaning/pseudocode and related code highlight. Focusing/clicking a code line selects the reverse phrase. Text, pressed state and borders provide equivalents to the visual relationship. No connector library or source parser is needed for supplied, immutable card text.

## 9–11. ARRANGE, reused logic and keyboard controls

Explicit instruction: put lines in order, then indent the line inside the loop. Rectangular cards show position and inside/outside depth. Move up, Move down, Indent and Outdent are normal keyboard buttons with card-specific names and bounded availability. Ordering and depth use the **unchanged** `changeArrangement` and `generateSource` functions in `lib/content/code-arrange.ts`.

Incorrect orders/depths are retained. No snapping, grading, canonical-answer repair or check gate occurs. Card keys stay stable during moves. Reset restores the original scramble, not a completed solution. Drag was not added; all controls work without it.

## 12–15. RUN, real Python, lazy loading and invalid code

RUN exposes explicit Run Python / Run again and contextual Stop Python. It reuses the **unchanged `CodeArrangeSession`** at the transient adapter boundary, avoiding `LabActivity`, which carries timing and storage. That adapter uses the existing dedicated `PythonWorkerClient` and same-origin Pyodide worker.

Constructing the adapter does not create a worker or load Python. READ/ARRANGE (and a RUN visit without pressing Run) are immediately usable. Loading has explicit `Loading Python…` feedback. Each Run captures current generated source in `trace` mode; Run again is a fresh execution, while Play/Previous/Next/Restart consume the existing trace.

Browser evidence includes real Wasm requests, the exact worker source/mode request, successful actual stdout and trace state, and a real `IndentationError` from deliberately unindented code. The error's original class/message remains visible with a route back to ARRANGE. Manual indentation repair then executes successfully. No fake output, server-side Python, LLM, misconception diagnosis or learning verdict is introduced.

## 16–19. Trace, current line, variables and stdout

Actual bounded worker events feed the unchanged `TraceReplayController`, `variablesAt`, and `capturedStdout`. The current card is located by the generated source-line map. Text `Current recorded line`, border/background and a recorded-step/line label identify it without relying on color. Call/return/exception events keep their original meanings; line events explicitly show **values before the line executes**.

The nearby state panel displays bounded captured `readings` and `reading` values. Missing values say `Not created yet`; a captured `None` is displayed as `None`, verified by a typed protocol unit fixture and protected by the existing real-runtime regressions. The frozen demo itself does not assign None.

Output is real stdout sliced using captured Unicode code-point offsets; it advances from empty to `18`, `18\n21`, and the final three-line output. No progress is reconstructed from expected answers. Missing progress/capped capture are explicit. Python stderr is separate. Play/Pause, Previous, Next and Restart replay never execute Python again and never move focus to the highlighted line.

## 20. UNDERSTAND

A compact Problem → Meaning → Code → Execution → Result chain reconnects the original prompt, selected authored reasoning, code intentions, actual captured step count and actual final output/error. If no current run exists, it asks the learner to return to RUN rather than inventing a result. Start Quick Practice is the dominant next action. All stages remain freely revisitable; this is not a locked onboarding wizard.

## 21. Reset

Quiet Reset demo restores the starting card snapshot and selected READ mapping, invalidates the old replay and cancels any active worker. It uses only transient demo state. It neither clears nor writes sessions, accounts, queue, attempts, assistance or evidence. Same-source restoration does not revive trace authority because the existing adapter increments its arrangement/replay revisions.

## 22. No learning/session/assistance pollution

Homepage modules import no persistence, assessment, assistance, evidence, analytics or Practice Timer boundary. The replay adapter's internal UUID is transient trace correlation, **not a persisted learner Attempt**. No demo events/snapshots/skill observations are recorded.

Browser tests compare all populated `beginner-coding*` IndexedDB stores before/after arranging, running, replaying, UNDERSTAND and Reset; records remain exact. After handoff, only a clean real session with `session_started` and `interaction_started` exists, with no finished tasks, demo records, Hint or Next Step history. The unchanged assessment/assistance regressions protect later Independent classification; demo source/exposure is never imported into them.

## 23. Quick Practice handoff

Hero and UNDERSTAND CTAs both use `/practice`. The existing intro remains mandatory on this entry path; Start practice then reaches the real 13-task first session. Homepage experiments do not replace or count toward that session. Neither the intro nor session implementation changed.

## 24–26. Responsive, reduced motion and accessibility

Every stage passed no-horizontal-overflow and control-bounds checks at **1440, 960, 800, 720 and 600 CSS pixels**. All stages also passed enlarged 24px root text at the narrow width. Code keeps the existing system monospace font and wraps rather than shrinking. Desktop panels sit beside each other; narrower layouts stack. Desktop READ and narrow enlarged-text ARRANGE screenshots were visually inspected.

Stepper tabs expose selected state, associated panel and roving focus, with Left/Right, Home/End and Enter support. The existing secondary anchor now scrolls and focuses the explainer. Phrases/code expose pressed relationships; movement buttons have explicit names, and textual state/output remain readable. Playback preserves control focus. Run status and errors use existing safe live feedback patterns.

Capture starts paused for all users. Playback is explicit, with a slower 2-second interval under reduced motion; manual navigation always works. Scoped reduced-motion styles disable animations/transitions. No decorative autoplay or motion dependency was added. Automated Chromium checks are not native zoom-menu testing or assistive-technology certification.

## 27. Performance and runtime cleanup

Initial READ/ARRANGE tests observed **zero workers and zero Pyodide/Monaco requests**. Content and the initial READ frame are server-rendered; no giant image/video payload or remote font is introduced. A supplemental headless Chromium check against production at 1440×1000, after network idle plus 1.5 seconds, measured **initial CLS 0**, zero image/video elements and zero initial Python/worker/Monaco requests. This is a local single-device sanity check, not a representative-device performance benchmark. Stage changes can alter component height on explicit interaction; no loading placeholder is exchanged for a giant runtime UI.

Browser lifecycle instrumentation verifies at most **one active worker**, real termination on Stop and Reset, clean subsequent Run, and disposal when navigating away. Unit tests verify the existing outer initialization deadline and stale callback rejection. `pagehide` disposes the adapter; a persisted `pageshow` recreates an idle adapter with current cards and discards old execution. BFCache restoration logic is present but not independently certified across browser engines.

## 28. Dependencies

**None added or changed.** Existing React/TypeScript/CSS and real runtime modules suffice. No D3, GSAP, Framer Motion, Lottie, Rive, image-generation or remote asset dependency; zero LLM calls.

## 29–35. Verification

| Check | Completed result |
|---|---|
| Dedicated units | 19/19 passed |
| Complete units/integration | 1,399/1,399 passed, 34 files; all 1,380 existing tests unchanged |
| Typecheck | Passed |
| Lint | Passed, zero warnings |
| Content validation | Passed; frozen 17 skills, 9 workspaces, 20 micros, 3 transfers and 10/13/15 session witnesses retained |
| Dedicated production browsers | 8/8 passed in 16.6 seconds; exit 0 |
| Complete production browsers | 309/309 passed in 14.1 minutes; exit 0; all 301 preceding tests unchanged |
| Failures/skips/retries/observed flakes | 0/0/0/0 in both dedicated and final full browser runs; automatic retries not configured |
| Production build | Passed; existing 16 static route entries retained |
| Responsive/reduced motion | Passed in dedicated browser tests |
| Worker lifecycle / no-record boundary | Passed in dedicated browser tests and units |
| Initial production layout/performance sanity | CLS 0; zero image/video elements and initial runtime/editor requests |
| Whitespace/scope | Passed; 31 new files checked; only two baseline files changed, as explicitly inventoried |

The initial lint warning about an effect dependency and a test-only TypeScript narrowing error were corrected before browser verification; successful later checks are reported above. An automatic permission-review timeout occurred before a batched edit/check call ran; repository inspection showed those operations had not applied, and a smaller retry succeeded. No rejection or blocked check remains. No production requirement was weakened.

Evidence logs: `D:\Desktop\interactive-homepage-units.log`, `interactive-homepage-build.log`, `interactive-homepage-focused.log`, and `interactive-homepage-all-browser.log`. The complete browser log discovers 309 tests, contains 309 passing entries and ends with `309 passed (14.1m)`; `.last-run.json` reports passed with no failed tests. Protocol fixtures are labeled in the unit tests; real browser execution is verified separately.

## 36. Known limitations

This intentionally demonstrates one frozen simple loop, not arbitrary Python editing, accumulation, mastery or a full lesson. READ shows supplied code freely because no attempt exists. The supplied-card demo allows only the existing order/depth mechanics. A syntax failure may have no trace, and that absence is shown honestly. English wording still needs novice review. Broader browsers, manual screen-reader/native-zoom checks and formal performance profiling remain unverified; hosted M3.2 and release debt remain unchanged.

## 37–38. Git and stop boundary

`main` tracks `origin/main`; both remain at `546efd4`. The 50-file layered tree is intentionally dirty, with zero staged files. No commit or push. Canonical specification, AGENTS, policy records, frozen content, dependency pins and all prior tests retain their exact pre-patch bytes. **M4 did not begin. Stopped for Product Owner review.**
