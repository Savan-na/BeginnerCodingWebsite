# Phase 2 Unit 9 review: Local Attempt Continuity with IndexedDB

Review date: 6 October 2026 (Australia/Brisbane).

**Unit 9 is complete for review.** All 50 Unit 9 tests, all 378 unit/integration tests, all 88 production-browser tests, typecheck, lint, content validation and the production build passed. Existing tests remain unchanged. Unit 9 is unstaged, uncommitted and unpushed. Unit 10 has not begun.

Authority: [canonical specification](../Product_Specification_v1.0.md), Sections 8.10, 12.1, 14.2–14.7, 15.4, 16.1, 19.6, 20.3–20.4, 21–22 and AC-19/AC-25/AC-27, plus the product owner's explicit Unit 9 approval. This is local continuity for one workspace, not completion of the full V0.1 persistence, privacy or release gates. See [architecture](architecture/unit-9-local-continuity.md) for decisions and limits.

## Approved checkpoint

Approved Unit 8 was staged, committed and pushed as **`2a8492c8c15376bb958f0ea06cbca259a60df777`**, `feat: add attempt completion and assistance classification`. Local `main`, tracked `origin/main` and GitHub `main` matched that commit, with a clean tree before Unit 9 began. The specification, AGENTS, implementation plan and approved initial policy record were verified unchanged.

## 1. Files created or materially changed

Created:

- `lib/contracts/local-attempt.ts`: versioned local record, store port and save-status contracts.
- `lib/persistence/local-attempt-schema.ts`: bounded, strict restoration validation.
- `lib/persistence/indexeddb-attempt-store.ts`: native IndexedDB adapter and atomic revision checks.
- `features/persistence/local-attempt-session.ts`: restoration, append-only evidence and serialized saves.
- `features/persistence/local-save-status.tsx`: accessible browser-local feedback.
- `tests/unit/local-attempt.test.ts`: 50 persistence/validation/race/continuity tests.
- `tests/e2e/local-attempt.spec.ts`: 19 real production-browser tests.
- `docs/architecture/unit-9-local-continuity.md`: architectural decisions and boundaries.
- `docs/phase-2-unit-9-review.md`: this report.

Modified:

- `features/problem/problem-workspace.tsx`: restores before mounting the active workspace; forwards source and Hint evidence.
- `features/code-editor/code-workspace.tsx`: seeds assistance, forwards current source/events and renders local status beside the editor.
- `features/next-step/learner-flow.ts`: accepts validated historical events without old capabilities; continues sequences; forwards actual exposure immediately and deduplicates later bridging.
- `features/next-step/learner-browser.ts`: supplies UUID request generation and restored event history.
- `features/next-step/edit-application.ts`: optional read-only event notification at actual exposure; existing application rules stay intact.
- `features/next-step/next-step-panel.tsx`: seeds history, forwards event snapshots synchronously and clarifies historical help wording.
- `features/hints/hint-panel.tsx`: clarifies restored help history.
- `app/globals.css`: local-status spacing and keyboard-focus outline.
- `README.md`: approved checkpoint, current authorisation and local continuity behaviour.

No prior test, content/profile, dependency/lockfile, runtime/worker, parser, recogniser, selector, planner, assessment or classification policy changed. No root authority/planning/policy file changed.

## 2. IndexedDB persistence contract

Native browser IndexedDB; no added dependency or localStorage model. Database **`beginner-coding-local-v1`**, database version **1**, store **`attempts`**, key **problem ID**. The adapter exposes `read`, atomic `save(record, expectedRevision)` and `close` behind a typed port.

Save compares the current committed revision and attempt/problem/content identity inside the same read/write transaction that replaces the record. A new record requires no existing value; subsequent writes require the expected revision and exactly the next revision. Only transaction completion counts as Saved locally. A mismatch returns Conflict without a write. Open/transaction attempts are bounded to five seconds; late open success closes its connection after timeout.

## 3. Persisted attempt schema

Schema **1**, classification policy **`attempt-assistance-v1`**:

| Field | Meaning |
| --- | --- |
| `attemptId`, `problemId`, `contentVersion` | Stable attempt with pinned authored content |
| `schemaVersion`, `classificationPolicyVersion` | Restoration/evidence compatibility |
| `startedAt`, `updatedAt` | Original start and latest committed update time |
| `revision` | Positive committed record revision for compare-and-swap |
| `sourceRevision` | Current source-change revision, not a text history |
| `source` | Exact current Python model source |
| `hints` | Meaningful Hint reveals with metadata/identity/time |
| `nextSteps` | Meaningful requests, disclosure, application, repair, Undo/redo and rejection events |

