# M2.3 — Evidence, Summary and Rematch review

Review date: 7 October 2026 (Australia/Brisbane). **M2.3 is complete for review:** 93 dedicated and 1,081 complete unit/integration tests passed; five dedicated and all 284 production-browser tests passed. Typecheck, lint, content validation, production build and scope/whitespace checks passed.

The implementation remains unstaged, uncommitted and unpushed. M3 has not begun. Architecture and exact bounded-policy details are recorded in [m2-3-evidence.md](architecture/m2-3-evidence.md). The root [product specification](../Product_Specification_v1.0.md) remains authoritative.

## File inventory

Eight materially changed tracked files:

| File | Change |
|---|---|
| `features/code-editor/code-workspace.tsx` | Read-only current-findings reader with async freshness guards. |
| `features/problem/problem-workspace.tsx` | Findings registration/handoff and always-available structure request. |
| `features/session/continuity.ts` | Start the recommended future seeded plan from verified evidence. |
| `features/session/session-surface.tsx` | Render evidence Summary while retaining factual review controls. |
| `features/session/workspace-handoff.tsx` | Capture current real findings on explicit Return; preserve unavailable-storage return. |
| `lib/contracts/session.ts` | Optional reproducible preferred-task eligibility input. |
| `lib/session/planner.ts` | Enforce preferences through existing constraints; admit frozen boundary Bug Hunt orientation. |
| `scripts/validate-content.ts` | Remove obsolete “evidence deferred” log wording; retain all content validation. |

Fifteen new files:

| File | Purpose |
|---|---|
| `lib/contracts/learning-evidence.ts` | Versioned evidence, dimensions and separate state/scaffold domains. |
| `lib/contracts/workspace-findings.ts` | Authorised read-only bridge contract. |
| `lib/evidence/learning-observations.ts` | Authored response/Lab/current-workspace extraction and reference validation. |
| `lib/evidence/learning-state.ts` | Bounded witnesses, transfer qualification, states, audit and scaffold policy. |
| `lib/evidence/recommend-experience.ts` | Pure eligibility and one feasible next experience. |
| `lib/evidence/session-summary.ts` | Evidence-backed Summary inputs. |
| `lib/evidence/workspace-findings.ts` | Exact-authority bridge and existing boundary validator composition. |
| `lib/persistence/learning-evidence-store.ts` | Versioned bounded IndexedDB ledger. |
| `features/session/pending-evidence.ts` | Bounded visit-only closing findings after unavailable saving. |
| `features/session/session-summary.tsx` | Keyboard-readable capability, assistance and next-action surface. |
| `tests/unit/learning-evidence.test.ts` | Real-grammar bridge, evidence, state, transfer and recommendation tests. |
| `tests/unit/evidence-visit.test.ts` | Bounded copied pending findings and clearing. |
| `tests/e2e/learning-summary.spec.ts` | Five real production journeys. |
| `docs/architecture/m2-3-evidence.md` | Policy/architecture and conservative boundaries. |
| `docs/m2-3-review.md` | This review report. |

## Requested 50-item review

1. **M2.2 checkpoint:** `06954acc510c8aba69734b9de07dddd56891f48b` (`06954ac`), `feat: add deterministic learning sessions`. Already pushed and verified before M2.3. Current HEAD remains that exact commit; `main` tracks `origin/main`.

2. **Files changed:** 23 total: eight tracked modifications and fifteen new files listed above. No application regeneration, dependency installation, curriculum addition, README rewrite or prior-test edit.

3. **Evidence schema:** schema 1 with `bounded-learning-evidence-v1`; evidence/session/task/attempt IDs, content version, canonical skill/dimension, pattern/context, outcome, assistance, first/retry/rematch/transfer role, rematch flag, functional/concept result, authoritative attempt completion, reveal count, run/source revision, time and validated misconception provenance. Missing fields do not manufacture old workspace findings.

4. **Dimensions:** Concept, Execution, Decomposition, Implementation and Debugging/Transfer remain separate canonical domains. There is no overall programming score or percentage.

