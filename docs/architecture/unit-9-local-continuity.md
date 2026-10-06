# Unit 9: browser-local attempt continuity

Authority: [root product specification](../../Product_Specification_v1.0.md), especially Sections 12.1, 14.2–14.7, 16.1, 19.6, 20.4 and AC-25/AC-27, plus the product owner's explicit Unit 9 approval. The initial policy record and canonical specification are unchanged.

## Stored data and boundaries

Native IndexedDB database `beginner-coding-local-v1`, database version 1, object store `attempts`. One record per problem ID replaces the current source; it does not create a source history row per edit. Persistence schema 1 stores stable attempt/problem/content identity, start/update times, committed revision, source revision, exact source, classification-policy version and meaningful Hint/Next Step histories.

Current assessment, recognition, Tree-sitter nodes/ranges, runtime output/results/workers, selected proposals, executable edit plans, repair consent, editor handles and undo receipts are absent. Historical event edit coordinates and assistance source snapshots are audit data only; they never become an application capability. Strict record validation rejects extra actionable fields.

The application engine's optional read-only observer forwards actual editor exposure immediately, before awaiting post-edit verification. The learner flow deduplicates later bridging of that same event, and the panel forwards event snapshots synchronously to continuity. This keeps a pending source snapshot and its exposure in the same serialized record write. It does not authorize a pending transaction after reload or guarantee durability before commit.

`lib/persistence/` owns schema validation and the native adapter. `features/persistence/LocalAttemptSession` owns loading, append-only evidence, debounce, serialized writes and save status. React waits for restoration before mounting the editor; it only forwards meaningful source/evidence updates and renders status. Assessment and classification modules have no IndexedDB dependency.

## Freshness and identity

A compatible record retains its attempt ID and exact model source. Hint IDs and Next Step request IDs remain unchanged; new browser requests use UUIDs, event sequences continue after the historical maximum, and a duplicate request identity is rejected. The existing pure flow's default counter remains available to existing callers/tests; the browser composition supplies UUID generation explicitly.

Every restoration creates a new Monaco model, fresh assessment coordinator and runtime client. Source is reparsed and re-recognised. Functional assessment begins Not run and completion remains Incomplete until a new successful Run. Existing meaningful events seed Unit 8's append-only assistance coordinator. No old receipt, pending preview, acceptance, busy state or native undo stack is restored. Historical Undo/redo/cancel/reveal evidence remains.

## Validation and compatibility

Validate the persistence schema and classification-policy version, problem/content version, identity, timestamps, integer revisions, bounded source/record/events, event schemas, ordered unique sequences and request origins. Hint category, strength, band and disclosure must match the pinned authored Hint. Evidence must belong to the saved attempt and reference supported content.

Incompatible, malformed and contradictory records are retained unchanged. They do not enter the editor or current policies; the workspace creates a fresh in-memory attempt with an explicit warning, and automatic saving is paused. No migration or automatic overwrite is implemented.

## Save and conflict semantics

Manual edits debounce for 350 ms. Assistance changes schedule an immediate save. Writes copy the current draft and serialize; edits received during an in-flight write cause a later snapshot write rather than being overwritten by the older completion. Empty/truncated observer histories cannot delete earlier evidence. Duplicate event identities with contradictory data pause saving.

The adapter uses one read/write transaction to compare expected committed revision, attempt/problem/content identity and next revision, then replace the record. Only transaction completion permits Saved locally. A competing tab's incompatible revision returns Conflict without overwriting; that tab keeps its work in memory and pauses saving. There is no automatic merge or collaborative editing.

Visibility-hidden/pagehide and component cleanup request flushing. IndexedDB open/transaction attempts are bounded to five seconds. Source is bounded to 50 KiB UTF-8, each event source/text to the same bound, total serialized record to 4 MiB and each evidence array to 2,000 events. Over-limit data stops saving with an in-memory warning; it never silently trims exposure history or changes the runtime's limits.

Flushing is best effort. The UI asks the learner to wait for Saved locally before closing. An abrupt browser shutdown can lose pending edits/events. Storage can also be unavailable, denied, full, evicted or cleared; browser-local persistence is not a backup or cross-device guarantee.

## Scope and release limits

Clearing source does not generate a new attempt or erase evidence. No Reset/new-attempt control was added, and existing Reset semantics were not changed. No persistence retry/merge UI, export/deletion/retention job, Supabase, auth, server sync, mastery, transfer, rematch, session assembly, loops or LLM behaviour was implemented. Local lifecycle/privacy controls require a later approved unit before public release. This unit is one workspace's local continuity, not the full V0.1 persistence/privacy gate.
