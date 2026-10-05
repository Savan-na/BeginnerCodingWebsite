# Phase 2 Unit 4 review: Pure Safe-Edit Planning

Review date: 5 October 2026 (Australia/Brisbane).

**Unit 4 is complete for review:** 44 dedicated planner/content tests, all 160 unit tests and all 30 production-browser tests passed. Planning has no editor application capability. Unit 4 is uncommitted and unpushed.

Scope: convert one current proposal for the approved two-number problem into at most one atomic candidate operation, validate a string copy, or return authored help/no edit. Specification: [canonical root specification](../Product_Specification_v1.0.md), Sections 10.1–10.4, 13, 21, 22.2 and 22.6; preparation for AC-12–14, not their complete learner-facing implementation. No application, preview/acceptance UI, undo, Next Step control, Reflection Gate, assessment UI, sessions, persistence, loop curriculum or LLM functionality was added.

## Approved checkpoint and unchanged authority

Before Unit 4, approved Unit 3 was committed as **`86a1156f2ec63ea340cfc2897523bb88be59e48a`**, `feat: add deterministic read-only next-action selection`, and pushed successfully to `origin/main`. The branch was `main`, tracking `origin/main`, with matching refs and a clean working tree.

`Product_Specification_v1.0.md`, `AGENTS.md`, `V0.1_IMPLEMENTATION_PLAN.md` and `docs/decisions/0001-v01-implementation-policy.md` were unchanged at that checkpoint and remain unchanged in Unit 4. Existing authored problem/fixtures, recogniser, selector, runtime, UI, dependencies/lockfile and every previous test file also remain unchanged.

## Files created or materially changed

Created:

- `content/variables/add-two-numbers-planning.ts`: versioned one-action authoring defaults.
- `content/schema/addition-planning.ts`: scoped profile validation and cross-reference checks.
- `lib/contracts/edit-plan.ts`: planning input, correlation, single-operation and result contracts.
- `lib/step-engine/plan-safe-edit.ts`: deterministic planner, string-copy operation and freshness guard.
- `lib/step-engine/planner-browser.ts`: real browser-parser composition, without editor/UI imports.
- `tests/unit/edit-planner.test.ts`: 44 real-grammar planner/profile tests.
- `tests/e2e/edit-planner.spec.ts`: four production-browser tests.
- `docs/phase-2-unit-4-review.md`: this review.

Modified:

- `scripts/prepare-assets.mjs`: bundles the same-origin `/vendor/analysis/planner.js` adapter.
- `scripts/validate-content.ts`: validates the planning profile alongside existing content.
- `README.md`: current authorisation/scope and planner usage/limitations.

Generated assets/build/test outputs remain ignored. No dependency version changed.

## Contract and architecture

`planSafeEdit(input, parse)` consumes exact source, authored problem/graph, Unit 2 recognition, Unit 3 proposal, optional latest runtime envelope and optional exact-source selection offsets. It is independent of React, Monaco and execution. The structural parser is an injected dependency; production composition supplies the existing real Tree-sitter parser. The core does not read editor state, run Python, make network requests, mutate inputs or store state.

The planner first verifies correlation and recomputes the current selector result. For edit-capable paths it reparses the exact original source and requires supplied recognition to equal fresh recognition. Authored defaults are separated from analysis: profile schema 1 / `addition-planning-v1`, problem `add_two_numbers`, content version 1, numeric defaults 5/10, `first_number`, `second_number`, `result`, and the four existing graph IDs. Validation checks version, reference/recogniser compatibility, distinct default names/values, reserved bindings and the scoped 5/10 → 15 functional contract. Existing learner-visible prose remains unchanged; prose-to-profile consistency is also an authoring review responsibility.

Every result correlates exact source, problem ID, content version, schema 1, recognition policy `addition-structural-v1`, selector policy `read-only-next-action-v1`, planner policy `safe-edit-planner-v1`, authoring policy, latest matching run ID, selection context, current proposal and one human-readable reason.

Exactly one union variant is returned:

| Kind | Payload / meaning |
|---|---|
| `candidate-edit` | One semantic step ID and one insertion operation, with post-edit validation evidence |
| `repair-proposal` | One semantic step ID and one constrained completion operation; explicit learner acceptance required |
| `hint-fallback` | Existing authored Hint ID/category, or null when that category is absent; no edit |
| `no-edit` | All authored steps structurally present; no edit and no functional/completion claim |

Successful plans contain `edit: {start, end, text}`, prerequisite IDs, evidence IDs, `requiresAcceptance`, expected effect `complete-selected-semantic-step` and validation results. Offsets use UTF-16 code units into the exact original source; end is exclusive. There is no edit array, generated whole-file answer, editor command or Apply operation. Selection is freshness context, not authority to replace a selected region.

