# Phase 2 Unit 5 review: Guarded Monaco Edit Application and Exact Undo

Review date: 5 October 2026 (Australia/Brisbane).

**Unit 5 is complete for review:** 26 dedicated application tests, all 186 unit tests and all 37 production-browser tests passed. The guarded boundary applies only one validated operation and supports exact undo. Unit 5 remains unstaged, uncommitted and unpushed; no final learner-facing Next Step experience was built.

Scope: apply exactly one fresh Unit 4 operation through a narrow Monaco boundary, obtain fresh semantic evidence, roll back failed verification and support one exact undo. Specification: [canonical root specification](../Product_Specification_v1.0.md), Sections 10.1–10.4, 12.1, 14.4–14.5, 15.4, 19.5, 21, 22.2/22.6; foundations for AC-12–14, not the final learner-facing experience. No final Next Step control, polished reason panel, assessment/completion UI, Reflection Gate, session/adaptation/persistence/authentication, loop content or LLM dependency was added.

## Approved checkpoint

Approved Unit 4 was staged, committed and pushed as **`11d423631448cf45ea63ad919e06900a6525d1f2`**, `feat: add deterministic safe edit planning`. After the push, `main` tracked `origin/main`; local HEAD, tracking ref and GitHub `refs/heads/main` all matched that commit, and the working tree was clean.

The specification, AGENTS, approved implementation plan and approved V0.1 policy were verified unchanged before that commit and remain unchanged. All authored content, Unit 2 recogniser, Unit 3 selector, Unit 4 planner, prior test files, runtime, existing workspace UI and dependency/lockfile remain unchanged in Unit 5.

## Files created or materially changed

Created:

- `lib/contracts/edit-application.ts`: editor port/snapshot/transaction, analysis dependency, application result/failure and assistance event contracts.
- `features/code-editor/monaco-edit-adapter.ts`: scoped Monaco transaction, rollback and native undo adapter.
- `features/next-step/edit-application.ts`: editor-independent freshness/consent/application/evidence controller.
- `features/next-step/application-browser.ts`: real parser/recogniser/planner/Monaco composition.
- `tests/unit/edit-application.test.ts`: 26 application policy tests using real Tree-sitter evidence and an editor-port fixture.
- `tests/e2e/edit-application.spec.ts`: seven production-browser tests with actual Monaco and actual worker execution.
- `docs/phase-2-unit-5-review.md`: this report and engineering decisions.

Modified:

- `scripts/prepare-assets.mjs`: same-origin `/vendor/analysis/application.js` composition bundle.
- `README.md`: current authorisation, boundary usage and limitations.

Generated assets, build outputs and browser traces remain ignored. No installed or pinned dependency changed.

## Adapter and application architecture

The Monaco adapter knows only source/model identity/version, selection offsets, edit coordinates, editor options and undo/redo operations. It does not select semantic steps, contain curriculum or alter naming/placement. It receives the already planned operation and uses `executeEdits`, bracketed by undo stops. It never uses `setValue` or replaces the whole file to apply/restore a plan.

The application controller depends on typed editor and analysis ports, not React or Monaco. It wraps the unchanged Step Engine/planner rather than moving them into the editor. Production composition injects existing real bounded Tree-sitter parsing, `recogniseProblem`, `selectNextAction` and `planSafeEdit`. There is no server runner, new network service or LLM.

No production component calls this boundary yet. The new browser test harness installs only test-local objects and a labelled test-only repair reveal. It is not a learner-facing Next Step implementation or a new product route.

## Freshness, races and double application

Before source mutation, the controller:

1. Copies the submitted plan so pending callers cannot mutate its operation.
2. Rejects non-edit results, already-applied plan objects and concurrent application.
3. Requires exact model source and supported source/problem/content/recognition/selector/planner/authoring policy correlation through `isPlanCurrent` and the embedded current proposal.
4. Checks integer, bounded offsets and non-empty text; material plan selection must match live selection.
5. Requires valid explicit repair consent where applicable.
6. Recomputes real recognition/selection/planning and requires the complete Unit 4 result to equal the submitted plan. Forged operations or altered validation metadata do not authorise edits.
7. After asynchronous validation, rechecks model identity/version/source and live context. No stale edit is rebased.
8. Captures the actual cursor/selection at mutation, then synchronously invokes the adapter, which checks model identity/version/source again and rejects read-only/unavailable models or clamped positions.

The context provider supplies the latest runtime evidence, not a searched history. A newer matching Run invalidates the prior proposal/plan, including a plan that previously had no matching run. Tests cover source changes while validation is pending, stale source before Apply, material selection, content/policy changes, newer runtime evidence and rapid double Apply.

Concurrent Apply is rejected immediately. Once applied, that submitted plan object cannot apply again, even after undo. A genuinely fresh reanalysis/plan may apply after undo. A copied old plan cannot duplicate an action into changed source; source correlation and fresh Unit 4 validation still apply.

## Transaction, exact source and rollback

The transaction captures exact pre-edit source, model identity/version and editor selections. It executes only the sole planned source operation and immediately reads actual source. Actual source must equal the candidate string exactly. While asynchronous post-edit verification is pending, the editor is temporarily read-only; the controller also blocks competing application/undo calls.

Both prevalidation and postvalidation have a configurable 10-second engineering deadline. This bounds parser failure, not learner working time. Timeout/exception/failed verification invokes rollback and restores editor availability.

Rollback captures Monaco's actual inverse operation from its edit callback and merges that inverse with the action's undo group through public model edit APIs. It restores exact source and selection and verifies the restored source. This also handles a fault-injected mismatch between requested and actual editor output. The failed operation and inverse form a net-zero undo/redo group: browser tests confirm redo cannot resurrect failed generated code. A net-zero history entry can remain; this does not erase earlier manual history, but may consume an otherwise empty undo action.

Rollback refuses to overwrite a model changed by a foreign programmatic writer. This returns explicit `rollback-failed`, with an inspection instruction, rather than silently replacing newer source. Exact rollback therefore assumes the application boundary is the exclusive programmatic writer during its transaction; manual writes are blocked. Model disposal/replacement or integrations bypassing that lock require coordination before release.

## Line-ending decision discovered in browser verification

On Windows, an empty or single-line Monaco model can have hidden CRLF metadata even when its source contains no line breaks. Unit 4 correctly plans LF for such source; unhandled Monaco insertion normalised the new text to CRLF. The first real browser test exposed this mismatch.

The adapter now handles this before insertion. If existing source has line breaks, their EOL is preserved and an incompatible operation is rejected. If no learner line endings exist, the model's hidden EOL metadata is aligned to the planned insertion using `pushEOL` in the same undo group, with cursor state captured first. No existing source bytes are changed by that metadata step. Undo restores both original source and original EOL metadata. All required examples, consistent LF/CRLF source and the empty/single-line Windows cases are verified. The planner/content contract was not changed.

## Exact undo and cursor limits

The sole successful operation has undo stops before and after it. One real keyboard Undo restores the exact pre-edit source, including comments, blank lines, trailing spaces, Unicode identifiers and unaffected formatting. Browser tests also cover controller-invoked native model undo for every required example and compare original/restored EOL metadata.

The adapter captures actual Monaco selections, and tested cursor/range direction restoration works with the pinned version. No arbitrary cursor-history guarantee is claimed across subsequent manual edits or other editors. The explicit undo method rejects a changed model rather than undoing unrelated work. It operates on the latest successful application receipt; multi-action undo/redo assistance policy is not implemented in this unit.

Native keyboard undo is observed through Monaco's undoing change event. Both keyboard and explicit undo record `edit-undone` without erasing help evidence. After explicit undo, fresh reanalysis confirms restored source and the now-absent step. After keyboard undo, the browser test separately performs fresh recognition.

## Repair acceptance and assistance boundary

