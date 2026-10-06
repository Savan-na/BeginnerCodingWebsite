# Unit 10: Explicit local attempt lifecycle

Authority: [root specification](../../Product_Specification_v1.0.md), Sections 8.10, 12.1, 14.2–14.7, 15.4–15.7, 16.1–16.3, 19.6, 20.3–20.4, 21–22; foundations for AC-19/25/26/27. Explicit product-owner Unit 10 approval defines this browser-local scope; it does not complete cloud ownership, retention or public-release gates.

## Identity and authority

Reload restores the same validated active attempt. Reset replaces source inside that attempt; help and attempt identity remain. A deliberately confirmed new attempt archives the prior closing snapshot, then starts the authored starter source with a new UUID and empty assistance. Confirmed local deletion removes this product's local store contents and creates another new attempt.

New attempt, deletion and saved-attempt recovery remount the entire active workspace using an environment generation key. The old Monaco model, native undo stack, targeted undo receipts, pending repair consent, runtime client and assessment coordinator are disposed. Fresh recognition recomputes concepts; functional success requires a new actual Run. Historical findings are never fed into assessment, classification or Step Engine. Late assistance callbacks belonging to a previous identity are ignored at the continuity boundary.

## Storage decision

Keep the approved IndexedDB database `beginner-coding-local-v1`, database version **1**, store `attempts` and exact schema-1 active record unchanged. The active key is the problem ID. Add separate keys:

| Key | Value |
| --- | --- |
| `history:<attemptId>` | Strict schema-1 ended attempt: pinned record, endedAt, neutral end reason, optional descriptive finding, meaningful Reset snapshots |
| `metadata:<attemptId>` | Strict schema-1 Reset history for the current attempt |

This needs no upgrade or implicit migration and preserves old active-record consumers. Ordinary editing still replaces one current snapshot. Metadata is written only once an explicit Reset exists; there is no added per-keystroke source table.

New-attempt archive + active replacement share one read/write transaction, guarded by expected revision/attempt/problem/content identity and unused history IDs. The exact current draft, including unsaved source/help, is archived; another tab's revision cannot be overwritten. Reset metadata and the active snapshot are committed together through the same CAS. Delete uses clear + fresh-record put in one transaction, without parsing corrupt records. Synchronous operation failures explicitly abort queued writes; success is published only on transaction completion. A stale tab's later write fails identity CAS after deletion.

## Descriptive snapshots and validation

`HistoricalFinding` contains attempt ID, exact source, capture time, assessment/classification policy versions, separate functional/concept statuses, attempt completion kind, revealing-request count and original run ID. These are audit descriptions, not runtime results or executable capabilities. The UI reads synchronous current evidence notifications, then a pure function checks source/problem/content/workspace/revision correlation before copying the description. An unavailable current finding is null, not fabricated success.

Every ended/Reset record is validated against the current supported pinned problem. Finding/source/identity and disclosure-count consistency are checked. Strict schemas reject extra fields, transient authority, invalid times, unsupported versions and malformed nested records. Each metadata/history value is bounded to 4 MiB; Reset history has a 100-snapshot maximum. Existing 50 KiB source and 2,000-event limits remain. Bounds reject an operation/saving with clear feedback rather than truncate history.

Corrupt reset metadata does not enter the editor. The active source can continue normally, with an explicit warning. Reset/new-attempt is refused when it would silently discard unverifiable reset history. Export omits unsupported values and reports their count. Explicit Delete still clears them without validation. Unsupported historical content versions require a future explicit migration/content-registry policy; they are not silently reinterpreted.

## Reset and exact source

Confirmed Reset records a meaningful pre-reset snapshot, retains all prior evidence, and uses Monaco's undo-aware full-source replacement. This is a deliberately consented Reset, not a Next Step or independent completion. The exact pre-reset snapshot is available through Restore pre-reset source, including after compatible reload within the same attempt. `pushEOL` preserves CRLF/LF restoration with native Undo; `setValue`/`setEOL` are not used. A pure Reset plan checks exact source, revision, problem/content and attempt identity. Current assessment receives normal source-change invalidation. Help counts never reset because source was cleared or restored.

## Export and deletion

User action downloads `beginner-coding-local-learning-v1.json`: export version 1, lifecycle policy `local-attempt-lifecycle-v1`, export time, explicit browser-local scope, validated current/history/metadata records, optional labelled unsaved memory draft, available in-memory historical attempts, omitted-record count and storage availability. Saved data and conflicting drafts remain distinct. There is no merge, upload or import. If storage cannot be read, the export explicitly contains only the available in-memory data. Oversized invalid drafts fail export without truncation.

Delete's confirmation describes irreversible source/evidence removal and local scope. The transaction replaces all authorised store contents with a fresh starter attempt. If removal/replacement fails, old data stays and the UI reports failure; it does not remount a pretend fresh workspace. There is no cloud/account deletion claim.

## Conflict and unavailable storage

Reload saved attempt always requires consent because it discards the tab's current source/help and native Undo. It validates and restores the latest saved record, then remounts for fresh analysis/Run. Continue without local saving keeps the same identity/source/help usable and labels saving paused. Neither action heuristically merges histories or automatically starts a new attempt. Export remains available during conflict.

A new attempt can be intentionally created in memory when storage is unavailable, or after explicit saving pause. Its predecessor remains in memory for export, with a warning that reload can lose it. A failed archive transaction leaves the current attempt unchanged. Failed deletion never claims success. Browser-local storage eviction, shutdown before commit, missing metadata and cross-tab drafts remain limitations; this is not cloud backup or an anti-cheat boundary.

## UI and deferred work

Lifecycle controls follow the existing editor/Run controls so prompt-mapping keyboard order stays intact. Native modal dialogs have descriptive labels, safe initial Cancel focus, keyboard confirmation, Escape cancellation and trigger-focus restoration. Lifecycle and save messages use polite live text; no colour-only signal. Controls that recreate the environment are disabled during runtime loading/execution or a Next Step transaction; Stop remains available first.

Pure policy/validation lives in `lib/persistence`; typed contracts live in `lib/contracts`; the native adapter handles transactions; the continuity coordinator owns serialized state/operations; React renders controls and consent. Assessment/classification/Step Engine remain storage-agnostic. No dependency, authored content or prior regression changes. Supabase/Auth/sync/import/retention automation/mastery/transfer/rematch/sessions/Reflection Gate/loops/LLM remain deferred.
