# Phase 2 Unit 3 review: Deterministic Read-Only Next-Action Selection

Review date: 5 October 2026 (Australia/Brisbane).

**Unit 3 is complete for review:** 116 unit tests and all 26 production-browser tests passed. No edits were applied to learner source. Unit 3 remains uncommitted and unpushed.

Scope: read-only selection for the approved two-number problem. No source edit, repair implementation, safe-edit range, preview/acceptance UI, undo, learner-facing “Why this step?” UI, Reflection Gate, assessment engine or Unit 4 work was added. Zero LLM calls/dependencies remain. Relevant specification: Sections 10.2–10.4, 13, 21 and 22.2; foundations for AC-12–14, not full implementation of those acceptance criteria.

## Checkpoint

Approved Unit 2 was committed and pushed as **`28e13b29965f5171e323cfd7822bfeb873f27c4f`**, `feat: add deterministic semantic recognition`. Local `main` tracked `origin/main`; both refs matched and the working tree was clean before Unit 3 began. The root specification, AGENTS, implementation plan and approved V0.1 policy record were verified unchanged.

## Files created or materially changed

Created:

- `lib/contracts/next-action.ts`: discriminated proposal union and latest-runtime envelope.
- `lib/step-engine/select-next-action.ts`: pure selection and freshness predicate.
- `lib/step-engine/next-action-browser.ts`: real-parser browser composition, with no UI/editor imports.
- `tests/unit/next-action.test.ts`: deterministic selector tests using real Tree-sitter evidence.
- `tests/e2e/next-action.spec.ts`: production-browser proposal and real NameError evidence tests.
- `docs/phase-2-unit-3-review.md`: review and architectural decisions.

Modified:

- `scripts/prepare-assets.mjs`: same-origin browser bundle for the read-only adapter.
- `README.md`: current authorisation/scope and adapter documentation.

No existing recogniser, runtime, authored content, UI, dependency/lockfile or prior test file changed.

## Proposal contract

Every result includes exact source, problem ID, content version, schema version 1, recognition policy `addition-structural-v1`, selector policy `read-only-next-action-v1`, latest matching run ID (or null), one explanation, prerequisite IDs and evidence IDs.

The result is exactly one union variant:

| Kind | Discriminator payload | Status/confidence | Descriptive future change |
|---|---|---|---|
| `semantic` | One `stepId` | proposed / high | insertion or completion |
| `syntax-recovery` | `incomplete-syntax` recovery reason | proposed / high | completion |
| `runtime-recovery` | `matching-name-error` recovery reason | proposed / high | repair |
| `hint` | Authored Hint ID and category, or null if missing | fallback or unavailable / low | none |
| `none` | No step ID | structurally-complete / high | none |

These change labels describe the kind of work remaining. They do not locate an edit or authorise later mutation. No generated source, edit coordinates, editor command, insertion plan or multi-step action list is returned. Exact source in the correlation fields is the original learner snapshot, not generated answer text.

## Architecture and priority

`selectNextAction(source, problem, recognition, latestRuntime?)` is synchronous, deterministic and independent of React, Monaco and execution. It consumes Unit 2 evidence without changing its rules. The browser composition obtains real current recognition before calling it. Runtime execution remains in the existing worker; the selector neither runs code nor retrieves run history.

Implemented decision order:

1. Require exact source/problem/content correlation and supported recognition/schema policy versions.
2. Check recognition step IDs/recogniser IDs/prerequisite references against the authored graph.
3. If current recognition reports a syntax blocker, return one syntax recovery reason before any runtime or graph action.
4. Inspect only the caller's latest matching runtime result. A supported NameError returns one recovery reason. Other matching failures use authored tools help. Stale/different-problem runtime evidence is ignored.
5. Guard against uncertain/unsupported/ambiguous recognition. Unverified source-order dependencies use authored variables help. These guards prevent a guessed action or false structural-completion claim.
6. Derive completed steps from high-confidence per-step evidence and check completed prerequisites. Do not trust a cached completion list or prerequisite boolean alone.
7. If all authored steps are complete, return `none` with an explicitly structural explanation.
8. Otherwise choose the first unmet step in authored graph order whose prerequisites are verified complete. If no reliable eligible action exists, return authored Hint metadata.

This preserves syntax-before-runtime-before-semantic priority. Uncertainty is a safety guard wherever it prevents a reliable graph decision, not an excuse to force unfamiliar valid source into a canonical answer.

## Prerequisites and atomicity

Completed-step membership comes from current recognition. A candidate is eligible only if every authored prerequisite is complete. The selector copies the candidate's prerequisite IDs and references their evidence IDs. Author order breaks ties only among eligible unmet steps; it does not dictate learner variable names or require canonical Python statement text.

There is one scalar semantic `stepId` in a semantic proposal, and no semantic step ID in recovery/fallback/completion variants. The stored-sum node is one atomic assignment action even though its meaning includes calculating and keeping a value. No proposal combines input, calculation and output steps. Tests check the required progression, graph eligibility, changed authored tie order and inconsistent completion evidence.

## Syntax and runtime blockers

Malformed assignment, expression and print-call examples all return `syntax-recovery`, referencing a current recognition issue or the syntax-blocked flag. The selector asks to finish the current malformed action; it does not guess missing Python tokens or jump to a later step.

The runtime envelope adds problem ID/content version to an existing `ExecutionResult`. It must be the latest result supplied by the caller, not an older failure selected from a history. Recovery currently supports only a failed result containing a standard NameError message and a valid source line. It references the run/error and asks to inspect the reported undefined name, without diagnosing an exact typo or producing repair code.

