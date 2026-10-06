# Phase 2 Unit 8 review: Pure Attempt Completion and Assistance Classification

Review date: 6 October 2026 (Australia/Brisbane).

**Unit 8 is complete for review.** All 51 Unit 8 policy tests, all 328 unit/integration tests, all 69 production-browser tests, typecheck, lint, content validation and the production build passed. Existing tests remain unchanged. Unit 8 is uncommitted and unpushed. Unit 9 has not begun.

Scope: current-attempt completion and assistance classification for the existing `add_two_numbers` workspace. Relevant [canonical specification](../Product_Specification_v1.0.md): Sections 10.6, 12.8, 14.2, 14.4, 15.4–15.5, 21, 22 and AC-19/AC-27. The product owner's Unit 8 approval explicitly clarifies the counting unit as **distinct learner-visible code-revealing assistance requests**, including revealed-but-unapplied repairs. It preserves the original policy's completion/independence requirements. The root specification and initial policy record remain unchanged.

## Approved checkpoint

Unit 7 was committed and pushed as **`a77927d0fa47cf907da1a74a6d396cf35478f8f1`**, `feat: add separate functional and concept assessment`. Before Unit 8 implementation, local `main`, tracked `origin/main`, and GitHub `main` matched that commit and the working tree was clean. The specification, AGENTS, implementation plan and approved initial policy record were confirmed unchanged.

## 1. Files created or materially changed

Created:

- `lib/contracts/attempt-classification.ts`: attempt identity/context, correlated assessment envelope, disclosure/Hint summaries and typed classification.
- `lib/evidence/classify-attempt.ts`: pure, deterministic completion and request-counting policy.
- `features/attempt/attempt-session.ts`: append-only, in-memory evidence coordination.
- `features/attempt/attempt-result.tsx`: minimal accessible current-attempt feedback.
- `tests/unit/attempt-classification.test.ts`: policy, correlation, event-retention and immutability tests.
- `tests/e2e/attempt-classification.spec.ts`: real production-browser classification checks.
- `docs/phase-2-unit-8-review.md`: this review and policy decisions.

Modified:

- `features/assessment/session.ts`: read-only accessors for current source snapshot and latest run ID.
- `features/code-editor/code-workspace.tsx`: forwards current assessment and assistance evidence to the attempt coordinator; renders its result.
- `features/next-step/next-step-panel.tsx`: optional read-only observer publishes existing event snapshots after flow-state changes.
- `features/problem/problem-workspace.tsx`: forwards the existing Hint history using the same stable attempt identity.
- `app/globals.css`: spacing/borders and keyboard-focus outline for attempt feedback.
- `README.md`: approved checkpoint, current scope and classification behaviour.

No authored problem/profile, dependency/lockfile, worker/client, parser, recogniser, selector, planner, application/undo engine or existing test changed. No new route, backend, account flow or LLM dependency was added.

## 2. Classification contract

Policy version: **`attempt-assistance-v1`**.

`AttemptClassification` contains:

- Exact attempt ID, problem ID and content version.
- `incomplete | independent | guided-independent | supported` status.
- Functional and concept statuses used, or null for foreign/missing assessment.
- Distinct revealing-request count and namespaced request references.
- Full derived Hint summaries and a separate non-revealing Hint summary, preserving event ID, Hint ID, category, strength, band and disclosure classification.
- Exact source/workspace/revision/assessment-policy snapshot, current run ID and `assessmentCurrent` freshness result.
- A learner-readable reason and `rematchMayBeNeeded` signal.

There is no opaque score, percentage, mastery field or transfer qualification. The original event histories remain separate inputs rather than being replaced by the derived count.

## 3. Completion prerequisite

A completed classification requires **both current Functional PASS and current Concept PASS**. Source, revision, workspace, problem/content, assessment policy and run correlation must match. Invalid assistance evidence also prevents a completed claim.

Any fail, not-run, stale, uncertain, unavailable or missing finding gives **Incomplete**, regardless of support count. Direct print and `print(15)` therefore remain Incomplete despite functional success. Correct stored-result structure with wrong output also remains Incomplete.

## 4. Assistance-counting model

Count a set of distinct actual disclosure requests, not event rows. Next Step keys use stable `requestId`; Hint keys use the stable ID of each actual Hint reveal. The namespaces `next-step:` and `hint:` prevent cross-channel ID collisions.