There are no saved current verdicts, runtime results, traces, syntax trees, semantic objects, selected proposals, executable plans, pending consent or undo receipts.

## 4. Source persistence policy

Replace the one current snapshot; do not accumulate key-by-key source rows. Manual edits debounce for 350 ms. Meaningful assistance events queue a save without that debounce. Source strings are not trimmed, normalised, reformatted or replaced with an answer. The boundary uses the exact Monaco `getValue()` representation, including Unicode, comments, indentation, blank lines, trailing spaces and the model's LF/CRLF.

Source/event text is bounded to 50 KiB UTF-8, each event array to 2,000 entries and the serialized record to 4 MiB. If limits are exceeded, saving stops with an in-memory warning; source and prior evidence are not silently truncated. Runtime source/time/output/trace limits remain unchanged.

## 5. Attempt-ID continuity

A compatible saved attempt supplies its original ID before the editor, Hint or Next Step flow mounts. It retains start time and content version. Ordinary compatible reload does not start another attempt. Incompatible/invalid/unavailable restoration explicitly falls back to a fresh in-memory identity with a warning.

## 6. Assistance-history persistence

Persist the existing meaningful event vocabulary and disclosure metadata, keeping request, reveal, application, acceptance, cancellation, Undo/redo and rejection distinct. Event sequences continue after the saved maximum. Observer arrays are merged append-only; duplicate evidence does not add a request, and empty/truncated arrays cannot erase history. Contradictory repeated identities pause saving.

The application engine now notifies actual exposure immediately. The flow forwards it before awaiting post-edit analysis; the panel synchronously forwards history to continuity. Later bridging deduplicates that same event. This closes a reload window where visible assisted source could otherwise have been saved while exposure remained inside a pending application. It does not change atomicity, acceptance, rollback or post-edit verification.

## 7. Hint-history persistence

Retain Hint ID, reveal/event ID, attempt/problem/content references, category, strength, band, disclosure, applied=false and time. Validation checks metadata against the pinned authored Hint. Current non-revealing Hints remain non-revealing after restoration and do not automatically block Independent. A test-only explicitly revealing authored Hint remains revealing after round-trip and yields Guided Independent when fresh required results pass. Production Hint content was not changed.

## 8. Distinct request identity across reload

Previously recorded request IDs remain exact. New browser requests use UUIDs; they do not restart `next-1`. A duplicate generated ID is rejected without applying code or inventing exposure. The pure flow's optional continuity input retains its prior default for existing callers/tests. No persisted application capability is reconstructed from a request ID.

## 9. Functional freshness after restore

Every restored workspace creates a new assessment coordinator/runtime client. Functional assessment starts **Not run**, even when identical source passed before reload. No serialized old PASS is accepted. A new actual Run is required for current functional success. Stop, timeout, worker replacement and stale-message protection remain the previous runtime's responsibility.

## 10. Concept recomputation after restore

The existing parser/recogniser processes restored exact source afresh. No serialized Tree-sitter nodes, ranges or recognition object is trusted. The browser test gates the real grammar during reload, verifies concept PASS is absent while analysis is pending, then releases it and verifies fresh concept PASS independently of still-Not-run functional evidence.

## 11. Unit 8 classification after restore

Seed the existing append-only attempt coordinator with restored Hint/Next Step evidence, then supply fresh current assessment. Completion normally begins Incomplete because functional evidence is absent. After fresh successful Run and concept PASS, one retained request gives Guided Independent; two distinct requests across reload give Supported. Non-revealing Hint history alone permits Independent. Unit 8 policy is unchanged and has no IndexedDB import.

## 12. Transient/actionable state discard

No selected proposal, executable edit plan, busy flag, runtime epoch/result/worker, semantic snapshot, transaction or Monaco operation is in the persistence contract. Strict extra-field validation rejects a record containing such serialized authority. New Next Step starts from restored source with fresh recognition, selection, proposal, plan and guarded application.

Historical event edit coordinates and source snapshots remain audit data only; the application engine does not consume them as a plan or inverse operation.

## 13. Repair-preview restoration

Already-recorded exact-code exposure survives in history once committed. A pre-reload repair preview/Accept capability does not return. The same unfinished source can request a fresh repair, with a new request ID and fresh acceptance requirement. Cancel preserves source and exposure. Pending/abrupt-close durability is limited as described in item 19; there is no promise of persistence before commit.

## 14. Undo boundary after reload

