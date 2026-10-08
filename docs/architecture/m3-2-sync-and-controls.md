# M3.2: Local-first sync and learner data controls

Decision date: 8 October 2026 (Australia/Brisbane).

Authority: the [root specification](../../Product_Specification_v1.0.md), Sections 14, 16, 19.6–19.7, 21–23 and AC-25–27, plus the Product Owner's M3.2 authorization. This record does not replace learning policies or declare V0.1 released.

## Boundaries

The existing learning database remains the immediate authority for learning. Meaningful records are projected into a separate native IndexedDB database, `beginner-coding-cloud-sync-v1`, without delaying learning on network requests. The separate container preserves the original local lifecycle and its deletion semantics. Pull-only memory providers support best-available export when device storage fails; they do not publish typing histories.

`lib/contracts/sync.ts` owns schema version 1 and `owned-outbound-sync-v1`. Pure `sync-policy.ts` validates reconciliation, ordering and backoff. `sync-engine.ts` coordinates durable captures and network work independently. `sync-store.ts` provides bounded native transactions. `browser-session.ts` composes identity, ownership, storage, transport and notifications. React provides controls and status only; it does not grade or merge records.

The production gateway is `supabaseSync`. The previous M3.1 adapter remains exported for its unchanged compatibility tests; production writes use the new generation-aware RPC boundary.

## Queue and reconciliation

Validated sessions, attempts, interaction events, selected snapshots, execution summaries, help usage, misconception observations, evidence and derived cache records retain their semantic IDs and original content/policy versions. Session Lab findings and stored final elapsed values travel inside session state. Standalone current Lab arrangements remain local and exportable. No timer ticks, keystrokes, drag coordinates or replay frames are queued.

Items distinguish pending, syncing, synced, retryable failure and blocked. Captures serialize separately from flushes. A completion acknowledgement compares the exact captured record so it cannot mark a concurrently newer version synced. Sessions precede attempts, snapshots precede referencing runs, and other attempt children follow their parent. Dependency failures remain retryable rather than losing records.

Stable table/record keys, database primary keys and idempotent RPCs protect ambiguous request failures. Compatible session revisions, attempt source revisions and state timestamps support narrow updates. Final attempt findings can enrich null findings without later null records erasing them. Equivalent snapshot content deduplicates despite different capture triggers. Incompatible equal-revision content is blocked and preserved; unrelated attempt IDs never merge.

Automatic item retries use persisted exponential backoff from one second to five minutes, capped at 30 attempts. Online notification and a 30-second scheduler resume eligible work. Explicit retry may retry transport failures; it does not override version conflicts or identity barriers. Queue capacity is 4,000 records / 24 MiB, with up to 20 preserved conflict variants per item. Capacity errors preserve existing storage rather than truncating it.

## Ownership and concurrent tabs

Pending records bind to a known UID before upload. Missing identity keeps them local; changing UID blocks old owned records rather than creating another guest or reassociating history. A successful same-UID anonymous upgrade therefore keeps the same queue and owned history. Hosted identity-upgrade verification remains required.

Web Locks serialize sync and deletion across cooperating tabs. Native transactional queue updates, stable remote IDs and server control-row locks provide final race protection when browser coordination is unavailable. BroadcastChannel tells other tabs to reload after deletion; epoch checks reject pre-deletion capture even if a message is missed.

## Cloud mutation boundary

Migration `202610070002_sync_and_deletion.sql` keeps existing ownership RLS and composite foreign keys. Direct authenticated mutation privileges on the ten learner tables are revoked. Three narrowly scoped functions obtain their owner solely from `auth.uid()`: `learning_data_generation`, `sync_learning_record`, and `delete_learning_data`. Each has an empty fixed search path, schema-qualified references and restricted execution grants. The sync function whitelists tables, validates records and serializes on the owner's control row.

This follows official [Supabase function security guidance](https://supabase.com/docs/guides/database/functions) and [RLS guidance](https://supabase.com/docs/guides/database/postgres/row-level-security). SECURITY DEFINER requires a trusted migration owner and deployment audit; it is not permission to expose privileged credentials. No client service-role key or arbitrary target-owner argument exists.

Local PGlite tests execute real PostgreSQL migrations, grants, constraints and functions with an Auth-schema fixture. They do not prove hosted JWT, Auth, email delivery or PostgREST behavior. No migration was applied to a hosted project in this task.

## Unified export

Learner-initiated JSON uses export version 1 and `unified-learner-export-v1`. It validates supported local sessions/plans/seeds/content versions, attempts and ended history, metadata, Lab state/time and evidence ledgers. Normalized meaningful records combine queue and owner-filtered paginated cloud reads. Pending records and conflicting variants remain explicit; equivalent stable identities deduplicate. Rematch/transfer relationships remain in the existing validated session/evidence structures.

`cloudRecords` is the reconciled normalized collection, including queued local representations; it is not a promise that every member is remotely saved. `pendingRecords`, `conflictingRecords`, `memoryRecords` and `scope` explain provenance and completeness. Derived states use the existing pure evidence policy. Snapshot source retains exact bytes, including CRLF. Export excludes Auth tokens, credentials, unrelated browser metadata and raw execution traces.

Unavailable cloud produces an explicitly scoped local export. Unsupported containers remain stored and are counted as omitted instead of fabricated into current records. Incompatible sync metadata does not prevent learning or best-local export. Cloud reads are bounded at 20,000 records per table and fail explicitly rather than silently returning a supposedly complete truncated export. There is no automatic cloud-to-editor restoration or collaborative merge UI.

## Deletion protocol

Delete learning data requires explicit confirmation, with cancellation and keyboard containment. Device-only controls remain distinguished from deletion of owned cloud history. Auth-account object deletion is explicitly unavailable pending a trusted administrative boundary; browser admin credentials are prohibited.

The service quiesces network work, records a durable versioned intent and rotates the local epoch before clearing learning data. It then clears main-device sessions, attempts/history, Lab state, evidence, snapshots and outbound copies, marks the intent `deviceCleared`, clears visit memory, and notifies tabs. Startup resumes an interrupted already-confirmed local cleanup before importing history. Explicit confirmed deletion may remove incompatible containers; ordinary reads never overwrite them.

Cloud deletion runs before uploads under the correct owner. Offline intent remains pending and obeys retry bounds. The server deletes all ten owned learner tables, including standalone evidence, rotates a remote generation and records the request UUID. Old-generation uploads cannot resurrect deleted learning. Idempotent receipts prevent a repeated old request deleting newly created learning; receipt capacity is 1,000 and must fail safely if exhausted. Only minimal ownership/generation/deletion metadata remains, not learner source.

If safe ownership cannot be recovered, the UI reports device deletion without claiming cloud deletion. The existing Auth identity is retained so a pending destructive intent does not accidentally create another learner identity.

## Deadline fix and release debt

An unchanged Practice Timer regression exposed a native IDB completion-event race: a deadline could abort an already committed transaction. `abortAtDeadline` catches only that finished-transaction `InvalidStateError`; active transactions still abort at five seconds. Learning timer policy and all legacy test assertions remain unchanged.

Hosted own-row/cross-user/anonymous API checks, real same-UID email upgrade, deployed browser validation, broader browser accessibility, actual retention scheduling and abandoned-guest cleanup remain M4 environment/release gates. Existing retention metadata is not a running retention job. Cloud records are learner history, not server-attested examination results. M3.2 does not implement M4, additional content, LLM calls or server-side Python.