For one request, requested → revealed → applied → undone → redone still counts as one. Repair preview → accepted → editor exposure → applied also counts as one. Repeated copies of the same evidence do not increase the count. Internal planning and proposal resolution without recorded code exposure contribute zero.

The coordinator retains copies of received events, appending only new event payloads. Subsequent empty or truncated observer arrays cannot erase earlier disclosure. Existing Hint and Next Step histories, sequence values and disclosure/application distinctions remain intact.

## 5. Code-revealing definition

Actual recorded `codeRevealing` metadata governs disclosure. Current normal Next Step application records editor exposure and application as revealing; exact repair previews record revealing exposure when the preview mounts. Later Undo, cancellation, rejection or rollback cannot retract those observations.

A matching applied Next Step incorrectly marked non-revealing is contradictory evidence and yields Incomplete rather than accidental Independent. Missing request identity, unsupported event schema and conflicting Hint records similarly cannot establish completion.

## 6. Hint classification handling

No category name is hard-coded as harmless or disqualifying. Current authored tools, variables, logic, pseudocode and structure Hints are explicitly non-revealing; each preserves its original strength/band and can coexist with Independent completion. Repeated strong-scaffold Hints do not create a weighted penalty.

For an explicitly code-revealing authored Hint, one stable reveal ID counts as one request; another reveal ID counts separately, even for the same Hint. It follows the same zero/one/two-or-more thresholds as other revealing assistance. This case is verified with a test-only authored Hint whose recorder copies the disclosure metadata; production Hint content was not changed. Preview/application and Hint event history are never inferred from the word “repair” or category labels.

## 7–10. Attempt policies

| Item | Current prerequisite | Distinct revealing requests | Result |
| --- | --- | ---: | --- |
| 7. Independent | Both checks pass with fresh correlated evidence | 0 | Independent |
| 8. Guided Independent | Both checks pass with fresh correlated evidence | 1 | Guided Independent |
| 9. Supported | Both checks pass with fresh correlated evidence | 2 or more | Supported |
| 10. Incomplete | Either required check does not currently pass, or evidence is unavailable/unverified | Any | Incomplete |

Four Next Steps from empty source followed by a successful Run give Supported. Support count cannot convert failed or uncertain code into completion. The labels describe only this attempt; they do not promote a skill state.

## 11. Undo behaviour

Undo changes source and invalidates current runtime success through Unit 7 freshness. It does not remove the revealing request. One Next Step → Undo → manual correct completion → fresh Run gives Guided Independent. Undo followed by a fresh second request produces two request IDs and Supported when both checks pass.

## 12. Repair reveal, cancellation and rollback

An exact-code preview counts when actually recorded as exposed. Acceptance and application of that request do not add another distinct request. Cancel preserves the exposure even though source remains unchanged. Post-exposure rejection, stale application or rollback also preserves it. A rejected plan before any code exposure contributes zero.

The existing application engine records preview and later editor exposure as two raw reveal rows for an accepted repair; the policy intentionally keeps those rows and derives one request. Policy tests cover rollback/post-reveal rejection. Browser tests cover real exact preview/Cancel and preview/Accept/application. Prior application rollback browser regressions remain unchanged.

## 13. Redo behaviour

Native redo retains the original request ID. It can refresh source structure but cannot create a second disclosure request or revive stale execution success. Browser verification restores an assisted edit through native redo, then runs real Python and still obtains Guided Independent with count one.

## 14. Attempt/content correlation

The existing lazily generated attempt ID is now established when the workspace's in-memory coordinator starts, and reused by assessment wrapping, Hint recording and the Next Step flow. The existing authored `add_two_numbers` version **1** remains pinned.

Foreign attempt, problem or content-version events are ignored. Foreign assessment envelopes are rejected for completion. Each functional/concept snapshot and the underlying execution snapshot must match the caller's exact current workspace/revision/source/problem/content/assessment-policy context. The functional run ID must also match the latest current run ID. This is scoped to one mounted attempt; reload starts a fresh identity.

## 15. Stale-assessment handling

