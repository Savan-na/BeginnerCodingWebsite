# Phase 2 Unit 10 review: Explicit Local Attempt Lifecycle, Export/Delete and Conflict Recovery

Review date: 6 October 2026 (Australia/Brisbane).

**Unit 10 is complete for review.** All 49 dedicated Unit 10 tests, all 427 unit/integration tests, all 106 production-browser tests, typecheck, lint, content validation, production build and whitespace checks passed. Unit 10 is unstaged, uncommitted and unpushed. Unit 11 has not begun.

Authority: [canonical specification](../Product_Specification_v1.0.md), Sections 8.10, 12.1, 14.2–14.7, 15.4–15.7, 16.1–16.3, 19.6, 20.3–20.4 and 21–22; foundations for AC-19/25/26/27. Explicit Unit 10 approval defines the browser-local lifecycle boundary. Full cloud persistence/ownership, retention and V0.1 release gates are not claimed. See [architecture](architecture/unit-10-local-lifecycle.md).

## 1. Approved checkpoint

Approved Unit 9 was staged, committed and pushed as **`baf240146b9be68856af1ab4f11c93825f1d8a47`**, `feat: add local attempt continuity with IndexedDB`. Local `main`, tracked `origin/main` and GitHub `main` matched that checkpoint and the tree was clean before Unit 10 began. The root specification, AGENTS, implementation plan and initial approved policy were verified unchanged. No Unit 10 staging, commit or push is authorised or performed.

## 2. File inventory

Created:

- `lib/contracts/local-lifecycle.ts`: lifecycle port, ended attempts, descriptive findings, Reset metadata and export contract.
- `lib/persistence/local-lifecycle-policy.ts`: pure identity, archive, validation, current-finding correlation and export selection.
- `lib/persistence/reset-source.ts`: pure exact-source/revision Reset plan and freshness predicate.
- `features/persistence/local-data-controls.tsx`: local data actions, keyboard confirmation dialogs and download adapter.
- `tests/unit/local-lifecycle.test.ts`: 49 lifecycle/validation/export/reset/conflict/failure tests.
- `tests/e2e/local-lifecycle.spec.ts`: 18 production-browser scenarios with native IndexedDB and real multiple pages.
- `docs/architecture/unit-10-local-lifecycle.md`: decisions, contracts and limitations.
- `docs/phase-2-unit-10-review.md`: this review.

Modified:

- `lib/contracts/local-attempt.ts`: optional typed lifecycle port/metadata save and explicit paused state; active schema unchanged.
- `lib/persistence/indexeddb-attempt-store.ts`: atomic archive/replacement/deletion, validated-caller metadata save, record enumeration and explicit abort on synchronous transaction-operation failure.
- `features/persistence/local-attempt-session.ts`: serialized lifecycle orchestration, metadata/history, recovery/export, current identity guards and save resumption after a failed action.
- `features/problem/problem-workspace.tsx`: environment-generation remount and lifecycle announcements.
- `features/code-editor/code-workspace.tsx`: local controls, busy boundary and synchronous read-only findings for historical capture.
- `features/next-step/next-step-panel.tsx`: mounted disclosure runs before paint to close a keyboard acceptance timing window; existing safety/consent policy unchanged.
- `app/globals.css`: local-control spacing and readable native modal layout/backdrop.
- `README.md`: approved checkpoint and current lifecycle scope/documentation.

No authored content, recogniser, selector, planner, application/undo policy, runtime/worker, assessment/classification policy, dependency/lockfile, authority/planning/policy file or existing test changed. Eight modified and eight new files in total.

## 3. Lifecycle contract and architecture

Pure functions under `lib/persistence` define fresh attempts, exact Reset planning, descriptive findings, ended records and supported export selection. Typed contracts live under `lib/contracts`. Native IndexedDB handles bounded transactions. `LocalAttemptSession` serializes continuity and explicit lifecycle operations. React renders source-independent decisions, consent and status; Monaco is used only for confirmed source replacement. Unit 7, Unit 8 and Step Engine remain storage-agnostic and zero-LLM.

This unit operates on authored problem **`add_two_numbers`**, content version **1**, at `/problem/add-two-numbers`. Export/record schema version 1 and the lifecycle policy version are separate from that authored content version.

