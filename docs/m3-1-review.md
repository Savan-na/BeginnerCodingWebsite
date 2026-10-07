# M3.1 — Identity and Secure Cloud Persistence review

Review date: 7 October 2026 (Australia/Brisbane).

Implementation and all available local verification are complete for review: **1,243/1,243 unit/integration tests and 288/288 production-browser tests passed**. Hosted Supabase/Auth/email checks are **not verified** because no test project or browser-safe configuration is present. M3.2 has not begun. M3.1 is uncommitted and unpushed.

Authority: [canonical specification](../Product_Specification_v1.0.md), Sections 14, 16, 19.6–19.7, 21–23 and AC-01/25/26/27; explicit Product Owner M3.1 approval. The [architecture record](architecture/m3-1-cloud.md) explains decisions, limits, deployment prerequisites and the distinction between actual database testing, SDK transport fixtures and hosted verification.

## Files created or materially changed

Twelve tracked modifications:

- `app/layout.tsx`: client-scoped account/save surface after the learning content.
- `app/page.tsx`: honest local/cloud fallback copy; same guest entry.
- `features/code-editor/code-workspace.tsx`: meaningful Run/trace snapshot and current runtime-finding observer; bounded measured duration.
- `features/persistence/local-attempt-session.ts`: attempt opening and actual help-event cloud observers; local draft path unchanged.
- `features/persistence/local-save-status.tsx`: retain default local-only disclosure and distinguish configured cloud status.
- `features/session/continuity.ts`: observe session load and meaningful immediate actions.
- `features/session/session-surface.tsx`: narrow final-Lab review transition fix exposed by unchanged regression.
- `features/session/workspace-handoff.tsx`: completion capture after existing freshness checks.
- `lib/persistence/learning-evidence-store.ts`: cloud observation after successful local ledger commit.
- `next.config.ts`: allow only validated configured project origin for cloud connections; existing worker restrictions retained.
- `package.json` and `package-lock.json`: exact official client and test-only PostgreSQL additions; existing pins unchanged.

Nineteen new files:

- `.env.example`
- `features/persistence/cloud-account.tsx`
- `lib/contracts/cloud.ts`
- `lib/persistence/cloud/config.ts`
- `lib/persistence/cloud/identity.ts`
- `lib/persistence/cloud/supabase-adapter.ts`
- `lib/persistence/cloud/project.ts`
- `lib/persistence/cloud/coordinator.ts`
- `lib/persistence/cloud/browser-session.ts`
- `lib/persistence/cloud/ownership.ts`
- `supabase/migrations/202610070001_private_learning_records.sql`
- `scripts/audit-client-secrets.mjs`
- `tests/unit/cloud-persistence.test.ts`
- `tests/unit/cloud-adapter.test.ts`
- `tests/unit/cloud-rls.test.ts`
- `tests/unit/cloud-ownership.test.ts`
- `tests/e2e/cloud-local.spec.ts`
- `docs/architecture/m3-1-cloud.md`
- `docs/m3-1-review.md`

## Requested 49-item review

1. **M2.3 checkpoint:** committed/pushed `631aa07100080dbba83b3f91542a3d065eb5a3e8` (`631aa07`), `feat: add learning evidence summary and rematch`. Before M3.1, local `main`, tracking `origin/main` and GitHub `main` matched; the tree was clean. The approved 23 files were staged, with protected files unchanged.

2. **Files:** 31 total: twelve modifications and nineteen additions listed above. No application regeneration or prior-test change.

3. **Dependency:** official `@supabase/supabase-js@2.117.2`, exact pin. Registry latest 2.117.3 failed to install because its realtime tarball returned 404; the immediately preceding release installed and its SDK contracts pass. Test-only `@electric-sql/pglite@0.5.8` runs real PostgreSQL. No SSR package/CDN/unrelated application SDK; all previous dependency versions remain unchanged.

4. **Config:** exactly two public names: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. `.env.example` contains empty values only. Validated HTTPS origin/localhost and publishable or legacy anon key. Secret keys/service-role JWTs are rejected. No configured project, credential or production database change in this session.