Unit 7 supplies its current snapshot independently of its result fields. A stale cached passing assessment cannot classify a newly edited source or newer Run. Source changes remove a completed label immediately; parsing may be pending and execution remains stale until a new Run. Undo restoring identical text also needs fresh evidence under Unit 7's revision rules.

## 16. Monotonic assistance-history rule

Within the mounted attempt, once a revealing request is observed it remains in the retained event history. Later source edits, Undo, redo, cancellation, rollback or incomplete outcomes cannot lower its distinct-request count. Coordinator tests explicitly send empty/truncated histories after exposure and verify retained support. Incoming event objects are copied, so later caller mutation cannot erase previously observed exposure.

## 17. Classification reversibility

Correctness can move completed → Incomplete → completed as current evidence changes. Assistance history stays monotonic. Freshly restored correctness can return to Independent only when no revealing request occurred; otherwise it returns to Guided Independent/Supported according to retained count.

A revealing request after initial Independent success prevents a later Independent classification within the same attempt. Conversely, a Next Step request that resolves to no edit and exposes no code leaves an otherwise current Independent result intact.

## 18. Rematch output boundary

`rematchMayBeNeeded` is true for a completed attempt with any code-revealing assistance, including Guided Independent and Supported. This preserves the specification's later-rematch intent after code reveal. It is false for Independent or Incomplete.

This is a typed signal only. No rematch is authored, inserted, scheduled or recommended in the learner UI. There is no transfer qualification or mastery decision.

## 19. Learner-facing wording and accessibility

The existing workspace shows one labelled **Current attempt** region alongside the separate functional/concept results:

| Label | Explanation |
| --- | --- |
| Independent | You completed this attempt without code-revealing help. |
| Guided Independent | You completed this attempt with one code-revealing help request. |
| Supported | You completed this attempt with multiple code-revealing help requests. |
| Incomplete | This attempt is still in progress. Both current program checks need to pass. |

The region clarifies the attempt-only meaning and keeps help available. It uses text, visible keyboard focus, an accessible name and an atomic polite live-status message; colour is not the sole signal. The production screenshot was visually inspected for readability, separation and focus visibility. This is not a complete screen-reader audit.

## 20. Source-preservation guarantee

The pure policy and coordinator have no editor handle or editing capability. They do not import React/Monaco, run Python, invoke Next Step or open a Hint. The React result component only renders typed output. New wiring observes existing evidence; it does not alter the Step Engine, application transaction or undo stack. Tests compare exact source before/after classification, including native CRLF keyboard input and unchanged cancelled-repair source.

## 21–22. Unit/integration verification

- **21. Unit 8:** all **51** policy/coordinator tests passed, exit code 0.
- **22. Complete suite:** all **328** tests passed across **10 files**, comprising 51 new tests and all 277 existing tests unchanged, exit code 0.

Coverage includes zero/one/two/three/four disclosures; reveal/application deduplication; repair accept/Cancel; Undo, fresh second request and redo; post-reveal rejection versus unexposed rejection; all five authored Hint categories; repeated non-revealing Hints; test-only revealing Hint metadata; foreign IDs/versions; non-passing dimensions; source/workspace/revision/run staleness; correctness restoration; later assistance; conflicting evidence; deterministic ordering; input/source immutability; append-only retention, copies and disposal.

## 23–31. Production-browser verification

The first new browser run completed with ten passes and two fixture errors: LF was assumed for Windows keyboard input, and a repair test assumed one raw reveal row rather than the existing preview plus editor-exposure rows. Only the new Unit 8 test was corrected. It now compares exact source against the model's native EOL and checks that both raw reveal rows share one request ID while classification counts one. The two focused reruns passed in **19.0 seconds**. Production implementation and prior assertions were not changed to satisfy them.

The complete production suite **passed: 69 tests in 12.4 minutes, exit code 0**, with no skipped tests. It served the actual production build on local Chromium, using real editable Monaco, Tree-sitter/Wasm and dedicated-worker Pyodide execution. Command: `npm run test:e2e -- --max-failures=0`.