Run source, problem and content version must match exactly, and run ID must be present. Stale runs are ignored. Unsupported matching errors or malformed error details return authored Python tools help. A real browser-worker NameError test verifies this path, then edits the source and confirms that the stale runtime no longer governs selection.

## Hint fallback

Fallback returns existing authored Hint ID/category. Programming-logic help covers uncertain structure, invalid/stale recognition and inconsistent graph evidence; variables help covers unverified name/value dependencies; tools help covers unsupported matching runtime blockers. The resolver prefers the requested category among relevant authored hints and never fabricates Hint text. If authored help is absent, it returns explicit unavailable status with null Hint fields.

Selection alone does not reveal a Hint or log assistance. A later UI must record actual reveals through the existing evidence boundary. No learner-facing proposal/Hint integration or new assistance classification was introduced here.

## Stale protection and source preservation

`isProposalCurrent` checks exact source, problem ID, content version, selector/schema/recognition policy versions, and the latest matching run ID. Editing source, changing content version or receiving a new matching Run invalidates an older proposal. Callers must provide their current latest-runtime envelope to this guard when using runtime-aware proposals.

Unit tests verify deterministic repeated results and non-mutation of source/content/recognition/runtime inputs. Browser tests read Monaco back after selection and verify exact equality for the required examples, including incomplete source. Another browser test edits the model during asynchronous proposal generation and rejects the stale result. No production selector/adapter imports React or Monaco; Monaco access exists only in browser tests to establish and verify fixtures.

## Required example decisions

| Current source state | Selected result |
|---|---|
| Empty/comment-only | `add_step_first` only; insertion |
| `first_number = 5` | `add_step_second` only; insertion |
| Two numeric inputs, including reversed definition order | `add_step_sum` only; insertion |
| Two inputs then `print(a + b)` | `add_step_sum` only; completion |
| `x`, `y`, stored `answer` | `add_step_output` only; insertion |
| Both inputs, stored sum and output | `none`; structurally complete only |
| `a = 5` then `b =` | syntax recovery |
| `result = a +` | syntax recovery |
| `print(` | syntax recovery |
| Matching supported NameError | runtime recovery before graph continuation |
| Same failure from pre-edit source | ignore failure; select from current evidence |
| Unsupported tuple/sum form or ambiguous inputs | authored logic Hint fallback |
| Use-before-definition without matching runtime evidence | authored variables Hint fallback |

Direct print does not establish the required storage action. Correct stdout therefore cannot cause structural completion; the stored-result proposal depends on the two verified inputs. No functional or attempt-completion label is calculated.

## Verification

| Check | Completed result |
|---|---|
| Type checking | Passed |
| Lint | Passed, zero warnings |
| Content validation | Passed: one authored problem, two assessment fixtures, one synthetic fixture |
| Unit 3 tests | 31 passed |
| Existing unit tests | 85 passed unchanged |
| Full unit suite | 116 passed across five files |
| Production build | Passed; existing three static routes retained |
| Unit 3 browser tests | 3 passed |
| Unit 2 browser regressions | 5 passed unchanged |
| Unit 1 browser regressions | 5 passed unchanged |
| Phase 1 browser regressions | 13 passed unchanged |
| Full production-browser suite | 26 passed in 2.9 minutes; exit code 0 |
| Whitespace check | Passed |

The new browser tests use the production browser bundle, real Tree-sitter Python, real editable Monaco fixtures and an actual dedicated-worker NameError. They do not simulate successful parsing or Python execution. Prior test suites remain unchanged, including the 60-second initialization timeout/retry test.

## Risks and ambiguous cases

- This is read-only intent selection, not a proof that a particular source edit is safe. Insertion/completion/repair labels must be reconsidered by a future planner using a fresh snapshot and any relevant selection; no ranges or code have been planned.
- Unit 2's conservative supported subset and provisional input-role bindings remain. Aliases, functions, loops, larger expressions and ambiguous programs can produce Hint fallback even when Python is valid.
- Structural completion does not prove fixed-input output correctness, required runtime success, independent performance or attempt completion.
- Runtime recovery is narrow: standard matching NameError only. Other errors use authored help. Caller correctness is required for latest-run selection and immutable run IDs/content versions; the selector does not sort histories or persist evidence.
- Worker initialization failures/timeouts without an `ExecutionResult` are still handled by the runtime UI. They are not fabricated into NameError recovery evidence.
- No UI consumes proposals yet. Consumer freshness checks, assistance-reveal recording and safe editor integration must be tested in their later authorised units.
- Tests cover local production Chromium. Deployment, additional browsers, accessibility of a future proposal UI and novice usability remain unverified. No new privacy/server/LLM boundary was introduced.

## Git state and proposed Unit 4

`main` tracks `origin/main`, both at approved Unit 2 checkpoint `28e13b2`. Unit 3 has two modified tracked files and six new files listed above. Nothing is staged, committed or pushed for Unit 3. Authoritative specification/planning/policy files, authored content, Unit 2 recognition and all prior tests remain unchanged.

Proposed **Unit 4, requiring approval:** pure safe-edit planning for this one problem, still without applying changes to Monaco. Consume a current read-only proposal plus exact source/selection; produce at most one scoped candidate edit with preservation checks, a reason, explicit targeted-repair acceptance requirement and post-edit reparse validation. Unsupported or ambiguous placement must return authored help. Test one-action atomicity, variable alternatives, unrelated-source preservation and stale-plan rejection. Editor application, acceptance UI and exact undo would remain separately gated unless explicitly included in the next approval. Unit 4 has not begun.
