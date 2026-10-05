# Phase 2 Unit 1 review: Authored Problem and Connected Reasoning

Review date: 5 October 2026 (Australia/Brisbane).

**Unit 1 is complete for review.** All 42 unit tests and all 18 production-browser tests passed. No automatic Next Step, semantic recogniser implementation, safe-edit planner, complete assessment engine or Unit 2 work was added. Unit 1 is uncommitted and unpushed.

The [root specification](../Product_Specification_v1.0.md) remains authoritative. The product owner's subsequent approval authorised this unit after the Phase 1 checkpoint, superseding the older Phase 1-only stage notices without rewriting those approved preparation records. Scope references: Sections 8.1–8.7, 9, 13, 21–22; early evidence for AC-02, AC-07, AC-09, AC-11 and AC-28. This unit supplies starter Anatomy under AC-08, not learner annotation. It does not claim full V0.1 acceptance.

## Checkpoint and preserved work

Phase 1 was committed as **`c514e8ea664f4fcbabdfde9e51c573c8fd2cb24c`**, `feat: complete Phase 1 infrastructure foundation`, and pushed successfully. Local `main` and `origin/main` matched and the working tree was clean before Unit 1 began. The commit used the same author identity as the preparation checkpoint. The specification, AGENTS, implementation plan and approved policy record remained unchanged.

The final continuation recovered the completed Playwright process and its exit code 0: **18 passed in 1.8 minutes**. It did not restart the application, change runtime behaviour or alter any Phase 1 test. After that successful suite, changes were limited to documentation and normalising a wrapper file's line endings; no application checks needed repeating. The final whitespace check passed.

## Files created or materially changed

Created:

- `app/problem/add-two-numbers/page.tsx`
- `content/catalog.ts`
- `content/variables/add-two-numbers.ts`
- `content/fixtures/add-two-numbers.ts`
- `content/schema/assessment-fixture.ts`
- `features/code-editor/code-workspace.tsx`
- `features/problem/mapping.ts`
- `features/problem/problem-workspace.tsx`
- `features/hints/evidence.ts`
- `features/hints/hint-panel.tsx`
- `tests/unit/authored-problem.test.ts`
- `tests/e2e/authored-problem.spec.ts`
- `docs/phase-2-unit-1-review.md`

Modified:

- `app/globals.css`: three-region workspace, phrase/selection styling, focusable reasoning and Hint layout.
- `content/schema/problem.ts`: schema version 2, stable ID syntax, context references, authored meanings/intentions/pseudocode links, Hint goals/bands and stronger anchor validation.
- `content/fixtures/infrastructure.ts`: migrate the synthetic fixture to schema 2 without weakening its tests.
- `features/infrastructure/workspace.tsx`: thin wrapper around the extracted shared editor/runtime component.
- `scripts/validate-content.ts`: validate the authored problem and assessment expectations as well as the synthetic fixture.
- `README.md`: current route, scope, validation and review instructions.

No dependency or lockfile changes. Existing runtime implementation, worker implementation and `tests/e2e/infrastructure.spec.ts` are unchanged.

## Exact authored content IDs

| Entity | IDs |
|---|---|
| Topic | `variables_arithmetic` |
| Skills | `define_numeric_variables`, `store_calculated_result`, `display_variable` |
| Pattern | `combine_store_display` |
| Context | `fixed_numbers` |
| Problem | `add_two_numbers` — content version **1**, problem schema version **2** |
| Phrase mappings | `add_map_inputs`, `add_map_add`, `add_map_store`, `add_map_output` |
| Logic nodes | `add_logic_first`, `add_logic_second`, `add_logic_sum`, `add_logic_output` |
| Pseudocode steps | `add_plan_first`, `add_plan_second`, `add_plan_sum`, `add_plan_output` |
| Semantic step definitions | `add_step_first`, `add_step_second`, `add_step_sum`, `add_step_output` |
| Hints | `add_hint_tools`, `add_hint_variables`, `add_hint_logic`, `add_hint_pseudocode`, `add_hint_structure` |
| Functional test | `add_test_stdout` |
| Required concept objective | `add_objective_stored_sum` |
| Assessment expectation fixtures | `add_fixture_stored`, `add_fixture_direct_print` |
| Declared future recogniser contracts | `numeric_input_assignment`, `stored_input_sum`, `print_stored_result` |

The recogniser IDs are declarations only; no semantic recognisers or safe-edit functions were implemented. Content IDs are stable references; random IDs are used only for visit/Hint interaction records.