| Action | Attempt identity | Source/help | Current authority |
| --- | --- | --- | --- |
| Compatible reload | Same | Exact saved source and help | Fresh recognition, fresh Run and Undo environment |
| Reset source | Same | Starter source; all help retained; pre-reset snapshot retained | Source change invalidates old functional evidence |
| Restore pre-reset source | Same | Exact prior snapshot; help retained | Fresh Run still required |
| Confirmed new attempt | New UUID | Starter source and clean assistance; predecessor archived | New editor/runtime/assessment/plan environment |
| Reload saved attempt | Saved validated identity | Latest saved source/help; conflicting draft discarded only after consent | New environment and fresh Run |
| Continue without local saving | Same | Keep current in-memory source/help | Current evidence rules remain; saving paused |
| Confirmed local deletion | New UUID | All authorised stored records cleared, fresh starter attempt | New environment and fresh Run |

## 4. Start New Attempt semantics

Explicit Start new attempt opens a labelled confirmation explaining what ends, what stays historical and what starts clean. Cancel/Escape leaves source, identity and help untouched. Confirmation archives the exact meaningful closing draft and assistance, including pending unsaved work, before replacing active storage in the same transaction. Current authored problem/content and starter source are used for the new UUID. The prior assisted solution is not copied into a supposedly independent attempt.

The full active workspace is remounted. Old runtime, recognition, proposals, edit plans, pending repair/acceptance, native Undo and targeted receipts are discarded. Assistance counters begin at zero; functional assessment is Not run. The new attempt can become Independent only after its own fresh source/evidence satisfy both checks.

## 5. Previous-attempt preservation

Schema-1 `ended-attempt` stores original record identity/problem/content/start time, closing source/evidence, end time, neutral `started-new-attempt` reason, optional current descriptive finding and Reset snapshots. Supported and Guided Independent findings remain associated with their original attempt. Incomplete work is preserved as ended/incomplete, not failure. No historical finding enters a new current assessment or mastery state.

In intentionally paused/unavailable memory mode, prior attempts remain in this tab's memory and export, with an explicit durability warning. Failed archive/replacement leaves the current identity/source intact. Conflicting revisions cannot overwrite another tab's saved record.

## 6. Reset boundary and exact Undo/retrieval

Reset source always confirms replacement. It stays in the same attempt and retains Hint/Next Step history, classifications captured at meaningful Reset points and the exact prior source. Pure planning checks source, revision, problem/content and identity. Monaco uses `executeEdits`, Undo stops and `pushEOL`; it does not use `setValue`/`setEOL` to clear the learner's Undo stack.

Restore pre-reset source is confirmed and available after a compatible reload in the same attempt. Exact Unicode, comments, blanks, spaces and CRLF are preserved. Two reveals followed by Reset/manual completion still produce Supported. Native Undo of Reset/restoration retains assistance and cannot revive old functional PASS. New attempt/deletion does not carry old retrieval capability.

## 7. Storage keys and transaction contract

Preserve database `beginner-coding-local-v1`, database version **1**, store `attempts` and the exact Unit 9 active record. Active key remains problem ID. Add `history:<attemptId>` for ended evidence and `metadata:<attemptId>` for meaningful Reset snapshots. No implicit migration or new per-keystroke source table.

Archive + active replacement uses revision/identity CAS and checks history ID collisions within one read/write transaction. Reset metadata and active source commit together. Delete uses clear + fresh record put in one transaction, without validating corrupt records. Transaction completion is required for success. Synchronous queued-operation failure aborts the whole transaction, preventing a failed fresh-record write from committing an earlier clear. Older tabs fail CAS after a new identity/deletion and cannot resurrect old records.

## 8. Export schema and scope

Export local learning data downloads **`beginner-coding-local-learning-v1.json`** entirely in-browser, only after user action. Export version 1, lifecycle policy `local-attempt-lifecycle-v1`:

| Field | Meaning |
| --- | --- |
| `exportedAt`, `scope` | Export timestamp and `this-browser-local-learning-data` |
| `current` | Validated stored active snapshots, not necessarily this conflicted tab's draft |
| `history` | Validated stored ended attempts with their original identity/evidence |
| `metadata` | Validated stored meaningful Reset history |
| `memoryDraft` | Optional exact unsaved current source/help/metadata, explicitly `memory-only` |
| `memoryHistory` | Available ended attempts created while saving was unavailable/paused |
| `omittedUnsupportedRecords` | Count of values omitted rather than serialized unsafely |
| `storageAvailable` | Whether stored browser data could actually be read |

