# Unit 13: learner presentation and interaction repair

Authority: the product owner's explicit Unit 13 UX decision, alongside the [canonical specification](../../Product_Specification_v1.0.md), Sections 8.1–8.9, 9–10, 12.6–12.7, 15.7, 20.3–20.4, 21–22 and AC-02/07–19/25/27–29 within the first workspace. Focus Mode is explicitly postponed. This document records presentation decisions; it does not replace the specification or change assessment/assistance policy.

## Authored presentation

`addition_learner_presentation` schema/version 1 references `add_two_numbers` version 1, its existing logic node IDs and pseudocode IDs. Cross-reference validation requires complete authored inventories and rejects unknown/duplicate links. The five visual nodes separate Input/Process/Store/Output for scanning. Process and Store reference the same `add_logic_sum` reasoning node and the same original atomic stored-sum action; no fifth semantic step is created. The original graph, mappings, objectives, Hint classifications, functional target and pinned attempt content remain unchanged.

Concise pseudocode uses authored semantic default names as illustrations, not imposed learner identifiers. It reveals neither the numeric Python assignments nor an executable complete Python answer. Problem Anatomy, code intentions, full execution contract and saved-data safety information remain available through keyboard-operable native disclosures. The initial visual structure is present before the editable workspace becomes the learner's main task.

## Result presentation boundary

`lib/presentation/runtime-view.ts` reads the existing revision-aware assessment snapshots. No action selects `idle`; explicit Run/Step Through selects its mode. A changed source/revision/workspace/content snapshot selects `changed`. Exact text restoration does not revive previous evidence. `showRunAssessment` requires the latest matching normal-Run result, source, run ID and matching evidence snapshot with a completed functional finding. No new grading, output normalization or completion policy is added.

The normal learner runtime initially has no stdout, comparison or grade DOM. After Run it shows raw output/error, status, expected/observed comparison and separate functional/concept findings. Explanatory reasons remain in disclosures. Source edits remove current findings and collapse the retained raw result under “Earlier result.” Trace capture is visibly recorded execution and does not become normal-Run assessment authority. The root infrastructure route retains its inspection surface and disabled idle Stop contract.

## Internal evidence

The append-only assistance flow, attempt policy and IndexedDB boundaries are unchanged. Removed timelines/counters were renderings, not evidence stores. A typed `readLearningEvidence()` property on the workspace element returns a structured clone of actual current assessment, classification, teaching-error state and assistance records. It has no mutation, execution, acceptance or save operations. It is local inspection for regression tests/audit; it sends nothing over the network and does not add a hidden DOM event log. Reload recreates the inspection boundary; only already-authorised continuity records are restored.

Legacy presentation conflicts were [reported with exact assertions before modification](../unit-13-legacy-test-conflicts.md). Event kinds/counts/request identities/Hint metadata and stale findings now use that actual inspection boundary. Compatible current-Run UI verdict assertions, focus, live announcements, source comparisons and all runtime/edit/persistence safety assertions remain covered. No tests were removed, skipped or relaxed to accept a less precise result.

## Next Step visibility and failure

Baseline production reproduction applied a real first assignment successfully. It established a visibility defect, not an engine no-op: editor initially below the first viewport and Why mounted over a thousand pixels above the scrolled viewport after activation. Context/repair/Why now sit adjacent to the Next Step control. Automatic nearest scrolling is restricted to assistance outcome transitions, not manual keystrokes. The engine, planner, transaction, receipt and evidence logic are untouched.

`nextStepFeedback` shortens known outcomes while preserving unfamiliar/detailed safety failures verbatim. A UI-local in-flight guard prevents duplicate activations without replacing engine freshness checks. An unexpected rejected request produces a readable retry state. Failed module initialization offers a new same-origin module URL on Retry; it does not regenerate the workspace or discard a valid controller/history. Targeted repairs are still counted only after actual presentation and require explicit acceptance. Eligible Undo is shown; consumed or invalid receipts are hidden. Removed controls return keyboard focus to a stable Next Step/Run control.

## Step Through

The worker still executes once and terminates, then the existing bounded replay controller navigates captured events. UI composition initially navigates to the first actual mappable `line` event. Every prefix event remains in the trace and accessible with Previous. Empty/unmappable traces retain honest unsupported states; no line or variable is fabricated. Initial presentation navigation changes neither trace order nor replay policy.

The table renders `variablesAt` captured bounded displays. A missing captured name is labelled “Not created yet”; the adjacent disclosure qualifies frame/capture limitations. A real Python None is shown as `None`. Previous/Next move one event, Play uses the existing interval, and Pause stops replay movement only. Source/revision invalidation, reduced-motion pacing, caps and export exclusion remain unchanged. No breakpoint gutter, live pause, step-into/over/out, watch or Focus Mode is introduced.

## Verification scope

New pure/static presentation tests cover profile validation, revision-aware visible-result gating, preserved evidence, first-real-line selection, real captured-value rendering, source-free pseudocode and concise safety feedback. Production Chromium tests use real Monaco, Tree-sitter and dedicated-worker Pyodide, including actual request failure/retry, exact undo, no auto-execution, infinite-loop Stop/restart and event replay. Deployment and novice usability research remain separate release/review gates.