Monaco creates a new model with an empty native undo stack. No pre-reload Unit 5/6 receipt is restored. Undo Next Step is disabled until a new eligible action occurs; native Undo cannot resurrect a pre-reload action. Historical undone/redone/exposed events stay in evidence and still affect classification. The UI explains that editor Undo starts fresh after reload.

## 15–16. Content and schema compatibility

- **15. Content:** restore only the active problem ID and exact content version. Foreign/mismatched content is not silently interpreted against the current graph.
- **16. Schema/policy:** persistence schema 1 and current classification-policy version must match. No automatic migration or destructive upgrade of incompatible records is implemented. Database version 1 creates its store only when absent; version changes close a live connection.

Incompatible records are retained unchanged. A fresh in-memory workspace remains usable, with automatic saving paused rather than overwriting historical data.

## 17. Corrupt-record behaviour

IndexedDB values are untrusted. Validate strict fields/types, bounds, timestamp/revision shapes, record identity, authored references, unique Hint identities, ordered event sequences and request origins, disclosure and historical edit offsets. Malformed, incomplete, contradictory or extra-authority records fail safely. They do not enter the editor or current policy, and are retained for a later explicit lifecycle/recovery decision.

## 18. Persistence-unavailable behaviour

Unavailable/denied/failed/full storage produces **Local saving unavailable** with an explicit warning about unsaved reload loss. The mounted attempt still supports editing, Hint, Next Step, real Run and separate assessment/classification. Failed writes keep the previous committed record and current in-memory draft. No retry/repair UI was added and no false cloud/save success is shown.

## 19. Save/debounce/flush behaviour

Draft source and append-only evidence are copied into a serialized write. Newer changes received during an in-flight save cause a later write; older completion cannot overwrite current draft. Saved locally requires the adapter's successful transaction completion.

Visibility-hidden, pagehide and component cleanup request a flush. Cleanup closes the adapter after flushing; late callbacks cannot publish into a disposed session. These are best-effort lifecycle hooks. Pending edits/events can be lost on abrupt browser/process shutdown, and the UI asks learners to wait for Saved locally before closing. Tests await observable committed state rather than arbitrary long sleeps.

## 20. Privacy/data minimisation

Only local continuity identity, versions, source/revisions/times and meaningful assistance events are stored. There is no per-keystroke text history, precise location, unrelated browser history, profiling, operational telemetry or server submission. No source is sent to an LLM or server-side runner. No new dependency, secret or backend was introduced. Full V0.1 export/deletion/retention and account ownership gates are not claimed here.

## 21. Reset/new-attempt boundary

Clearing source preserves attempt ID and assistance. It is not a new attempt. This route did not previously expose a Reset/new-attempt lifecycle, and none was added or redefined. The specification's confirmed Reset/history semantics remain a requirement for their later implementation.

## 22. Multi-tab behaviour

Two tabs can load the same saved attempt. A tab whose expected committed revision has changed cannot overwrite the other tab: it enters an explicit local conflict warning, pauses saving and keeps its source in memory. No automatic evidence merge, live cross-tab synchronization, collaborative editor or conflict-resolution UI is implemented. Reloading can restore the latest committed record, so a conflicted tab's unsaved work must be handled deliberately.

## 23. Learner-facing local status

An accessible **Local progress** region beside the source editor announces Loading, Saving locally, Saved locally, unavailable, incompatible, invalid or conflict state using readable text and a polite live message. It has a visible focus outline; status is not encoded only by colour. Copy explicitly states browser-local scope, no cloud backup, pending-close risk, fresh Run and fresh Undo boundaries.

The first interrupted browser run exposed a focus regression: placing this new region before the workspace intercepted the first Tab that should reach a problem phrase. Moving it beside the editor preserved the existing mapping order. The exact legacy assertion remains unchanged. The focused mapping and accepted-repair exposure-count regressions passed in **6.9 seconds**, exit code 0.

The production screenshot was visually inspected: status text, browser-local limits and focus outline are readable, with the connected problem/plan/editor/results intact. This is not a complete screen-reader audit.

## 24–25. Unit/integration results

- **24. Unit 9:** **50 tests passed**, exit code 0. Includes strict validation, Unicode/EOL preservation, incompatible/corrupt records, Hint metadata, event identity, monotonic exposure, zero/one/two support correlation, debounce, flush, quota/unavailability, races, conflicts, disposal and bounded-open late-callback rejection. The pending-exposure test uses real Tree-sitter Python Wasm and the actual pure planner/application/flow with an injected editor port.
- **25. Complete suite:** **378 tests passed across 11 files**, including all 328 prior tests unchanged, exit code 0.

## 26–35. Production-browser results