No import or upload. No per-keystroke source log, profile, location, browser-history data, secrets, executable runtime result, parse/recognition object, plan, consent or Undo receipt is serialized. Run IDs/status summaries in historical findings are descriptions only. Invalid oversized drafts fail export rather than truncate evidence. Export during conflict preserves saved data and draft separately; no merge.

## 9. Delete behaviour and failure

Delete local learning data has a distinct destructive name and explicit confirmation describing irreversible local removal. Cancel preserves everything. Confirmed success clears authorised active/history/metadata/corrupt values and commits a uniquely identified fresh starter attempt. UI explicitly says deleted on this browser; there is no account/cloud claim.

Real browser fault injection proves that a synchronous fresh-record write error after queued clear aborts removal: original source, ID and records stay; UI says deletion failed. Storage unavailable likewise cannot claim success. Successful deletion followed by reload retains only the fresh identity/help-free source; a stale tab cannot overwrite it with older records.

## 10. Attempt and request identities

Compatible reload preserves the same stable attempt ID. New attempt and successful deletion generate UUIDs checked against active/history/in-memory predecessor IDs. Duplicate candidates are refused. New browser requests use existing UUID generation and remain scoped to the new attempt; original historical request IDs never enter B's assistance history. Late old-identity callbacks are ignored by continuity. No ID reset or inferred merge occurs during conflict.

## 11. Local save status and failed-operation handling

Saved locally is emitted only after commit; saving remains browser-local with no cloud backup. Loading, pending, unavailable, invalid, incompatible and conflict states remain, with an additional explicit saving-paused state. Editing/help in paused mode changes memory only. Failed lifecycle operations do not strand an unsaved draft after clearing its debounce: ordinary safe saving resumes, or write failure produces unavailable status. Existing five-second storage bounds and source/event/record bounds remain.

## 12. Conflict detection and recovery

Two real pages in one browser context load the same attempt. A newer committed revision prevents the other tab from writing; its source/help stay in memory, with visible conflict status. Export can preserve that draft before recovery.

Reload saved attempt confirms discard, validates the latest compatible saved snapshot and remounts with its identity/evidence only. No draft help is merged into it. Continue without local saving keeps the current draft and same identity fully usable for Hint/Next Step/editing/Run/classification, with honest paused copy. Starting new remains an independent explicit action; attempting it against a conflicting saved revision fails without overwriting either source.

## 13. Fresh assessment and transient-state rules

Restoration/recovery/new attempt/deletion creates new Monaco/runtime/assessment coordination. Concepts are recomputed using the actual parser; functional PASS requires a new actual Run. Old descriptive PASS cannot become authority. Reset/restoration emits ordinary source changes, including EOL changes, so Undo/text resemblance cannot revive old evidence. Pending repair preview acceptance and old native/targeted Undo are absent after a new environment. Existing stale run/parser/plan checks are unchanged.

## 14. Historical classification handling

Only currently source/problem/content/workspace/revision-correlated findings are captured. Synchronous evidence notifications avoid relying on older React-render state. Findings retain separate functional/concept statuses, completion kind, original run ID, disclosure count, source/time and policy versions. Unavailable/stale correlation produces null rather than invented success. Validation checks disclosure counts against retained events and rejects an Independent finding with code exposure. Historical classification is never recomputed using a different attempt's help or promoted to mastery.

## 15. Validation, corruption and limits

Strict schemas treat IndexedDB values as untrusted. Validate each nested source/evidence record and identity/reference/version/time; reject extra actionable fields. History and metadata each have a 4 MiB value bound; Reset history is capped at 100 meaningful snapshots. Existing 50 KiB UTF-8 source and 2,000 entries per evidence array remain. No truncation or automatic retention/migration is introduced.

Corrupt history cannot crash the workspace and is omitted from export with a count. Corrupt reset metadata is retained, not used to restore source, and announced. Reset/new-attempt is refused if it would silently discard unverified reset history. Source editing/Run remain available. Explicit Delete can clear all such data without parsing it. Unsupported schemas/content versions are not reinterpreted as current authored content.