5. **Micro extraction:** finished authored responses produce only compatible declared skill/dimension rows. Responses are rechecked against the existing answer rule. Meaningful incorrect responses and retries remain observations; a conflicting saved correctness flag receives no credit. Reviewed instruction is orientation, not mastery.

6. **Code Arrange:** separate order/indentation rows, grouped conservatively for state promotion. A has no indentation objective; B/C do. C retains its accumulator observations in activity/session history but does not invent Decomposition credit for the canonical accumulator skill. Supplied syntax never proves syntax recall or unaided Implementation. Actual playback alone is not prediction evidence.

7. **Workspace:** current real Functional, Concept and classification findings are captured on explicit Return, correlated through existing historical-finding validation. Supported canonical construction/objective dimensions only are emitted. Correct output cannot substitute for missing concept evidence. Raw source and traces are not copied into the ledger.

8. **Assistance:** strongest actual existing band among none/reference/reasoning/strong scaffold/code revealing. This consumes existing authoritative classification and non-revealing Hint summaries, rather than reclassifying source or imposing a duration penalty.

9. **Historical exposure:** Undo, canceled revealed repair and rollback still count; redo of the same request remains deduplicated by the existing classifier. Same-source/same-Run captures with newer assistance get distinct IDs. First/latest disclosure snapshots remain bounded within one observation group; older no-reveal snapshots cannot ignore later exposure in that attempt.

10. **Misconceptions:** only `diagnoseBoundary` can produce the bridge's boundary finding, using actual matching runtime and supported parse/range evidence. Stored rows retain the existing predicate version and evidence references. NameError or IndexError by itself never becomes a misconception.

11. **Window:** twelve recent meaningful observation groups per skill/dimension plus at most three successful witness groups, including a qualifying transfer's source. Maximum fifteen groups per pair, at most two facets/disclosure snapshots per group and a conservative 2,550-row cap. Same-task repetitions never count as distinct tasks.

12. **State engine:** pure deterministic derivation over retained observations; states and audit can be reproduced without an unexplained cached final label. The highest justified earned capability remains backed by retained witnesses; recent difficulty changes review/support guidance.

13. **No Evidence:** no valid observations. The next plan is the unchanged safe `first-session-v1` path; Summary does not invent a capability.

14. **Exploring:** meaningful partial, unsuccessful or uncertain attempts. One Independent attempt alone does not establish Independent skill evidence.

15. **Developing:** meaningful wrong/partial-to-success progress, or an appropriate successful Supported construction completion. The completion label itself remains the existing attempt policy's output.

16. **Reliable:** at least two successful distinct authored tasks, required workspace Concept success and no repeated unresolved misconception in the promotion window. Re-running one task with different numbers does not satisfy this.

17. **Independent:** Reliable plus real no-code-reveal workspace success and an authored same-pattern/different-context transfer with required Functional and Concept PASS. A revealed transfer, uncertainty, stale result or missing source witness cannot qualify.

18. **Distinct tasks:** authored content IDs define distinct tasks; repeated Runs, source edits, different numbers and two Lab facets do not.

19. **Transfer:** only frozen registry relationships qualify: shopping → travel, student marks accumulation → café sales, marks builtin average → temperature builtin average. Same context and numeric-only variation cannot qualify.

20. **One failure:** a single later contrary observation preserves previously justified Reliable/Independent capability and marks review. It does not erase history or permanently remove support.

21. **Repeated contrary evidence:** two contrary groups among the latest three, or repeated unresolved recent validated misconception, flags temporary additional structure. A successful subsequent attempt at the affected task resolves its misconception for promotion. Promotion is blocked while the relevant repeated misconception remains unresolved.

22. **Scaffold policy:** `evidence-scaffold-v1` uses a separate `ScaffoldLevel` domain. Guided is conservative; Supported checks two attempts, the independently answered IPO witness and the latest success without reveal; Independent checks distinct successful problems/contexts; an Independent source attempt can offer an available authored Transfer. It is not an assessment classifier. The existing workspace's learning layers stay available rather than introducing Focus Mode or hiding help.