## Atomicity and placement

One plan advances exactly one authored semantic step: `add_step_first`, `add_step_second`, `add_step_sum` or `add_step_output`. All current operations are insertions, including the constrained repair's missing operand. A stored-sum assignment is one atomic action. The planner never adds calculation and output together.

Placement follows verified source evidence rather than fixed line numbers:

- The first input is appended after existing comment/non-input source where recognition permits it.
- The second input is placed immediately after the whole physical line containing the uniquely verified first definition.
- Storage is placed after the later of the two verified input definitions, before existing later output where applicable.
- Output is placed after the uniquely verified stored-result definition.

Line-ending and trailing-comment handling preserve the original bytes. LF and consistent CRLF are supported, including multiline parenthesised assignments. The new statement receives an appropriate separator/newline without removing existing blank lines. A dependency sharing a line with another statement, mixed/unsupported line endings, multiple plausible definitions or unclear provenance returns authored help. Cursor position does not override dependency placement.

## Learner names and collisions

Input and stored-result names come directly from verified learner assignment evidence; names are never renamed to match defaults. Storage reuses both input names and output reuses the learner's result name (`answer`, `total`, etc.). Supported Unicode identifiers are preserved.

New names prefer the authored defaults. The occupied set includes every identifier in current syntax, including references, normalised with Python's NFKC identifier convention. If occupied, choose the first unused deterministic suffix: `result_2`, `result_3`, and similarly for input defaults. Existing fullwidth equivalents also block collisions. No learner binding is rewritten to free a name. A shadowed `print` prevents output planning.

For one existing numeric input, the planner inserts the other approved fixed value only when that value is identifiable as 5 or 10 through supported integer/float or parenthesised syntax. It does not invent the missing value for other expressions. Two existing inputs are reused structurally; the planner does not silently correct their values or claim functional correctness.

## Syntax and runtime repair policy

A syntax repair is supported only for a terminal Tree-sitter `ERROR` shaped exactly as `target = known_input +`, with two uniquely verified inputs, a distinct result target, no other unfinished action and only trailing whitespace/comments. Authored intent uniquely constrains the missing operand to the other input. The operation inserts only that name after the plus, preserves the learner's target/comments and **requires explicit acceptance**. The plan remains a proposal; no acceptance UI exists yet.

`b =`, `result = a +` without two established inputs, `print(`, unknown operands, assignment back into an input and multiple errors fall back to authored help. Values/identifiers are not guessed.

Runtime recovery is deliberately conservative: every matching Unit 3 NameError recovery currently returns authored variables help. Unambiguous runtime repair was optional in this unit and has not been implemented. There is no general typo correction. Actual-worker browser evidence verifies this fallback. Stale runtime evidence is handled by the unchanged selector; current run correlation is retained in the plan.

## Post-edit validation and preservation

Before returning an edit-capable result:

1. Apply its sole operation to an in-memory string copy.
2. Reparse that copy with the real structural parser; require exact snapshot correlation and no syntax errors.
3. Rerun unchanged semantic recognition.
4. Require every previously completed supported step to remain complete, no uncertain step, and exactly one newly completed step equal to the intended ID.
5. Compare prefix and suffix around the operation with original source exactly.

Any failure returns authored help without an edit. The real-grammar tests independently inspect the candidate and compare unaffected UTF-8 regions byte-for-byte. Comments, spacing, blank lines, unrelated assignments and existing direct print are preserved. Repair validation requires fully parseable candidate source, a stronger condition than merely reducing the original syntax error.

No candidate is ever written into Monaco by production planning or the new browser tests. Browser fixture setup changes the model only to establish each test's original learner source; candidate validation occurs separately on strings. These guarantees do not yet prove future editor application or exact undo.

## Freshness and uncertainty

`isPlanCurrent` checks exact source/problem/content, all supported policy versions, selection context and latest matching runtime evidence through `isProposalCurrent`; it also checks agreement between the plan's run ID and embedded proposal. Editing source, changing content version/selection, obtaining another matching Run or changing a policy invalidates an older plan.

Proposal/evidence inconsistencies, parser failure/bounds, uncertain recognition, unsupported source, ambiguous placement/provenance/repair or failed post-edit validation return authored Hint metadata. Existing category text is not fabricated. Returning metadata alone neither reveals a Hint nor records assistance. Future consumers must check freshness immediately before application and record actual code reveal/application through the assistance boundary. Content and run IDs must remain immutable/versioned as in existing contracts.

## Supported examples