## 16. Persistence-unavailable fallback

Learning remains functional in memory: editing, Hint, Next Step, real Python, separate assessment and attempt classification. Explicit in-memory new attempt keeps its predecessor for export and starts clean, with a reload-loss warning. Export states when it could not read stored records. An actual archive transaction failure preserves the current attempt rather than pretending it was saved. Deletion failure never claims removal.

## 17. Accessibility

Controls follow existing source/Run controls; the first keyboard mapping remains unchanged. Native labelled dialogs use a safe initial Keep current work focus, Tab/Enter confirmation, Escape cancellation and trigger-focus restoration. New environment focus returns to its local action. Save and lifecycle feedback use readable polite live text. Destructive names and descriptions explain loss/preservation/local scope; no colour-only status or time gate. Environment-replacing controls are disabled during runtime loading/execution or a Next Step transaction.

The final production screenshots were visually inspected: controls, focus ring, local-deletion announcement and separate fresh assessment are readable. This does not replace a full screen-reader/novice review.

## 18. Privacy and deferred functionality

Store current continuity, meaningful Reset/closing snapshots and existing authored support events only. No added per-keystroke text history, hidden profiling, server submission or LLM call. No dependencies/content versions changed. Supabase/Auth/cloud sync/import/RLS/server/session/mastery/transfer/rematch/Reflection Gate/loops/analytics dashboards remain deferred. Retention automation, legal/privacy review, other browser/deployed verification and public-release ownership gates are not claimed.

## 19. Unit/integration results

**49 dedicated Unit 10 tests passed. All 427 unit/integration tests passed across 12 files**, including all 378 previous tests unchanged; exit code 0. Covers fresh IDs/duplicate rejection, clean assistance, zero/one/two historical classifications, source/identity/version/workspace/revision mismatches, archive validation, Unicode/EOL Reset correlation, corruption/authority rejection, export/draft separation, omitted records, byte bounds, new/Reset/delete/reload lifecycles, same-attempt exposure retention, failure/rollback state, exclusivity, paused/unavailable memory history and deterministic non-mutation.

## 20. Browser verification and regression groups

Final complete suite: **106 passed in 4.4 minutes, exit code 0**, with no skipped tests (18 Unit 10 + 88 existing). Command: `npm run test:e2e -- --max-failures=0`, serving the final production build on local Chromium. No existing test/expectation changed, deleted or skipped.

| Suite | Tests | Final result |
| --- | ---: | --- |
| Unit 10 lifecycle | 18 | Passed |
| Unit 9 continuity | 19 | Passed unchanged |
| Unit 8 classification | 12 | Passed unchanged |
| Unit 7 assessment | 12 | Passed unchanged |
| Unit 6 learner Next Step | 8 | Passed unchanged |
| Unit 5 application/undo | 7 | Passed unchanged |
| Unit 4 planning | 4 | Passed unchanged |
| Unit 3 selector | 3 | Passed unchanged |
| Unit 2 recognition | 5 | Passed unchanged |
| Unit 1 mappings/Hint | 5 | Passed unchanged |
| Phase 1 infrastructure | 13 | Passed unchanged |
| **Total** | **106** | **Passed** |

The new scenarios use native IndexedDB and real multiple pages in a shared context, Monaco, real Tree-sitter and worker Pyodide. Browser contexts isolate scenarios. Explicit cases cover cancellation/confirmation, history/exposure, fresh Run, clean B classification, IDs/request IDs, pending repair discard, native Undo, exact CRLF restoration/retrieval, JSON download/privacy scope, corrupt records, atomic deletion/archive failure, stale writer rejection, conflict export/reload/pause, full unavailable-storage learning and keyboard/live announcements.

An earlier 16-scenario run exposed CRLF normalization during restoration. Corrected with undo-aware `pushEOL`; all 16 then passed. The first 106-test full run completed **105 passed / 1 failed** in 5.0 minutes: unchanged Unit 6 keyboard repair acceptance at `tests/e2e/learner-next-step.spec.ts:95`. Accept could mount disabled until the passive disclosure effect; a fast Enter could remain focused on Next Step. `useLayoutEffect` now records the mounted exact-code disclosure before paint and enables its acceptance while preserving consent/source guards. The unchanged regression subsequently **passed five consecutive repetitions in 9.1 seconds**, exit code 0. These earlier runs are not claimed as final full-suite success.