Final complete suite: **88 passed in 7.7 minutes, exit code 0**, with no skipped tests. Command: `npm run test:e2e -- --max-failures=0`. It served the actual production build on local Chromium; the new tests used real browser IndexedDB, editable Monaco, Tree-sitter/Wasm and actual dedicated-worker Pyodide Run. Tests used isolated contexts unless intentionally exercising two tabs. No existing test or assertion was edited.

| Item / suite | Tests | Final result |
| --- | ---: | --- |
| 26. Unit 9 local continuity | 19 | Passed |
| 27. Unit 8 attempt classification | 12 | Passed unchanged |
| 28. Unit 7 assessment | 12 | Passed unchanged |
| 29. Unit 6 learner Next Step | 8 | Passed unchanged |
| 30. Unit 5 application/undo | 7 | Passed unchanged |
| 31. Unit 4 planner | 4 | Passed unchanged |
| 32. Unit 3 selector | 3 | Passed unchanged |
| 33. Unit 2 recognition | 5 | Passed unchanged |
| 34. Unit 1 mapping/Hint | 5 | Passed unchanged |
| 35. Phase 1 infrastructure | 13 | Passed unchanged |
| **Total** | **88** | **Passed** |

The initial complete-suite attempt was intentionally interrupted after discovering the exposure-timing risk; it also had the keyboard-focus failure described in item 23. It is not claimed as a passing suite. The final run uses the rebuilt, corrected implementation and preserves every prior assertion, including the 60-second runtime initialization deadline.

The unchanged Phase 1 suite verified Monaco editing/partial parsing, real worker execution, stdout/stderr and exceptions, infinite-loop responsiveness, Stop and clean worker recreation, stale messages, initialization failure/retry, execution/output limits and bounded actual trace capture.

## 36. Production build and other checks

| Check | Completed result |
| --- | --- |
| Typecheck | Passed after final production changes |
| Lint | Passed, zero warnings |
| Content validation | Passed: 1 problem, 1 planning profile, 1 assessment profile, 2 expectation fixtures, 1 synthetic fixture |
| Production build | Passed, exit code 0; existing three static routes retained |
| Whitespace/diff sanity | Passed: tracked diff and all nine new files; authority files and prior tests unchanged |

No dependency versions or lockfile changed. The browser tools emitted the existing non-failing NO_COLOR/FORCE_COLOR warning.

## 37. Known risks and limitations

- Persistence is browser-local and may be cleared/evicted/unavailable. It is not cloud backup or cross-device recovery. Abrupt shutdown can lose pending updates; Saved locally confirms only a committed transaction.
- Restored native/targeted Undo and repair consent are deliberately unavailable. Saved assistance is retained, while current functional correctness always needs a fresh Run.
- Conflict detection prevents silent writes but does not merge tabs or provide a resolution UI. A conflicted tab keeps unsaved work in memory and must not assume reload preserves that draft.
- Unsupported schemas/content/policies and corrupt records are retained but do not restore actively. There is no migration/recovery/export/delete interface in this unit.
- Record/source/event bounds pause saving rather than trim learning evidence. Full public-release retention, export/deletion and privacy/account ownership requirements remain outstanding.
- Existing semantic-recognition limits and exact stdout assessment remain unchanged. Local stored evidence is not an anti-cheat system or hardened security boundary.
- Verification is local production Chromium; deployed-browser, additional browser, full screen-reader and novice usability review remain release work. No full V0.1 completion claim is made.

## 38. Git working-tree status

`main` tracks `origin/main`, both at approved Unit 8 **`2a8492c8c15376bb958f0ea06cbca259a60df777`**. Unit 9 has nine modified tracked files and nine new files listed in item 1. Nothing is staged, committed or pushed for Unit 9. Authority/planning/policy files, authored content and all prior tests remain unchanged.

## 39. Exact proposed Unit 10 — requires approval

**Explicit local attempt lifecycle and data controls for this one workspace:** define and implement confirmed start-new-attempt and local-delete actions, a versioned export of source/assistance audit data, and honest unavailable/conflict recovery choices that let learners preserve a draft before replacing it. Define which actions preserve versus end an attempt; source Reset must continue retaining assistance. Do not silently reuse IDs or erase exposure. Exported historical assessment must never become current authority on restoration.

Tests would cover confirmation/Cancel, source preservation, deliberate evidence deletion versus ordinary source reset, new stable identity, valid export schema and bytes, blocked/conflicted draft preservation and storage failure. Any retention/import/migration policy requires an explicit product decision before implementation. Supabase, auth, cloud sync, mastery/transfer, rematch, Reflection Gate, sessions and loops remain deferred. **Unit 10 has not begun.**
