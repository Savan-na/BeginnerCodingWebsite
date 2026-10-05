# Phase 2 Unit 2 review: Deterministic Semantic Recognition

Review date: 5 October 2026 (Australia/Brisbane).

**Unit 2 implementation and verification are complete for review.** The final completed runs passed 85 unit tests and 23 production-browser tests. This documentation-only continuation preserves those results; it did not rerun or change implementation. Nothing in Unit 2 has been committed or pushed.

Scope: structural recognition for the approved two-number problem only. No automatic source insertion/repair, safe-edit planning, Next Step undo, learner assessment UI or Unit 3 work was implemented. The [root specification](../Product_Specification_v1.0.md) remains authoritative, especially Sections 10.2–10.4, 12.8, 13, 21 and 22.2–22.3; this supplies analysis foundations for AC-07, AC-13, AC-14 and AC-18, not full acceptance of those features.

## Approved checkpoint

Unit 1 was committed and successfully pushed as **`d6f8fe9733898c5b18b683d5cfa35765f0892377`**, `feat: add authored problem mappings and hint foundation`. Local `main` and `origin/main` matched and the working tree was clean before Unit 2 began. The four authoritative preparation/policy documents were unchanged. Unit 2 has not been staged, committed or pushed.

## Files

Created:

- `lib/contracts/semantic.ts`: serialisable syntax, action/step recognition and evidence contracts.
- `lib/parser/syntax-snapshot.ts`: bounded, detached Tree-sitter snapshot adapter.
- `lib/step-engine/recognise.ts`: pure, sequential data-flow recogniser and source-correlation guard.
- `lib/step-engine/browser.ts`: asynchronous browser parser/recognition adapter and bounded-failure fallback.
- `tests/unit/semantic-recognition.test.ts`: actual Python Wasm grammar tests.
- `tests/e2e/semantic-recognition.spec.ts`: production-browser analysis and editor/runtime integration tests.
- `docs/phase-2-unit-2-review.md`: scope, decisions, verification and limitations.

Modified:

- `lib/contracts/analysis.ts`: replace the unused placeholder semantic interface with a type alias to the concrete contract.
- `lib/parser/python-parser.ts`: add a detached structural parsing entry point; preserve the existing syntax-summary API.
- `scripts/prepare-assets.mjs`: bundle the browser recognition adapter from local pinned dependencies.
- `README.md`: current scope and recognition boundary.

No dependencies, lockfile, authored problem content, learner UI, runtime worker/client, or existing regression tests changed.

## Authored semantic steps and registry

| Step ID | Declared recogniser | Meaning |
|---|---|---|
| `add_step_first` | `numeric_input_assignment` | First numeric input role |
| `add_step_second` | `numeric_input_assignment` | Second numeric input role |
| `add_step_sum` | `stored_input_sum` | Calculate with both inputs and store in a distinct variable |
| `add_step_output` | `print_stored_result` | Print the previously stored sum |

The implementation binds to the authored `combine_store_display` pattern, checks the expected recogniser counts and graph dependencies, and uses an explicit registry keyed by recogniser ID. Unknown contracts return uncertainty rather than a canonical-answer fallback. The two independent input roles are interchangeable: a unique addition establishes which definitions supply the inputs, with source order used only to allocate those definitions to the two authored input step IDs. If no addition exists, one or two unambiguous live numeric definitions supply provisional structural input evidence; multiple competing inputs remain uncertain.

Calculation, distinct storage and output also have separate action results. This preserves the fact that addition and output can exist while the combined stored-sum step remains incomplete. No objective-completion label or functional verdict is inferred.

## Architecture and Tree-sitter evidence

```text
exact source -> Tree-sitter Python -> detached bounded syntax snapshot
                                      -> pure sequential recogniser
authored problem / recogniser IDs ---->   -> actions, steps, issues, source evidence
```

The parser snapshot contains node type, named/unnamed status, field names, error/missing flags, source ranges and child structure. The recogniser uses assignment left/right fields, identifier bindings, binary left/operator/right fields, grouping, numeric literals and print function/arguments. No whole-source comparison with a reference answer or Python execution is used to infer semantic roles.

