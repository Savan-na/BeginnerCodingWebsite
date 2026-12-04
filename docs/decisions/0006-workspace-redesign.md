# 0006 · Problem Workspace redesign

Date: 5 December 2026 (Australia/Brisbane). Product owner decision, made after reviewing the [redesign proposal](../design/workspace-redesign-proposal.md) and its [clickable mockup](../design/workspace-redesign-mockup.html).

## Decision

Approved: implement the workspace redesign in small verified steps, following proposal Section 8.

- The workspace becomes a single-viewport, three-region layout. Left: problem and meaning. Centre: plan, editor and toolbar. Right: a context pane with Output, Step through and Help tabs that switches automatically with the learner's action.
- **D1:** Remove local data export and deletion from the workspace and the shared page footer. Place them on a dedicated "Your data" page, reached from the workspace "⋯" menu and a site footer link. Deletion keeps its confirmation.
- **D2:** Add a scrub slider and editor hover values to Step through. Back, Next and Play stay. The data still comes only from the bounded replay of an actual run.
- **D3:** Move "I need more structure" into the Help pane. Make Focus a toggle in the plan header. Both remain one action away.
- **D4 (approved):** Plan nodes may show "✓ in your code", but only when existing semantic recognition reports the step completed with high confidence for the current source. Uncertain or absent recognition shows nothing. This marker is not a correctness or mastery claim.
- **D5:** Result copy uses plain language, with the internal label as secondary text. Assessment and classification logic are unchanged.
- **D6:** When a workspace is opened from a session, a passing result offers "Continue to task N" through the existing session handoff.
- **D7:** Introduce shared design tokens, keeping the existing green brand colour.

## Implementation adjustment to D1 (confirmed by the product owner, 5 December 2026)

Deletion moved fully to "Your data" (and stays in the homepage card). Export could not move fully without a data-safety regression. During a two-tab conflict, while saving is paused, or when browser storage is unavailable, the learner's unsaved draft exists only in that tab's memory. Navigating to another page to export it would lose it. Export therefore remains available in two quiet places:

- the workspace "⋯" menu, as "Download this task's data" (the existing workspace-scoped export, including the in-memory draft);
- the one-line site footer on other pages, as "Export learning data" (the existing product-wide export).

Neither occupies the main learning area. This keeps the existing guarantee that a learner can always save a copy of unsaved work.

## Unchanged

Hint never edits code. Next Step remains one atomic, undoable action. Functional and concept results remain separate. The completion policy, real worker execution, Stop and trace-replay semantics are unchanged, as are persistence, evidence and the content contracts. `lib/` policy modules are not modified for presentation.

## Recorded for later

14 of 21 consenting survey respondents asked for example solutions. The owner wants this in a later plan. After the workspace work, draft a specification change proposal for a session-level worked example in a different context, shown before implementation. Do not implement it without that approval, because it touches spec P1/§10 (never reveal a complete solution).
