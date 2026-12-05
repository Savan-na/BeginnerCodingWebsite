# Approved decision: one layout for Basics, Combined and Advanced

Date: 5 December 2026 (Australia/Brisbane).
- **Request:** the owner found the three kinds of problem page too different in their sections, controls and positions (PROMPTS 31 and 33).
- **Approval:** they approved the proposal and its three choices (PROMPTS 34).
- **Scope:** presentation only. No learning, evidence, completion or scaffold rule changes. [Decision 0008](0008-broader-curriculum-and-advanced-redesign.md) §4–§5 still applies.

## One structure for every problem page

| Place | Basics | Combined | Advanced |
|---|---|---|---|
| **Top bar** | Problem title and ✓ status, with progress and save status at the right | same | same |
| **Left: Problem** | Prompt and expected output | Prompt with phrase mapping | Prompt and examples |
| **Left: Think it through** | — | Problem Anatomy | How a person would solve it (order the sentences) |
| **Left: Python rules** | The problem's rules | same | same |
| **Right top: Plan** | Pseudocode | Start here, Logic, Pseudocode | Pseudocode, locked until the sentences are in order |
| **Plan bar buttons** | All bright · Hide plan | Focus on a step · All bright · Hide plan | All bright · Hide plan |
| **Right: Code bar** | Code · main.py · … menu (Reset code) | Code · main.py · … menu | Code · file tabs · … menu (Reset code) |
| **Under the editor, left** | Run · Stop, then status | Run · Stop · Step Through, then status | Run · Stop, then status |
| **Under the editor, right** | — | Hint · Next Step | Show reference answer, after one Run |
| **Right bottom: Results** | Tabs: Output · Check | Tabs: Output · Step Through · Hints | Tabs: Output · Test cases · Each pass |
| **Results bar, right** | Collapse ▾ | Collapse ▾ | Collapse ▾ |
| **After completing** | Next problem → | Next problem → | Next problem → |

Details:
- **Stop** is always shown, and greyed out when nothing is running, so no control moves.
- On Combined, the results × becomes **Collapse ▾**. The collapsed bar stays, so the learner can expand it again.
- Every results area appears with the first Run and can be resized from its top border.
- **Guided focus**, the same on every page:
  - Problem is always bright.
  - The learner then chooses Think it through (where it exists) → Python rules → Plan → Code.
  - Results come forward after Run.
- **All bright** is on every page and is remembered on this browser.
- **Kept different on purpose:**
  - Hint and Next Step only on Combined, because they need its authored step graph.
  - The reference answer only on Advanced (decision 0008 §3).
  - Step Through only on Combined. Advanced shows its real-trace pass table under Results → Each pass.

## Implementation notes

- **Shared parts.** `features/problem/workspace-parts.tsx` holds the shared parts: Plan region, All bright, the Code bar's ⋯ menu, results tabs, Collapse and Next problem. Basics and Advanced use `features/practice/results-dock.tsx`; Combined keeps its own results pane, with the same tabs and Collapse button.
- **Reset and Restore on Basics and Advanced.** They match Combined's wording, and each asks for confirmation first.
  - Restore puts back the exact code from before the reset. It is offered only while the code is still the untouched starter, so it never overwrites later edits.
  - Neither action records evidence or changes completion.
- **Tab marks.** Basics' Check tab and Advanced's Output and Test cases tabs show ✓ or ✗ once checked. These are marks, not scores.
- **Plan size.** On Basics and Advanced, the Plan takes at most a quarter of the code side. It gives way first when the learner makes the results taller, keeping its bar and a line or two.
- **Combined ✓ status.** Combined keeps its saved-attempt status in the top bar. It has no separate completed record to show as ✓ there; Next problem → appears once both checks pass on a workspace opened from the practice path.
- **Basics top bar.** "Practice path" is now a link on Basics too, because the problem title is the page heading.