5. **Anonymous identity:** official `signInAnonymously`; a verified unique authenticated UID becomes the owner. Authenticated anonymous users never receive public database access. Network calls have a 12-second deadline; learning is never gated by their outcome.

6. **Reuse:** SDK persisted/refreshable session plus `getUser` verification before accepting identity. Same-controller requests coalesce; project Web Locks serialise resolution where supported. No per-page/per-learning-session signup. Session reuse is proven in contract/SDK fixture tests, not hosted Auth.

7. **Local fallback:** no config/network/auth/association/cloud-write availability requirement for existing learning. Source, responses, assessment, assistance and evidence remain valid locally or in their existing labelled visit-only boundary. Cloud status is separate.

8. **Upgrade:** optional email update on the current anonymous user, then `email_change` OTP verification. Same UID/permanent status must be confirmed. An existing-account email OTP entry disables new account creation. Manual linking/anonymous sign-in/email-code delivery must be enabled in the configured project before hosted verification.

9. **Continuity:** same-UID conversion leaves stable IDs and database ownership unchanged. Immutable per-record UID associations prevent a different recovered account from receiving earlier guest records, including after reload. A fresh linked identity on an empty device can own new records. No guest-row copying/migration is implemented.

10. **UI:** account/footer after learning content; conditional Save across devices, existing linked-account recovery and verification form. Permanent save wording depends on actual cloud status. No registration wall, profile/social menu, forced account or sign-out control.

11. **Interfaces:** UI/controllers → validated projection → `LearningCloudStore` → adapter. Only `supabase-adapter.ts` imports the SDK or queries Supabase. Pure assessment/classification/evidence/session policies contain no query logic. Existing local stores stay separate and readable.

12. **Schema:** one versioned migration creates sessions, attempts, interaction_events, code_snapshots, hint_usage, next_step_usage, execution_runs, misconception_observations, skill_evidence and skill_states. Shared explicit owner/ID/version/time/correlation columns plus bounded domain payloads. No unnecessary public learner profile; email/identity remain in Auth.

13. **Ownership:** each table has non-null `user_id → auth.users`; primary identity is `(user_id,id)`. Same-owner composite session/attempt foreign keys and cascades. Update cannot change owner/ID. Client-supplied local ownership is never trusted by the projection.

14. **RLS:** enabled and forced on all ten tables. SELECT/INSERT policies restrict to `(select auth.uid()) = user_id`. Mutable UPDATE has both USING and WITH CHECK. No public all-guest policy, elevated write RPC or bypassing view.

15. **Grants:** revoke PUBLIC/anon/authenticated defaults on each table, then grant authenticated SELECT/INSERT; UPDATE only sessions/attempts/states. Events/evidence/help/execution/snapshots are immutable. DELETE is denied even for the owner in this batch; M3.2 owns the deliberate deletion path. Tests prove permitted operations and denied operations rather than pretending DELETE exists.

16. **Anonymous Auth:** A uses authenticated with an anonymous request claim; B uses authenticated with a permanent claim. They receive identical ownership restrictions. Actual SQL outcomes pass; hosted token/gateway validation is pending.

17. **Public unauthenticated:** `anon` read/write denied across all ten tables; actual grants and SQL errors verified. Public `anon` is distinct from an anonymous authenticated learner.

18. **Two-user isolation:** real PostgreSQL tests prove both directions: own inserts/reads, other-owner invisibility, forbidden other-owner insertion/overwrite/update/delete, owner reassignment rejection and same-owner foreign keys. This is not a mocked policy decision. The fixture supplies Auth schema/claims; it does not claim to validate signed Supabase tokens or remote API exposure.

19. **Sessions:** exact UUID, seed, task selection, bundle/policy/schema versions, index, task state/status/timestamps and bounded meaningful events. No new plan is generated at the cloud boundary. Initial/current session import is validated and read-only locally.

20. **Attempts:** exact attempt/session/problem/content/pattern/context, start/update time, shown Guided start scaffold, separate current Functional/Concept status, snapshot revision/workspace/run correlation and existing assistance classification/reveal count. Current-final summaries never embed the draft source or calculate a new classification.