Snapshots detach this structure and the exact source before deleting the Wasm tree; parser-owned nodes do not escape. The snapshot itself is an in-memory source/tree pair. The recognition result adds problem/content, schema and recognition-policy versions; it is not a persisted attempt or parser-tree revision history.

A forward environment records definitions available at each statement. Additions require two distinct previously assigned numeric inputs. A result assignment must use a different name from both inputs. Output must read the calculated value, and the authored output step additionally requires a stored value. Later assignments never repair an earlier dependency error retroactively. Builtin shadowing and unsupported calls cause uncertainty.

The pure engine imports neither React nor Monaco. The browser adapter uses the existing real Wasm parser, catches analysis unavailability/limits and returns uncertainty without source mutation. The adapter is tested by importing its same-origin production bundle; no development inspection panel or learner assessment UI was added.

## Source correlation and statuses

Results contain the exact source, problem ID, content version, schema version 1, and recognition-policy version `addition-structural-v1`. Every step includes its authored ID, recogniser ID, prerequisite IDs, prerequisite-satisfaction flag, status, confidence, reason and evidence. Evidence supplies syntax-node type, a source range, a stable-within-snapshot node ID and dependency evidence IDs. Actions expose calculation, storage and output separately.

Ranges use zero-based UTF-16 start/end offsets with an exclusive end, plus one-based line/column. They slice the original source without normalising whitespace, line endings or spelling. Identifier lookup uses Python-style NFKC normalisation while evidence retains the original spelling. Unicode/emoji prefixes and CRLF range tests pass.

`isRecognitionCurrent` compares exact source, problem ID and content version. Consumers must use it before applying an old range. A browser test starts analysis, changes Monaco source, then verifies the earlier result is rejected as stale.

**Recognition never modifies learner source.** The pure engine accepts detached syntax/content and returns data; it has no editor handle or source setter. Unit tests verify snapshot/content non-mutation and deterministic repeated results. Browser tests read back Monaco source before/after recognition, including incomplete and unfamiliar valid source. No repair or code insertion occurs.

Status meanings:

- **Completed:** a supported structural action has high-confidence evidence. This is not whole-program correctness or attempt completion.
- **Incomplete:** partial syntax/dependency blockers prevent establishing an action, or a calculation/output exists without the required storage relationship.
- **Absent:** no matching action exists in the inspected supported source, without an uncertainty blocker.
- **Uncertain:** an unsupported/ambiguous construct or unavailable analysis prevents a reliable interpretation. No confident code mapping is returned.

## Supported alternatives

Tests cover `a/b/total`, `x/y/result`, descriptive and Unicode names; comments, blank lines, spacing/trailing whitespace; semicolons; parentheses; either input order and commuted addition; signed/float literals; and unrelated scalar assignments, plain print output, literals and `pass`.

Input numeric values are not compared against 5 and 10 by this semantic recogniser: defining two numbers and storing their sum is structural evidence even if a later functional check fails the fixed-value execution contract. This keeps semantic recognition separate from output correctness.

Unsupported forms deliberately include tuple/chained assignments, numeric/result aliases, other calls or operators, larger calculations, imports, functions, loops, and shadowed print. Multiple competing input pairs/calculations are uncertain. Supporting these later requires additional structural/provenance work, not relaxing confidence or guessing.

## Incomplete and ambiguous source

The real grammar's partial/error nodes are retained as evidence. On encountering a malformed statement, recognition stops before treating that action as complete. Earlier intact assignments can still have structural evidence; the global `syntaxBlocked` flag ensures that they cannot be confused with executable/completed whole-source analysis. Remaining unverified actions become incomplete, without fabricated ranges or guesses about a missing learner expression.

Tests include `a = 5` followed by `b =`, `result = a +`, and `print(`. Unknown expression/statement forms conservatively make step recognition uncertain and clear confident step IDs. The source remains usable in Monaco and Run remains available; an unfamiliar but valid `sum()` program successfully runs in the browser while recognition stays uncertain.

Parser input remains bounded at 50 KiB. Detached snapshots cap traversal at 20,000 nodes and depth 128. Bound failures return an explicit unavailable/uncertain result through the browser adapter. No LLM or editing fallback exists.

## Direct-print concept gap

For `a = 5; b = 10; print(a + b)`:

- Input steps: completed.
- Calculation action: completed, with a binary-operator range and input dependencies.
- Output action: completed, with the real call range.
- Storage action / `add_step_sum`: incomplete, with no invented storage assignment.
- `add_step_output`: incomplete because its recogniser requires output of a stored result; its storage prerequisite is not satisfied.

The same source executes in Pyodide and prints `15`. That is observed runtime output, not a semantic storage pass. The two evidence channels remain separate for later assessment.

## Verification

| Check | Result |
|---|---|
| Type checking | Passed |
| Lint | Passed, zero warnings |
| Content validation | Passed; authored content and fixtures unchanged |
| Semantic unit tests | 43 passed using actual Tree-sitter Python Wasm |
| Existing unit tests | 42 passed unchanged |
| Total Vitest | 85 passed across four files |
| Production build | Passed; existing three routes retained |
| Unit 2 production browser tests | 5 passed |
| Unit 1 browser regressions | 5 passed unchanged |
| Phase 1 browser regressions | 13 passed unchanged |
| Full production browser suite | 23 passed in 1.9 minutes, exit code 0 |

The initial focused semantic run passed 39 tests. Four subsequent cases expanded the dedicated suite to 43; the final full Vitest run passed all 85 tests (43 semantic plus 42 existing). These are completed results from the implementation run, not results inferred from a test count. The final production build completed successfully with static `/`, `/_not-found` and `/problem/add-two-numbers` routes. Content validation completed for one authored problem, two assessment expectation fixtures and one synthetic fixture.

Unit tests cover canonical and alternative forms, direct print, partial syntax, future/invalid dependencies, reassignment, distinct storage, ambiguous inputs, unsupported valid forms, normalised identifiers, exact ranges/dependency IDs, stale source/version guards, deterministic non-mutation and snapshot depth bounds. Existing tests are unchanged.

Five new browser tests exercise the actual production Wasm/recogniser bundle using real Monaco source: alternative Unicode ranges; direct-print execution and storage gap; partial and unfamiliar-valid source; edits during asynchronous analysis; and size-limit uncertainty with subsequent successful Run. The full suite also includes all five Unit 1 and all 13 Phase 1 browser tests, including the real 60-second initialization deadline/retry.

## Risks and limits

- This deliberately conservative subset produces false negatives/uncertainty for valid Python such as aliases, tuple assignment and larger equivalent expressions. It does not label those programs wrong or rewrite them.
- With only one or two numeric definitions and no use yet, the input roles are provisional structural bindings. Adding competing definitions or later data flow can change those bindings; always reanalyse the exact current source.
- Completed means an action exists in the supported straight-line source, not that the final output is correct. A stored sum later overwritten still demonstrates a storage action, but output of the overwritten value is not recognised as output of that sum. Likewise, intact actions before a syntax error cannot establish executable success.
- Known false-positive hazards—future definitions, wrong dependency types, input overwrite, result overwrite, same-input addition, builtin shadowing and normalised-name aliases—have explicit negative tests. Arbitrary Python is not proven safe or fully understood by this subset. More advanced scope, alias and control-flow analysis remains deferred.
- Validation enforces the initial authored graph contract; new recognisers or semantic graph shapes require explicit implementation and tests. No learner-code decorations use these ranges yet.
- Browser tests run against local production Chromium. Deployed hosting, additional browsers and learner research remain unverified release gates. The existing Phase 1 runtime/privacy limitations remain in effect.

## Git status and next unit

Local `main` tracks `origin/main` at approved Unit 1 commit `d6f8fe9`. Unit 2 consists of four modified tracked files and seven new files listed above; it is not staged, committed or pushed. The canonical specification, AGENTS, implementation plan, approved policy record, existing authored content and existing test suites remain unchanged.

Proposed **Unit 3, subject to approval:** a pure, deterministic next-action selector and read-only proposal contract for this problem. Consume current source-correlated evidence and authored prerequisites; prioritize syntax blockers, matching runtime blockers and existing completed steps before an unmet action. Return at most one semantic step ID and one reason, or an uncertainty/Hint fallback. Test ordering, atomicity and stale-source rejection. Do not yet apply edits to Monaco; safe range planning, targeted-repair acceptance and exact undo would need their own explicit approved scope. Unit 3 and automatic Next Step editing have not begun.