The minimal acceptance API distinguishes actual code display, explicit learner acceptance and application. `reveal(plan, display)` requires a current edit-capable plan and a successful display callback; it copies the plan and captures the editor snapshot. `acceptRepair(revealId)` checks a repair plan against live state and its original model version. Acceptance is idempotent and tied to that reveal/plan. Application requires the matching accepted reveal; passing an ID alone is insufficient.

Source edits after reveal, including edit-and-revert, invalidate that consent. Material selection changes invalidate selection-correlated plans. Ambiguous repair remains unchanged Unit 4 Hint fallback and cannot reach source mutation. The API is a testing boundary; final visible consent/cancellation/accessibility UI remains deferred. Its display callback must truthfully report actual presentation and be integrated only at a real reveal.

Typed in-memory events distinguish:

- `next-step-requested`: actual request boundary; no code-revealing exposure by itself.
- `code-revealed`: actual display or source mutation exposes generated code.
- `repair-accepted`: explicit consent, separate from display/application.
- `edit-applied`: successful post-verified application.
- `edit-undone`: undo of the latest successful application.

Events contain schema/sequence, problem/content, step/reference ID and code-revealing status. Event reads return copies. Internal analysis/planning produces no event; an unsuccessful display callback records no exposure. Application without preview still records code reveal and application. A later failed verification/rollback retains the earlier code-exposure event, since code was visible in the editor. Undo does not remove exposure or applied history. Repeated exposure and successful application counts are distinct. No attempt classification, per-keystroke event history, persistence or Supabase was introduced.

## Fresh post-application evidence and preservation

The exact resulting Monaco source is reparsed and recognised afresh. The controller requires matching new source/problem/content/schema/policy, no syntax blocker/uncertainty, all previously completed supported steps, and exactly one newly completed intended step. It also verifies the old proposal/plan are stale against the new source. The pre-edit recognition result is never reused as post-edit proof.

Existing variable names, comments, spaces, blank lines and source order are preserved. Tests compare unaffected prefix/suffix regions byte-for-byte and compare actual result with the candidate string. There is no formatting, trimming, renaming, comment removal, unrelated reordering or automatic application of another step.

For `a = 5`, `b = 10`, `print(a + b)`, actual Monaco source becomes exactly:

```python
a = 5
b = 10
result = a + b
print(a + b)
```

The print remains unchanged. Storage advances alone; output of the stored variable remains a later semantic action. This is not a functional/concept completion claim.

## Failure contracts

Application returns either typed `applied` evidence (application ID, before/after source, fresh recognition) or a typed rejection. Reasons are `stale-plan`, `source-mismatch`, `invalid-range`, `acceptance-required`, `post-edit-validation-failed`, `editor-application-failed`, `already-applied`, `not-applicable` and `rollback-failed`. Failures provide a next-action message rather than raw private implementation exceptions. There is no full-file replacement fallback.

## Verification

| Check | Completed result |
|---|---|
| Type checking | Passed |
| Lint | Passed, zero warnings |
| Content validation | Passed; authored content/profile unchanged |
| Unit 5 tests | 26 passed: real grammar plus transaction-policy editor fixture |
| All prior unit tests | 160 passed unchanged |
| Complete unit suite | 186 passed across seven files; exit code 0 |
| Unit 5 production-browser tests | 7 passed in the final suite |
| Unit 4 browser regressions | 4 passed unchanged |
| Unit 3 browser regressions | 3 passed unchanged |
| Unit 2 browser regressions | 5 passed unchanged |
| Unit 1 browser regressions | 5 passed unchanged |
| Phase 1 browser regressions | 13 passed unchanged |
| Complete production-browser suite | 37 passed in 5.3 minutes; exit code 0 |
| Production build | Passed; existing three static routes retained |
| Whitespace check | Passed |