21. **Evidence:** stable IDs and existing schema/policy/skill/dimension/context/outcome/help/transfer/misconception/run/source relationships preserved. Reproducible state caches include complete retained local witnesses for the affected pair; older normalised remote records are not claimed migrated. Cloud caches do not control local evidence state.

22. **Events:** existing bounded session vocabulary and actual help events only. Deferred typing/card movement updates, timer ticks and replay frames do not upload. No unrelated activity or third-party behavioural telemetry.

23. **Snapshots:** meaningful Run, Step Through, help/code-reveal and completion boundaries; exact source, 50 KiB byte cap, SHA-256 plus attempt ID for deduplication. Before/after Next Step copies become separate snapshots referenced by the help row. Identical source is not uploaded as duplicate logical snapshots. Proposed retentionDays=90 is metadata, not a completed retention job.

24. **Execution:** actual result ID/mode/status, matching separate result findings, measured execution duration where available, stdout/stderr/error excerpts capped at 2,048 characters. No raw trace/traceback/source in execution summaries. Stop/timeout/initialisation failure without an ExecutionResult retains the entry snapshot; no synthetic Python execution result is invented.

25. **IDs/idempotency:** local semantic IDs retained, `(user_id,id)` primary keys, immutable insert-ignore duplicates and mutable upserts. Real SQL duplicate inserts and SDK upsert key contracts pass. Retries do not manufacture evidence IDs. Durable local ownership association is atomic and refuses reassociation to another UID.

26. **Status:** local-only, pending-cloud, synced, failed-retryable; source of truth is the persistence boundary. Synced requires completed writes. A different owner/unsupported association/failure remains failed or local-only and never changes grading or recommendation.

27. **Compatibility:** original IndexedDB database/store/schema remains; new cloud association metadata uses a separate versioned key. No existing records are deleted, replaced or silently reinterpreted. Old sessions/archives and full migration are deferred; current eligible records can associate without restart.

28. **Versions:** cloud schema 1, private-learning-records-v1, existing content/evidence/classification versions preserved. Client validation and database constraints/triggers reject unsupported schema/policies and NULL loopholes. Unsupported ownership/ledger data stays intact; no destructive fallback.

29. **Write failure:** buffer remains retryable for this visit; local action and data are unchanged. No source rollback, undone completion or evidence penalty. Parent-first partial writes can repeat safely. There is no durable offline queue/conflict engine yet.

30. **Auth failure:** clear local/unavailable state and optional retry. Known offline first creation does not mint an uncertain marker; online retry is supported. Lost response after signup is conservatively marked creation-pending to prevent duplicate identity. If no matching session can be recovered, it remains local; a new UID is not falsely presented as the earlier learner.

31. **No server Python:** all learner execution/trace stays in the existing dedicated Pyodide worker. No server endpoint, cloud Python runner, package installation capability or LLM was added.

32. **Secrets:** only validated browser-safe config; no service-role/database password/JWT/private key supplied, committed or sent to a worker. Static source/client/worker audit detects private Supabase credentials, private public-env names and service-role JWT literals. No private source in error logging.

33. **Current association:** session/attempt/evidence semantic IDs do not change when identity becomes ready. Versioned current-session import and visit buffer become eligible for the same verified owner. Wrong-owner records are retained locally instead of migrated.

34. **Upgrade continuity:** pure controller and actual SDK transport fixtures prove same-UID/permanent-status checks and supported request types. Actual database tests prove the same UID sees the same records after the anonymous claim becomes permanent. **Real hosted anonymous signup → email delivery → upgrade → existing record access has not run.**

35. **Auth loss:** persistent project identity metadata survives Auth-only localStorage loss and prevents silent guest replacement. Lost/unlinked recovery limits are explained; linked email recovery is explicit. A different account cannot claim already-associated records through retry or reload.

36. **Next rendering:** client effects only; server/static output has generic copy and no user auth data. No SSR auth cache/cookies package or user-specific statically cached metadata. Existing static learning routes preserved.

37. **Copy:** begin without an account, private identity-owned records, device continuation on cloud failure, guest auth-storage limits and linked email recovery. This is concise product copy, not legal/privacy-release approval. Full cross-device learning restoration remains M3.2 work.