The second complete run finished **105 passed / 1 failed** in 4.4 minutes, with **all 88 prior regressions passing**. Its new Unit 10 keyboard scenario attempted to read Monaco before the async confirmed transition/remount completed. The new test now additionally waits for the confirmation dialog to close and the attempt identity to change before checking the fresh editor; no earlier assertion was removed or relaxed. That scenario **passed five consecutive repetitions in 11.4 seconds**, exit code 0. The final complete suite ran after this correction and the final Reset content/policy correlation checks.

The final suite verifies real editable Monaco, valid/partial Tree-sitter parsing, actual dedicated-worker Python/stdout/stderr/exceptions, infinite-loop responsiveness, Stop and worker recreation, stale messages, external/runtime/output/trace limits and the unchanged 60-second initialization timeout/retry path. No check was blocked or left unable to run.

## 21. Static/content/build checks

| Check | Completed result |
| --- | --- |
| Typecheck after final production changes | Passed |
| Lint after final production changes | Passed, zero warnings |
| Content validation | Passed: 1 problem, 1 planning profile, 1 assessment profile, 2 expectation fixtures, 1 synthetic fixture |
| Production build after final changes | Passed, exit code 0; three static routes retained |
| Whitespace/diff sanity | Passed for tracked changes and all eight new files, including the completed report |

The production build prepares the same-origin Monaco/Tree-sitter/Pyodide assets. Dependency versions and lockfile remain unchanged. No dependency audit was required or rerun for this unit; no new security-audit result is claimed. Browser tools emit the existing non-failing NO_COLOR/FORCE_COLOR warning.

## 22. Risks, limitations and ambiguities

- Browser-local storage can be unavailable, cleared or evicted. Pending saves and in-memory history can be lost on abrupt shutdown/reload. Saved locally confirms a transaction, not cloud backup.
- No automatic merging or cross-tab synchronization. A failed conflict transition preserves memory and offers deliberate export/reload/pause. Another tab's unsaved in-memory work cannot be deleted remotely; its later writes are rejected against the fresh saved identity.
- Unsupported/corrupt content/schema records are retained but not restored/exported as valid data. Creating a persisted new attempt requires a verifiable predecessor and matching revision; incompatible/corrupt saved predecessors need explicit recovery/deletion or a separately approved migration policy.
- Bounded Reset/archive/export validation can refuse an operation instead of truncate auditability. There is no retention job or automatic history pruning; public-release retention still needs implementation/review.
- Reset/restoration deliberately replaces the whole source after consent. This is separate from the one-action Next Step planner. Its meaningful snapshots add no application/repair capability; prior Undo receipts may become ineligible after a manual Reset as usual.
- Existing semantic subset and exact stdout policy remain; client-side descriptions are not anti-cheat or hardened security evidence. Historical findings are descriptive only.
- Verification covers local production Chromium. Full screen-reader/novice/usability, other supported browsers, deployed assets, account ownership/privacy and public-launch gates remain outstanding.

## 23. Git status and scope

Local `main`, tracked `origin/main` and GitHub `main` were reverified at approved Unit 9 **`baf240146b9be68856af1ab4f11c93825f1d8a47`**. Unit 10 has eight modified tracked files and eight new files in item 2. Nothing staged, committed or pushed for Unit 10. Canonical specification/AGENTS/plan/policy, authored content, dependency/lockfile and every prior test remain unchanged. Unit 11 has not begun.

## 24. Exact proposed Unit 11 — requires approval

**Actual execution-trace replay for this one workspace:** present bounded current trace with Previous/Next and Play/Pause, distinguish variables not yet created from None, and connect the current replayed line to high-confidence existing problem/logic/code mappings. Consume only real worker traces; reject source/version/environment-stale replay after editing, Reset, new attempt, deletion or recovery. Test true line/variable transitions, exception/capped trace, fresh-runtime boundaries, keyboard controls and all existing regressions. No live breakpoint/step-into/step-over/watch debugger, new curriculum, mastery, sessions, cloud persistence or LLM. Unit 11 is a proposal only and has not begun.