| Current source | Sole plan |
|---|---|
| Empty | Insert `first_number = 5` |
| `first_number = 5` | Insert `second_number = 10` |
| `x = 10` | Insert `second_number = 5` |
| `x = 5` / `y = 10` | Insert `result = x + y` after both inputs |
| `a = 5` / `b = 10` / `print(a + b)` | Insert `result = a + b` before the unchanged print |
| `x = 5` / `y = 10` / `answer = x + y` | Insert `print(answer)` |
| Existing incompatible `result` and `result_2` bindings | Use unused `result_3`, preserving existing bindings |
| `α = 5` / `β = 10` | Insert `result = α + β` |
| Two inputs / `answer = x +` | Propose only missing `y`; acceptance required |
| Complete stored-result/output source | `no-edit` |
| Incomplete `b =`, ambiguous NameError or unsupported tuple assignment | Authored `hint-fallback` |

Direct print remains a missing stored-result action even if stdout is correct. After the one insertion, existing semantic reanalysis may still require output of the stored variable; this unit does not rewrite the print or plan that additional action.

## Completed verification

| Check | Actual completed result |
|---|---|
| Type checking | Passed |
| Lint | Passed, zero warnings |
| Content validation | Passed: one authored problem, one planning profile, two assessment fixtures, one synthetic fixture |
| Unit 4 tests | 44 passed using real Tree-sitter Python Wasm (including profile validation) |
| All existing unit tests | 116 passed unchanged |
| Complete unit suite | 160 passed across six files; exit code 0 |
| Unit 4 browser tests | 4 passed |
| Unit 3 browser regressions | 3 passed unchanged |
| Unit 2 browser regressions | 5 passed unchanged |
| Unit 1 browser regressions | 5 passed unchanged |
| Phase 1 browser regressions | 13 passed unchanged |
| Complete production-browser suite | 30 passed in 2.1 minutes; exit code 0 |
| Production build | Passed; existing three static routes retained, planner bundle generated |
| Whitespace check | Passed |

The four new browser tests exercise required insertion/collision/Unicode/direct-print examples, exact Monaco preservation, real-grammar constrained/ambiguous repair, stale proposal/plan rejection and actual-worker NameError fallback. All existing Monaco, valid/partial parsing, Pyodide execution, stdout/stderr, exception, infinite-loop Stop/recreation, stale callback, real 60-second initialization deadline/retry, execution timeout, output cap and bounded trace tests passed unchanged.

Type checking initially caught a new test fixture using an invalid runtime status, then a missing nullable error field. Both were corrected to the existing contract (`finished`, `error: null`). Final type checking, unit suite and production build completed successfully; no contract or earlier test was weakened.

## Known risks and limits

- Only the approved problem/version and conservative Unit 2 subset have a planning profile. Aliases, functions, loops, compound expressions and unfamiliar valid layouts remain explicit uncertainty/help paths.
- Valid semicolon layouts, mixed line endings, multiple storage definitions and some signed/other literal forms cannot yet be placed/completed confidently. Their code is preserved, rather than canonicalised.
- Post-edit guarantees concern supported structural evidence, not complete Python semantics, functional output, assessment success or attempt independence. Inserted output can coexist with other learner output; functional checking remains separate.
- NFKC collision handling is applied to newly generated names; existing recognition limitations for unusual equivalent learner names remain and may produce fallback.
- Runtime typo repair is deferred. Initialization failures remain the runtime's responsibility and are not invented as execution results.
- Selection is correlated but does not drive placement. Authored content must use immutable versions; consumers cannot change a graph/default in place and assume old plans remain safe.
- Validation uses an injected parser contract; production supplies the bounded real parser. There is no editor transaction, model-version/selection integration, preview accessibility, acceptance event, actual assistance reveal or undo guarantee yet.
- Browser verification is local production Chromium. Deployment, other browsers and learner usability are not verified by this unit. No new persistence/privacy/server boundary or LLM dependency was introduced.

## Git state and exact proposed Unit 5

`main` tracks `origin/main`; both refs remain at approved Unit 3 checkpoint `86a1156`. Unit 4 has three modified tracked files and eight new files listed above. Nothing is staged, committed or pushed for Unit 4. Canonical authority/planning/policy files and all prior test/analysis/runtime files remain unchanged.

**Proposed Unit 5, requiring approval:** guarded Monaco application of one fresh validated plan for this single problem, with explicit acceptance for targeted repair and exact restoration of prior source via undo. Establish a typed editor adapter outside the pure engine; check source/content/policy/runtime and current editor model/selection immediately before applying one operation; provide one-step explanation/appropriate repair consent; record actual code-revealing reveal/application separately; rerun analysis afterward. Test stale rejection, one-action atomicity, preserved unrelated source, cancellation/source immutability, exact undo and existing Run/Stop/Hint regressions. Reflection Gate, assessment/session policy, persistence, loops and LLM work would remain deferred. Unit 5 has not begun.