38. **Dedicated units/integration:** **162/162 passed** in four new files: 41 identity/projection/coordinator tests, seven real SDK transport-contract tests, 106 real PostgreSQL tests and eight durable-association policy tests. Fixture transport/claims are explicitly labelled; no hosted test success is inferred.

39. **Database/RLS:** **106/106 passed** using PGlite 0.5.8 and the actual migration. All ten tables/grants/policies/constraints are exercised, with bidirectional owners/public denial/idempotency and NULL validation. Docker daemon unavailable; remote Supabase migration/API tests not run. No remote migration was applied.

40. **Complete units:** **1,243/1,243 passed** across 29 files, final standalone exit code 0. All 1,081 previous tests remain unchanged. Final standalone typecheck, lint (zero warnings) and content validation passed, exit code 0; frozen 17 skills/9 workspaces/20 micros/three transfers remain.

41. **Dedicated browser:** **4/4 passed** in 2.9 seconds against final production next start: guest keyboard entry/real answer, same session/answer after reload, offline loaded interaction/privacy status and deterministic final-Lab review. Hosted guest/upload/upgrade scenarios not run because no configured project exists.

42. **Complete browser:** **288/288 passed** against the final production build in 13.3 minutes, exit code 0: all 284 previous tests unchanged plus four additions. Zero skips and zero retries in the final run. The final test exercised the real 60-second failed worker-initialisation deadline, fresh-worker retry and recovery successfully. An earlier run passed 108, failed the final-Lab rematch assertion and stopped before 178 remaining tests. It is not counted as full verification. The narrow presentation fix and unchanged five-test M2.3 suite passed in a subsequent nine-test focused run, followed by this successful complete suite.

43. **Build:** final production build passed, exit code 0; existing fifteen static route entries/sixteen generated pages retained. Same-origin Monaco/parser/Wasm/worker assets prepared. Development builds first caught typing issues in the new lock/metadata adapter; they were corrected before final gates. No failed build is counted as passed.

44. **Dependency audit:** complete and production-only npm audits passed with zero vulnerabilities. Existing pins/override/engines/package-manager preserved; only the two new exact dependencies added. Initial latest-client install failure and cleanup warnings were followed by a successful preceding-release installation; no destructive cleanup was used.

45. **Secret audit:** automated source/production-client/worker scan passed on final build: 202 files and two allowed public environment names. `.env.example` is names-only. This is a targeted static check, not a claim that arbitrary private strings, deployment secrets or future unsafe code can never leak.

46. **Scope/whitespace:** passed: `git diff --check` and separate whitespace/final-newline checks on all nineteen new files. Canonical specification, AGENTS, approved plan/policy, authored curriculum/learning policy, runtime engine and all prior tests have zero diff. Existing dependency pins match the checkpoint. One narrowly justified final-Lab presentation fix preserves the unchanged regression and all saved policy/event semantics. No legacy assertion was altered.

47. **Limitations:** no hosted Auth/email/API/RLS/deployed-browser proof; no cloud restoration, durable retry queue, full import/reconciliation, unified export/delete, scheduled snapshot retention or abandoned-guest cleanup. These remain M3.2/M4 environment/release gates. Uncertain signup can conservatively remain local-only; unsupported ownership metadata pauses cloud association. Without Web Locks, first concurrent-tab auth needs further browser validation. Session/attempt mutable same-revision conflicts require later reconciliation. Local Chromium is not a full supported-browser/accessibility/privacy-release audit. M3.1 is not V0.1 release readiness.

48. **Git:** main tracks origin/main at approved M2.3 `631aa07100080dbba83b3f91542a3d065eb5a3e8`; local/tracking/GitHub refs match that checkpoint. M3.1 intentionally has twelve modified tracked files and nineteen new files; nothing staged, committed or pushed. The working tree contains the reported M3.1 changes and is not clean.

49. **Stop boundary:** M3.2 and M4 have not begun. No full export/delete/reconciliation, curriculum/learning-policy redesign, Focus Mode, gamification or LLM. Stop for review; do not commit/push M3.1 until Product Owner approval. The next authorised batch would be M3.2 only after separate approval, with the hosted checks above still explicitly outstanding.