Unit 5 unit fixtures cover fresh/atomic application, variable/collision/Unicode preservation, exact undo, hidden internal planning, consent, consent staleness, pending source/runtime races, content/selection/policy/range guards, double application, fresh replanning after undo, unsupported/no-edit rejection, post-edit lost prerequisite/extra action/no advancement/uncertainty, exceptions, timeout, editor rejection and guarded undo after manual editing. The editor-port fixture does not stand in for Monaco proof.

The seven new browser tests verify actual Monaco source application and native undo across all required examples; reversed selection restoration through keyboard undo; actual test-only repair reveal/consent and stale repair rejection; pending edits/content/selection/policy/double Apply; exact rollback/cursor, failed-edit redo safety and fault-injected actual-source mismatch; timeout/read-only recovery; and newer actual Pyodide worker Run invalidation. Existing browser test files are untouched.

All Phase 1 runtime/Monaco/parser checks passed on the final build, including stdout/stderr, Python exceptions, responsive infinite-loop Stop and clean worker recreation, stale callback rejection, execution/output/trace limits, real initialization deadline and clean retry. Unit 1 mappings/Hint immutability, Unit 2 recognition/uncertainty and Unit 3 priority/freshness regressions passed unchanged. Final inverse-operation hardening was followed by fresh type/lint/content/unit/build checks and another complete production-browser suite.

Initial type/build checking exposed a broad editor type, corrected to the narrow `ICodeEditor` interface; lint found an unused initializer. Browser checking exposed the Windows hidden-EOL issue described above and manual-fixture expectations that assumed LF despite Monaco's actual CRLF insertion. Stale tests now compare the exact actual manual source snapshot before and after rejection, preserving the zero-mutation assertion. No prior tests or product guarantees were weakened.

## Remaining risks and limitations

- This boundary is exercised by tests, not integrated into final Next Step UX. UI focus/announcements, preview/consent presentation, cancellation and complete assistance-policy integration remain future approval work.
- The unchanged Unit 4 conservative subset/fallbacks still apply. Runtime typo repair, unfamiliar valid forms and ambiguous placement are not broadened.
- Structural success is not functional assessment, concept UI completion, learner explanation or attempt independence.
- Exact rollback assumes exclusive programmatic model ownership during verification. Read-only blocks manual editing, not arbitrary external Monaco API callers. Foreign writes/disposal return failure rather than authorising destructive restoration.
- Undo/cursor guarantees cover the pinned Monaco and tested source layouts in local production Chromium. Deployment, other desktop browsers and novice usability remain unverified.
- Only the latest application receipt has explicit undo/evidence observation. A full multi-action redo/history policy is deferred; successful undo keeps all existing assistance history.
- EOL metadata handling and failed-edit net-zero undo groups are verified against this pinned Monaco version and need regression coverage on upgrades.
- Events/snapshots are local in-memory boundaries without attempt/session identity, timestamps, storage or an independence policy yet; they are not production persistence/analytics contracts. No source is sent to an LLM or new remote service.

## Git state and proposed Unit 6

`main` tracks `origin/main`, both at approved Unit 4 checkpoint `11d4236`. Unit 5 has two modified tracked files and seven new files listed above. Nothing is staged, committed or pushed for Unit 5. All authoritative documents, content/planner and earlier tests remain unchanged.

**Exact proposed Unit 6, requiring approval:** connect the approved proposal/planning/application boundary to a minimal learner-facing Next Step interaction for this one problem. Capture current model/selection/runtime evidence; obtain fresh analysis; show one atomic action/reason and relevant mapping; provide explicit targeted-repair accept/cancel; apply through this guarded adapter; expose exact undo and accessible statuses; integrate actual request/reveal/accept/apply/undo evidence with the workspace. Test keyboard use, screen-reader status, stale/cancel behavior, repeated one-step requests and preserved Hint/Run/Stop behavior. Resolve multi-action undo/redo evidence before claiming that broader flow complete. No Reflection Gate, full assessment/completion policy, adaptive sessions, persistence/authentication, loops or LLM work would be included. Unit 6 has not begun.