23. **More structure:** every workspace retains “I need more structure”, visible logic/pseudocode and Hint. Requesting help preserves earlier observations and produces no failure or code reveal merely from opening reasoning structure.

24. **Rematch:** successful assisted work can recommend the frozen new-context counterpart in a future 13-task session. The earlier session retains exactly one substantial workspace; no second workspace is inserted.

25. **Rematch/transfer recording:** linked source evidence, different pattern/context checks, explicit role and rematch flag. A successful no-reveal rematch can also be transfer evidence. Earlier Supported rows are retained unchanged within the bounded witness policy.

26. **Recommendation:** pure `authored-next-experience-v1`; returns one feasible authored experience with its seeded plan, reason and any internal closest-path limitation. No fabricated content, LLM, cloud dependency or timer score.

27. **Priority:** focus current workspace's declared primary skill/construction dimension, otherwise current micro dimension; weakness → unresolved validated misconception → assisted-success relationship → new context → less recently used form → stable authored tie break. The existing planner proves prerequisites, orientation, uniqueness, length, form cap and workspace constraint before a candidate is available.

28. **Summary:** actual skill/dimension capability statements with textual states, neutral help disclosure and preserved factual review controls. Empty/missing observations say another example is needed. No sample flattering result, overall score or percentages.

29. **Assistance transparency:** real code reveal produces “You used step-by-step code support here. Try the same idea in a new context.” Step Through alone does not count as reveal. Functional and Concept findings remain independent of support usage.

30. **Next action:** one primary keyboard-accessible next-session control links to a real verified recommendation. The saved future session receives explicit eligibility/preferences and an immutable seeded plan. Incompatible evidence does not create a fake recommendation.

31. **Practice Timer:** zero effect on outcomes, assistance, states or priority. Dedicated unit comparison and browser metadata/reload comparison preserve identical evidence/Summary with changed elapsed duration. No per-second evidence events.

32. **Persistence:** local IndexedDB ledger in the existing database/store, bounded transactions/deadlines and atomic read/modify/write. Deleted/unrelated sessions cannot be recreated by evidence appends. Failed saving retains bounded visit-only closing findings and preserves session return; Summary reports that limitation honestly.

33. **Reproducibility:** load validates schema/policy/reference identity, then recalculates states, Summary and recommendation from retained rows. Refresh tests compare actual evidence-backed Summary and independent rematch findings.

34. **Auditability:** contributing observation IDs, distinct tasks, assistance bands, differing contexts, transfer source/target, validated misconceptions, exact rule and recent-window IDs. Internal IDs and rules are not shown as a learner dashboard.

35. **Planner integration:** additive optional `preferredTaskKeys`, existing seeded constrained search retained. Boundary Bug Hunt now supplies its frozen same-pattern orientation; the old restriction made that workspace unavailable despite eligible prerequisites. No prior test or curriculum was rewritten to fit this fix.

36. **First-session stability:** no evidence yields the exact existing safe first path. Existing M2.2 plans without preference fields retain their IDs, seed, task list, answers, scoped Lab state and workspace handoff.

37. **Versions:** evidence schema/policy, recommendation and scaffold versions are explicit; existing content and attempt-assistance policy versions remain unchanged. Unsupported persisted ledger shapes are kept and rejected, not silently reinterpreted.

38. **Privacy:** no cloud/auth/Supabase, remote telemetry, keystroke/movement/timer histories or raw full trace in this ledger. No extra private source copies. The guest/local boundary remains unchanged.

39. **Accessibility:** actual Enter-key session, Summary-next-action and rematch journeys pass; states/disclosure are readable text and not colour-only. Existing keyboard mapping, Hint, editor and replay regressions remain in the full required suite. This does not claim a complete cross-browser/deployed accessibility audit.

40. **Dedicated units/integration:** 93/93 passed across the two new files, including the read-only bridge with real Tree-sitter grammar, exact-authority preservation, split results, exposure/Undo, no fabricated historical data, uncertainty, bounded states, transfer, timer exclusion and visit-only copying.

41. **Complete units/integration:** 1,081/1,081 passed across 25 files; all 988 previous tests retained unchanged. Typecheck, lint (zero warnings) and content validation passed on the final source.