## Schema and authored content

The approved prompt remains exactly: **“Define two numbers, add them, store the result in a new variable, and print the result.”**

The learner-visible fixed-script contract chooses **5 and 10**, expected stdout `15\n`, any suitable variable names, and a distinct new variable for the calculated result. It states that no `input()` or provided globals are needed and each Run starts fresh. The initial source is empty, with Anatomy, logic and an explicit first reasoning prompt visible before code entry.

The versioned definition contains topic/skill/pattern/context references, execution contract, Input/Process/Output/Constraints, logic dependencies, pseudocode, four phrase mappings, semantic step definitions with human-readable reasons, all five Hints, functional output and a required stored-sum objective. Catalog metadata describes the initial topic, skills, pattern and context; no session pools or transfer curriculum are claimed.

Validation rejects malformed/duplicate IDs, unknown references, broken or overlapping anchors, pseudocode/step mismatches, missing Hint categories, invalid strengths, blank explanations, missing functional tests, missing required objectives and dependency cycles. The assessment-fixture validator also checks problem/version/test/objective references and output consistency. Content schema version 2 explicitly records the new mandatory fields; the unpublished synthetic fixture was migrated with it.

`add_fixture_stored` expects functional pass and concept pass. `add_fixture_direct_print` contains `a = 5`, `b = 10`, then `print(a + b)` and expects functional pass but concept missing. Both produce `15` in actual browser Python execution. Concept expectations are authored data for later engine tests, not a claim that Unit 1 evaluates arbitrary learner programs.

## Mapping and reasoning architecture

`features/problem/mapping.ts` is a pure authored-anchor adapter. It splits the prompt without changing its text and resolves reverse references from logic or pseudocode. The React workspace owns selection only; curriculum lives under `content/`.

Each phrase maps to its authored meaning, code intention, logic node IDs, semantic step IDs and pseudocode IDs. Focus or activation selects the phrase and highlights connected logic/pseudocode controls. Meaning and code intention appear beside the prompt. The adjacent “Plan for your code” layer also exposes intentions and reverse links.

Reverse selection of the calculate-and-store action selects **both** “add them” and “store the result in a new variable”: they describe aspects of one atomic assignment action. Either input may be defined first; both are prerequisites of the calculated-result step, which precedes output.

Problem Anatomy stays in the left region. The centre combines an inspectable logic sequence, dependency labels, linked pseudocode, code intentions, Hint entry and Monaco. The right region contains requested help and runtime feedback. No drag-and-drop, compulsory wizard or fabricated learner-code ranges are used. Actual source-range recognition is deferred; intentions do not claim an action is complete.

## Hint architecture and classifications

One **Hint** button opens the five-category chooser. `HintPanel` receives authored content and a reveal callback; it has no source setter or editor handle. `recordHintReveal` is a pure constructor and does not accept source. The workspace appends reveal records rather than replacing earlier events.

Each reveal records event/visit IDs, problem ID, content version, Hint ID, category, numeric strength, assistance band, actual code-revealing status, timestamp and `applied: false`. History is inspectable and explicitly in-memory. Reopening a category adds another reveal. No completion label or learner-evidence policy is inferred.

| Category | Hint ID | Strength | Assistance classification | Code revealing |
|---|---|---|---|---|
| Python tools | `add_hint_tools` | 1 | Reference help | No |
| Variables needed | `add_hint_variables` | 2 | Reasoning help | No |
| Programming logic | `add_hint_logic` | 3 | Reasoning help | No |
| Pseudocode | `add_hint_pseudocode` | 4 | Strong scaffold | No |
| Code structure | `add_hint_structure` | 5 | Strong scaffold | No |

The 1–5 values are authored ordinal strengths, not completion thresholds or a score. These particular pseudocode/structure hints contain prose, not answer code or a Python skeleton. Future skeletons must be classified by actual disclosure; category alone must not guarantee non-revealing status. Next Step remains absent and its future code-revealing classification is unchanged.

## Accessibility and source preservation

Mapped phrases are native focusable buttons in prompt order. Tab navigation and Enter activation are tested; reverse links also support keyboard activation. Selected state uses `aria-pressed`, a visual highlight and a live meaning region. Native disclosure controls make pseudocode and code intentions keyboard accessible. Logic dependencies are text, not colour or drag-only information.

Opening Hint moves focus to its first category. Escape inside help closes it and returns focus to the single Hint button. Category controls and help content have accessible labels/status. Browser tests verified these behaviours, but manual screen-reader and full accessibility review remain release work.