| Item / suite | Tests | Final result |
| --- | ---: | --- |
| 23. Unit 8 attempt classification | 12 | Passed |
| 24. Unit 7 assessment | 12 | Passed unchanged |
| 25. Unit 6 learner Next Step | 8 | Passed unchanged |
| 26. Unit 5 guarded application/undo | 7 | Passed unchanged |
| 27. Unit 4 planner | 4 | Passed unchanged |
| 28. Unit 3 selector | 3 | Passed unchanged |
| 29. Unit 2 recogniser | 5 | Passed unchanged |
| 30. Unit 1 mappings/Hint | 5 | Passed unchanged |
| 31. Phase 1 infrastructure | 13 | Passed unchanged |
| **Total** | **69** | **Passed** |

Phase 1 verification retained its actual 60-second initialization deadline and successful failure/retry recovery, infinite-loop responsiveness, Stop/worker recreation, stale-message rejection, stdout/stderr and Python exceptions, execution/output limits, and bounded trace capture. No runtime requirement or legacy assertion was weakened.

No prior test or assertion was edited. No legacy assertion conflict was found in inspection: historical test titles mentioning no completion label do not contain an assertion excluding the newly approved separate attempt region; Unit 7's no-independence assertions remain scoped to its functional/concept regions.

## 32. Production build and other checks

| Check | Completed result |
| --- | --- |
| Typecheck | Passed, including final new browser-test corrections |
| Lint | Passed with zero warnings |
| Content validation | Passed: 1 authored problem, planning/assessment profiles, 2 expectation fixtures and 1 synthetic fixture |
| Production build | Passed, exit code 0; existing `/`, `/_not-found` and `/problem/add-two-numbers` static routes |
| Whitespace/diff sanity | Passed: tracked diff and all seven new files; no prior tests or authority files changed |

Production source did not change after the build. Dependency versions and lockfile are unchanged. Browser tooling emitted the existing non-failing `NO_COLOR`/`FORCE_COLOR` environment warning.

## 33. Known risks and limitations

- Classification trusts Unit 7's typed, correlated verdicts; it does not regrade Python or add general arbitrary-Python assessment. The existing conservative recogniser and exact stdout policy remain.
- The live route has one stable attempt and one Next Step flow. Its request IDs are unique within that flow/attempt lifetime. Any future persistence or flow reconstruction must preserve globally stable request identity before restoring the same attempt; reusing a reset counter would merge disclosures incorrectly.
- Event history is append-only in memory, not durable. Reload starts a new attempt and clears source/history. There is no reset/resume/persistence UI claiming continuity across reloads.
- A missing/contradictory matching event cannot establish a completed Independent claim. Production emitters provide the approved metadata; future disclosure types must keep explicit, versioned event contracts.
- Derived summaries preserve Hint strength, but strength is not a weighted completion penalty. The same count thresholds apply to an explicitly revealing Hint; no currently authored Hint reveals code.
- Supported is positive completed-attempt evidence. No skill mastery, transfer qualification, Reflection Gate, rematch scheduling, session summary, loops, persistence, authentication or LLM behaviour was implemented.
- Tests cover local production Chromium and keyboard/readable feedback. Deployment checks, additional browsers and full assistive-technology/novice usability assessment remain separate work.

## 34. Git working-tree state

`main` tracks `origin/main`; both remain at approved Unit 7 **`a77927d0fa47cf907da1a74a6d396cf35478f8f1`**. Unit 8 has six modified tracked files and seven new files listed in item 1. Nothing is staged, committed or pushed for Unit 8. The root specification, AGENTS, implementation plan, initial policy record, authored content and every prior test remain unchanged.

## 35. Exact proposed Unit 9 — requires approval

**Local continuity for this one attempt/workspace:** introduce versioned local attempt/event/snapshot records and an IndexedDB storage adapter, restore current source and retained assistance on reload, and display honest local-only saved/pending/failure status. Persist meaningful evidence/snapshots without per-keystroke history. Preserve stable attempt/request identities and event deduplication across restoration; do not reuse a reset Next Step counter within a restored attempt.

After reload, require a fresh current Run and fresh recognition before re-establishing completion; historical success must not masquerade as current runtime evidence. Define the undo-after-reload boundary explicitly. Test reload recovery, duplicate writes, interrupted writes, schema/content/policy mismatches, unavailable/quota-failed storage, source preservation and retained assistance classifications.

This proposed unit would require separate approval before any storage implementation. Supabase, authentication, cross-device sync, mastery/transfer, Reflection Gate, rematch scheduling and session assembly remain deferred. **Unit 9 has not begun.**