42. **Dedicated production browser:** 5/5 passed on final source in 55.9 seconds, against actual production `next start`, exit code 0. Real Supported → Summary → independent distinct-context rematch; split Lab findings and timer exclusion; validated boundary diagnosis → targeted authored practice; safe first learner and incompatible-ledger preservation; unavailable-saving same-session return and honest visit-only Summary.

43. **Complete production browser:** 284/284 passed in 16.4 minutes, exit code 0, on final source against production `next start`. One development run was deliberately stopped for the same-Run/newer-assistance fix. Another stopped after discovering that an extra More Structure row pushed Next Step out of the initial viewport. The control was moved into the existing Hint row; the unchanged focused viewport test and final full suite passed. Neither earlier run counts as completed final verification.

44. **Prior regressions:** all 279 previous browser tests remained unchanged and passed, including all thirteen Phase 1 tests, all eleven M2.2 tests, seventeen M2.1 tests and all earlier unit/milestone regressions. No assertion was weakened, deleted, skipped or disabled.

45. **Build:** production build passed on final application source; all existing fifteen static route entries retained (Next reports sixteen generated pages including framework output). Monaco/Tree-sitter/Pyodide assets remain same-origin, pinned and worker-based. No dependency pins changed.

46. **Whitespace/scope:** tracked diff whitespace check and all fifteen new-file whitespace/newline checks passed. Canonical specification, AGENTS, implementation plan/policy, dependency pins, frozen authored content and all prior tests have zero diff. The eight tracked modifications are exactly those listed above. Generated build and Playwright artifacts remain ignored; none require destructive cleanup.

47. **Limitations:** legacy Workspace export is not a unified session/Lab/evidence export; M3 must address that. Older M2.2 workspace findings cannot be manufactured. With unavailable local storage, closing findings can remain only in the current visit and adaptive next-session navigation is withheld because a full reload cannot recover them. Bounded observations are pruned with witnesses retained; this is not an unlimited activity archive. Local Chromium tests do not prove deployment, other browsers, encrypted browser storage, cloud ownership/RLS or full V0.1 release acceptance. Frozen workspace learning layers remain available; the scaffold policy does not add Focus Mode or remove cues.

48. **Git:** HEAD `06954acc510c8aba69734b9de07dddd56891f48b`, branch `main`, upstream `origin/main`, local tracking ref at the same approved M2.2 checkpoint. Final inventory: eight modified tracked files and fifteen untracked files; nothing staged, no M2.3 commit or push. The working tree intentionally contains the complete reviewable M2.3 changes.

49. **M2 recommendation:** **M2 COMPLETE — ready for M3 Account & Cloud**, subject to Product Owner review/approval. Completed session works; actual learner interactions produce evidence; skill/dimension states are deterministic; support is distinguished from independence; Independent skill evidence requires transfer; Supported completion can recommend a new-context rematch; Summary is evidence-backed; one feasible deterministic next action is available with verified local storage; refresh preserves saved evidence; no LLM or cloud dependency is required. All required completed verification passed. This is the M2 milestone recommendation, not complete V0.1 release or cloud readiness approval; the local-unavailable and export limitations above remain explicit.

50. **Stop boundary:** M3 did not begin. No M2.4, Supabase, accounts, cloud persistence, new curriculum or Focus Mode. Stop for Product Owner review after final verification; do not commit or push M2.3 without approval.

## Newly authorised bridge confirmation

Both `lib/contracts/workspace-findings.ts` and `lib/evidence/workspace-findings.ts` were created. The contract exposes existing Functional/Concept findings, existing attempt classification and only an existing validated boundary diagnosis. The production reader consumes the existing runtime/parser boundaries with freshness checks. Unit tests compare assessment and classification exactly, verify non-mutation, functional/concept splits, immutable assistance, missing history and technical-error separation. No existing assessment, recogniser, runtime, classifier, curriculum or prior test module changed.

Final skips/retries/flakes: zero skipped, zero retries and no observed flakes in the completed final run. The corrected development failures/interruption are disclosed above and not counted as final gate evidence.