**All five Hint types preserve exact Monaco source.** The browser test uses unfinished Python with comments, unusual spacing and trailing spaces, reads back the model before/after every category, repeats a reveal, closes help and confirms exact equality. Opening the Hint chooser itself also preserves source. Mapping selection likewise leaves source untouched. No answer insertion exists in this unit.

## Verification results

| Check | Completed result |
|---|---|
| Type checking | Passed |
| Lint | Passed, zero warnings |
| Content validation | Passed: one authored problem, two assessment expectation fixtures, one synthetic fixture |
| Vitest | **42 passed**, three files: 23 existing tests plus 19 Unit 1 tests |
| Unit 1 production Playwright | **5 passed** |
| Unchanged Phase 1 production Playwright | **13 passed** |
| Full browser suite | **18 passed**, 1.8 minutes, exit code 0 |
| Production build | Passed; static `/`, `/_not-found`, `/problem/add-two-numbers` |
| Visual inspection | Full-page Chromium screenshot inspected; the three-region layout and ordinary Monaco source render correctly |

Unit 1 browser tests verify the visible execution contract and first structure; keyboard forward mappings; reverse mappings; every Hint's source immutability and repeated assistance records; and actual execution of both fixture programs. The unit tests add schema/anchor/reference failures, reverse-link ambiguity, expected Hint classification, pure reveal records and direct-print fixture semantics.

All Phase 1 browser tests passed unchanged: Monaco editing/undo; valid and partial Tree-sitter trees; dedicated-worker initialization/execution; Unicode stdout/stderr; Python NameError/SyntaxError/IndentationError; responsive infinite loops; Stop/worker closure and clean recreation; stale callbacks; external execution timeout; fresh interpreter state; output caps; actual bounded trace; and aborted initialization followed by the real 60-second deadline, fresh retry and stale-initialization rejection. Existing worker unit tests still cover source limits and cancellation during initialization.

## Risks, limitations and ambiguities

- This is Unit 1, not the complete learning slice: automatic Next Step, safe edits/undo, semantic concept evaluation, completion classification and adaptive/session features are intentionally absent.
- Actual code-range mappings are not inferred. The authored code-intention layer remains useful without falsely claiming confidence in arbitrary learner Python.
- Strength numbers are initial authoring choices within the existing 1–5 schema. They must not become a hidden grading policy. Help history and learner source clear on reload; persistence and comprehensive non-Hint assistance-event coverage remain later work.
- The fixed values 5 and 10 are an explicit content choice, disclosed in the execution contract. Neither the single sample nor the two fixtures establishes general assessment correctness.
- The schema/registry supports this initial problem; full topic/skill catalog semantics, transfer validation and session inventory gates still need their respective later units. Author review remains necessary for factual/pedagogical quality.
- Local Windows/Chromium production tests passed. Deployed Vercel verification, other browser engines, manual screen-reader review and novice usability review were not performed in this unit. The full guided layout is tall on a laptop; learners can collapse pseudocode, but usability should be reviewed before release.
- Runtime limits and limitations from Phase 1 remain, including fresh-worker startup cost, partial-output loss on forced termination and lack of a hardened memory/security sandbox.
- The zero-LLM requirement is preserved. No new dependency, external service, authentication, persistence, loops curriculum or recommendation system was introduced.

## Current Git state

`main` tracks `origin/main`; both remain at approved Phase 1 commit `c514e8e`. Unit 1 has **6 modified tracked files and 13 new untracked files**, listed above. Nothing is staged, committed or pushed for Unit 1. The specification, AGENTS, implementation plan and approved policy record are unchanged. Phase 1 browser tests are unchanged.

## Exact proposed Phase 2 Unit 2 — requires approval

**Deterministic semantic analysis for this one problem, without automatic source edits.** Implement source-correlated recognition for the two input assignments, stored sum and output action; wire the declared recogniser IDs; distinguish confidently recognised, missing and unverified evidence. Keep the analysis pure and independent of React/Monaco. Test variable-name alternatives, either input order, comments/spacing, direct print, incomplete syntax, stale source and unfamiliar valid solutions. The two authored fixtures should become real recognition assertions while runtime output remains separate evidence.

Deliver an analysis report and tests before proposing atomic Next Step edits. No safe-edit planner, automatic mutation, Next Step undo, complete assessment UI, session or persistence work is included in that proposed unit unless the product owner separately authorises it. **Unit 2 has not begun.**
