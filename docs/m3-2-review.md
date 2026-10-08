# M3.2 — Sync, Export, Delete and Final Cloud Audit

Review date: 8 October 2026 (Australia/Brisbane).

**All available local verification completed:** 1,380/1,380 unit/integration tests and 297/297 production-browser tests passed. Hosted Auth/email/API verification remains pending because no hosted test project was configured. M3.2 is uncommitted and unpushed. M4 has not begun; there is no M3.3.

Authority: [canonical specification](../Product_Specification_v1.0.md), Sections 14, 16, 19.6–19.7, 21–23 and AC-25–27, and the approved M3.2 scope. See the [architecture record](architecture/m3-2-sync-and-controls.md) for exact policies, privacy boundaries and release debt.

## Approved checkpoint

M3.1 was committed and pushed as `546efd4a9be8baa32a6c5a8a69fcfd6e7a79e592`, `feat: add secure cloud identity and persistence`. Before M3.2, local `main`, tracking `origin/main` and GitHub `main` matched and the working tree was clean. No dependency was added or repinned in M3.2. Supabase JS remains **2.117.2**, test-only PGlite **0.5.8**; the complete existing pins remain in `package.json` / `package-lock.json` unchanged.

## Files created or materially changed

Eight modified tracked files:

- `features/persistence/cloud-account.tsx`: learner export/deletion controls alongside the existing account boundary.
- `features/persistence/local-attempt-session.ts`: pull-only memory export and outbound-copy cleanup for existing device deletion.
- `features/session/continuity.ts`: pull-only current session export provider.
- `lib/persistence/cloud/browser-session.ts`: durable local-first composition, retries, import, export, deletion and fallback.
- `lib/persistence/cloud/supabase-adapter.ts`: generation-aware sync/delete RPCs and owner-filtered export reads.
- `lib/persistence/code-arrange-store.ts`: catch only already-finished transaction abort at the existing five-second deadline.
- `lib/persistence/indexeddb-attempt-store.ts`: clear device learning while retaining minimal cloud ownership metadata.
- `scripts/prepare-assets.mjs`: same-origin read-only sync contract inspection bundle.

Nineteen new files:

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

No existing test, canonical specification, AGENTS, approved implementation policy, learning content/policy, runtime, parser, worker or dependency pin changed. The timer fix repairs a real storage race; it does not change Practice Timer behavior or weaken its test.

## Sync behavior and evidence

Learning remains local-first. Meaningful validated records retain stable IDs and version metadata in a separate durable IndexedDB queue. Network work cannot delay queue capture or grade learning. Explicit persistence states represent partial completion. No typing, timer ticks, dragging coordinates or replay frames enter the queue.

The pure policy orders parent dependencies, compares compatible revisions and preserves incompatible conflicts. The coordinator persists bounded retry metadata, retries after connectivity recovery and rejects mismatched identity/generation. Web Locks coordinate tabs; transactional updates, remote uniqueness and control-row locks remain final safeguards. Tests cover an ambiguous successful write followed by a transport error and retry yielding one logical record.

Records bind to known ownership before upload. Missing identity stays local; another UID cannot silently inherit the queue. Same-UID permanent upgrade preserves ownership. Remote generation changes reject old uploads after deletion. Cloud read/write reconciliation does not regenerate sessions or merge different attempts by timestamp.

## Export coverage

Versioned validated JSON combines supported device records, available visit memory, pending normalized records and accessible cloud history. It includes sessions/plans/seeds/content versions, attempts and historical findings, interactions, selected source snapshots, bounded execution summaries, help usage, Lab arrangements/final elapsed values, evidence, derived states and existing rematch/transfer relationships where stored.

Equivalent stable records deduplicate; incompatible variants remain explicit. `cloudRecords` is a normalized reconciled collection and can include pending local representations. `pendingRecords`, `memoryRecords`, `conflictingRecords` and scope metadata prevent a misleading all-saved claim. Unsupported records remain stored and are counted as omitted. Unavailable cloud/storage produces honest best-local scope rather than invented data. Source bytes, including Monaco CRLF, are preserved.

Export excludes tokens, service-role/database credentials, Auth storage, unrelated browser metadata and raw traces. It includes only UID/anonymous identity metadata. Standalone current Lab state is local/exportable; completed session Lab history is in session records. This is not a per-move cloud archive.

## Deletion and security

Explicit confirmation supports Cancel, Escape, contained keyboard focus and clear local/cloud/account wording. Auth-account object deletion is deferred to a trusted administrative architecture; no browser admin credential exists.

A durable versioned tombstone precedes local cleanup. It rotates the device epoch, removes outbound copies, clears learning/history/evidence/Lab state and visit memory, then marks device cleanup complete. Reload resumes interrupted already-confirmed cleanup before import. Other tabs receive notification and old captures fail epoch checks. Confirmed destructive cleanup may remove incompatible containers; ordinary learning/export leaves them intact.

