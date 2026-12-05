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

## Owner refinements after review (5 December 2026)

After reviewing the first implementation, the product owner reported that learners saw too many boxes, did not know what each region was for, and did not know what they could click. A first refinement round was reviewed and then revised by the owner. The approved result is presentation-only:

- **R1. Minimal labels, no nested boxes.** Each region has a single short label ("Problem", "Plan", "Code", panel tabs). There is no explanatory paragraph. Each region's content and accent line should make its purpose obvious. Everything that links parts together (prompt phrases, logic boxes, pseudocode and code intentions) shows a pointer, a hover tint and a small "click" tip.
- **R2. Results appear on demand.** The bottom panel (Output, Step Through, Help) appears on the first Run, Step Through or Hint, and then stays. A × closes it. Run, Step Through or Hint opens it again. "Show results" in the toolbar also reopens it. Until it appears, the code region uses that space.
- **R3. Adjustable sizes.** Draggable dividers sit between the problem column and the right side, between plan and code, and between code and the bottom panel. Keyboard: arrow keys, plus Home and End. Double-click resets the default. The editor keeps a minimum size. Sizes are remembered on this browser only (layout preference, not learning data). Content reflows by container size.
- **R4. Dark theme.** The workspace follows a VS Code Dark Modern–style palette, and Monaco uses its built-in dark theme. Each region has its own thin accent line: warm for Problem, purple for Plan, teal for Code, blue for the panel. The rest of the site stays light for now. On workspace pages the site footer becomes a one-line status bar, so the page itself does not scroll on desktop.
- **R5. Layout.**
  - The left column shows the problem and its input and expected output in the usual exercise form. The input is the authored `anatomy.input`; the output is the exact authored `expectedStdout`. Nothing is invented.
  - The right side is split 1 : 2 : 1:
    - Plan (words → logic → code, with the current goal);
    - Code;
    - the bottom panel. After Step Through it shows the real stdout captured up to the current step, beside the current variable values. After Run it shows the formal result.
  - Help is the panel's third tab.

- **R6. Help shows rules, not only words.**
  - The panel had separate **Hints** and **Python rules** tabs (Python rules moved to the problem column in R8). Hint categories sit in one row, and the chosen hint's text appears directly below.
  - Python rules are a general syntax reference ([content/python/syntax-rules.ts](../../content/python/syntax-rules.ts)) with 13 rules for Variables/Arithmetic and Loops. Each rule has a plain sentence, a symbol form (for example `name ← value`), correct Python, its real output, and look-alike forms that are not Python (for example `int a = 0;`).
  - Every example is verified against real Python. Examples use their own neutral context and are tested never to reproduce a workspace task.
  - Single-concept practice problems for these rules are drafted in [single-concept-practice.md](../design/single-concept-practice.md) and are not implemented.
- **R7. Panel tabs fit without scrolling where possible.**
  - Output shows the console beside "expected vs printed", the output check and the concept check.
  - Step Through shows the replay controls, "Printed so far" and the variables in three columns.
  - Python rules showed a narrow list beside a full-height rule card (superseded by R8).
  - While Hints or Python rules is open, the panel's default height grows a little. A size the learner drags always wins.

- **R8. Problem column holds anatomy and rules (owner review, 5 December 2026).**
  - Problem Anatomy (input, process, output) replaces the earlier task box. It is always visible under the prompt.
  - The collapsed "Full task details" is removed (owner review): it repeated the anatomy. The anatomy itself tells the learner the execution contract (fixed data, no interactive input), as Section 12.5 requires.
  - The "Plan for your code" intention list is removed from the Plan region. Reverse mapping is still reachable from the logic boxes and pseudocode.
  - Python rules move from a panel tab into the problem column, below the anatomy. Only the rule names show at first, as wrapping chips. Choosing one opens its card; choosing it again closes it, so the column stays short.
  - The bottom panel keeps three tabs: Output, Step Through and Hints.

- **R9. One title bar and a one-third problem column (owner review, PROMPTS 17).**
  - Every learner workspace and the practice path start their title bar with the same controls, in the same order, size and position: **Home** · **Practice path** · **Basics | Combined** · **Choose problem ▾**.
  - A workspace opened directly (not from the practice path) shows Home only, followed by the problem title.
  - Home is a small button with a house icon.
  - The left column (problem, anatomy, rules) defaults to one third of the width, on the workspace and the practice path alike. A size the learner drags is still remembered and wins.

**Pending owner confirmation (R6):** opening Python rules is treated like reading Python documentation. It is not recorded as a task hint, does not count as code-revealing help, and does not change the attempt classification. Hints keep their existing evidence unchanged.

An earlier round that merged the plan into the left column and used light region tints was replaced by the above at the owner's request.

Unchanged: everything listed under "Unchanged" above. Sizes, theme and panel visibility are not recorded as learning events. "Printed so far" uses only stdout offsets captured by Python during the actual run; when they are absent, nothing is shown.