Offline cloud deletion remains pending under the known owner and runs before ordinary uploads. The RPC removes all ten owned learning tables, rotates generation and stores idempotent deletion receipts. Replaying an old deletion cannot erase new learning; old-generation uploads cannot restore deleted rows. Identity/control metadata remains only to enforce ownership and deletion. Unknown ownership is reported as device-only, never falsely confirmed cloud deletion.

The new migration revokes direct authenticated mutation and exposes three restricted functions using `auth.uid()` only, fixed empty search paths, schema-qualified references and table whitelists. Existing RLS/foreign keys remain active. Actual PostgreSQL policy/function tests use PGlite; SDK transport fixtures are separately labeled. Neither is hosted Auth/API proof.

## Verification

| Check | Completed result |
|---|---|
| Typecheck | Passed |
| Lint | Passed, zero warnings |
| Content validation | Passed; frozen M1.2 inventory and M2 session witnesses retained |
| Pure sync/export tests | 47 passed |
| Actual PostgreSQL/RLS/RPC tests | 82 passed |
| SDK adapter transport tests | 5 passed |
| Native deadline policy tests | 3 passed |
| Dedicated M3.2 unit/integration total | 137 passed |
| Complete unit/integration suite | 1,380 passed across 33 files |
| Focused production-browser suite | 26 passed: nine M3.2 and 17 unchanged Code Arrange tests |
| M3.2 production-browser tests | 9 passed |
| All prior production-browser regressions | 288 passed unchanged |
| Complete production-browser suite | 297 passed in 13.6 minutes; exit 0 |
| Production build | Passed; 15 static route entries |
| Production dependency audit | Passed, zero vulnerabilities |
| Complete dependency audit | Passed, zero vulnerabilities |
| Client/source/worker secret audit | Passed: 211 files, only two browser-safe environment names |
| Whitespace/protected scope audit | Passed, including all new files; protected files and old tests unchanged |

The first full browser run failed after 50 passes (one failure, 245 not run) in the unchanged Practice Timer test. Its real native IndexedDB transaction had committed before its completion callback, and a mocked-clock deadline attempted a second abort. The narrow `abortAtDeadline` fix retains the active-transaction five-second deadline and catches only finished-transaction `InvalidStateError`. Focused tests passed afterward. No old assertion was edited, skipped or disabled.

A subsequent complete run ended with 227 passes, one setup timeout and 69 tests not run. The affected average-temperature test reported a 2.9-hour setup against its 90-second limit during a long runtime interruption, consistent with machine/runtime suspension. This is not counted as a successful suite. The exact unchanged test passed on immediate rerun in 2.2 seconds (one test, exit 0), without a code/test change. The following full run completed successfully: 297 passes, exit 0, including that unchanged test and both real initialization-deadline/retry tests.

The nine new browser tests verify: exact unfinished session export; real Pyodide Run summary/source export after reload; cancellable accessible deletion; cross-tab cleanup; persistent native queue and ambiguous retry; persisted tombstone/old-capture rejection; offline loaded-session learning/export; interrupted confirmed deletion recovery; and incompatible sync metadata preservation with best-local export followed by explicit cleanup. Injected transport fixtures test retry deterministically; they are not claimed as hosted Supabase verification.

## Limits and pending environment gates

- No hosted project/configuration was available. Real anonymous Auth, email/permanent same-UID upgrade, authenticated/unauthenticated/cross-user API checks and deployed migrations remain **pending M4 environment gates**. No remote migration was applied.
- Secure Auth-user deletion is explicitly deferred. Learning-data deletion is implemented; this report does not claim account deletion.
- Actual retention scheduling and abandoned-guest cleanup remain release gates. Retention metadata alone is not a running deletion job.
- No automatic cross-device workspace restoration or live collaborative merge UI was added. Remote history is available through reconciliation/export; unsnapshotted typing is not promised as cloud recovery.
- Local production Chromium verification does not replace deployed-browser, broader browser or final accessibility/privacy release audits.
- Queue/export/retry/receipt capacities are bounded and fail explicitly. A blocked incompatible record requires review; automatic retries do not overwrite it.
- Client learning history is not server-attested exam evidence. Zero LLM and browser-worker-only Python remain intact.

## Git and next activity

Final state: `main` tracks `origin/main`; local, tracking and GitHub refs remain at approved M3.1 checkpoint `546efd4a9be8baa32a6c5a8a69fcfd6e7a79e592`. M3.2 has eight modified tracked files and nineteen new files, none staged, committed or pushed. The working tree is intentionally dirty with these 27 M3.2 files. No old test or protected product/content/dependency file changed.

Stop for Product Owner review. If accepted, the next action is an explicitly authorized M3.2 checkpoint. M4 deployment/environment validation requires separate approval and a hosted test project; it has not begun. There is no M3.3.
