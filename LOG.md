# LOG

A dated record of what changed, why, and how it was checked. Newest entries are at the bottom. Owner instructions are recorded verbatim in [PROMPTS.md](PROMPTS.md). Product decisions are recorded in [docs/decisions/](docs/decisions/), and the authoritative behaviour is in [Product_Specification_v1.0.md](Product_Specification_v1.0.md).

Earlier history (October to December 2026) is in `git log`. Recent commits:
- `8193dc3` guest portfolio demo;
- `691b75d` CI;
- `7fa073b` workspace redesign.

---

## 2026-12-04 · Workspace redesign (decision 0006, D1–D7) — committed `7fa073b`

- **Request:** the owner reported that the workspace was confusing (PROMPTS 1–4).
- **Plan approved:** a one-screen three-column layout and plain-English results. Data controls moved to a separate page. Step Through became a slider. The plan shows "✓ in your code" only at high confidence (D4).
- **Checks:** full browser suite and unit tests.
- **Confirmation:** owner confirmed D1 and asked for a commit (PROMPTS 5).

## 2026-12-04 to 05 · Workspace refinements R1–R7 (decision 0006) — not yet committed

Owner reviews: PROMPTS 6–9.
- **R1:** each region has one short label. No nested boxes. Everything clickable shows a hover tint and a small "click" tip.
- **R2:** the results/help panel appears on the first Run, Step Through or Hint. It stays open, and a × closes it.
- **R3:** draggable dividers between regions, also adjustable with arrow keys, Home/End and double-click. Sizes are remembered on this browser.
  - New: `lib/presentation/panel-layout.ts`, `features/problem/panel-splitter.tsx`.
- **R4:** dark theme modelled on VS Code Dark Modern. Each region has its own accent colour.
- **R5:** layout.
  - The left column holds the problem.
  - The right column is split 1 : 2 : 1 into Plan (words → logic → code), Code, and the bottom panel.
  - Step Through shows real "Printed so far" output beside the variable values.
- **R6:** Python rules reference with 13 rules, in [content/python/syntax-rules.ts](content/python/syntax-rules.ts). Each rule has a plain sentence, a symbol form, correct Python with its real output, and look-alikes that are not Python (for example `int a = 0;`). Every example was verified with Python 3.
- **R7:** Output, Step Through and Help fit without scrolling.
- **Single-concept problems:** the draft is in [docs/design/single-concept-practice.md](docs/design/single-concept-practice.md).
- **Checks:** browser suite 310/311 passed. The one failure was fixed, and the fix passed in the follow-up run.

## 2026-12-05 · R8: problem column holds anatomy and rules — not yet committed

Owner review: PROMPTS 10 (items 1–3) and 12.
- Problem Anatomy replaces the TASK box and is always visible.
- "Plan for your code" was removed.
- Python rules moved into the problem column. Only the rule names show at first; choosing one opens its card, which scrolls into view.
- "Full task details" was removed because it repeated the anatomy. The anatomy still states the execution contract (fixed data, no input), as spec §12.5 requires.
- **Checks:**
  - The density test failed at 330 words. Fixed by collapsing the rules, which brought it to 247.
  - The updated tests pass.

## 2026-12-05 · Proposal and decision 0007: Practice path, Selection, five-step method

**Request:** PROMPTS 10 (item 4) and 11. The proposal is [docs/design/practice-path-proposal.md](docs/design/practice-path-proposal.md), written in Chinese.

**Findings that shaped it (all verified with Python 3):**
- The teacher's longest-run solution without `else` prints 6 instead of 4. It still passes all three edge cases, so step ⑤ must check both the main data and the edge cases.
- A maximum search that starts at 0 fails only on an all-negative list.

**Approval:** owner approved all of it (PROMPTS 13). The four open questions take the recommended answers:
- students tick step ④ themselves;
- edge cases replace only the given-data line;
- all 19 problems ship at once;
- the interface is in English.

**Updated:**
- spec §4.1, §4.2, §4.5, §5.5, §6.2, §7.6, §7.7, §12.5, §12.7, §22.2, AC-31/32 and the V0.2 list;
- [docs/decisions/0007-practice-path-and-selection.md](docs/decisions/0007-practice-path-and-selection.md);
- the scope lines in AGENTS.md.

## 2026-12-05 · Practice path, stages 1–3 (decision 0007) — not yet committed

**Content:**
- **Python rules:** 6 new rules (one for order, five for choices), 19 in total.
- **Practice path:** 19 single-concept problems, one per rule, ordered simple → complex.
  - Basics: order, variables, numbers, output and text, lists, loops, choices, notes.
  - Combined: the 9 existing workspace problems.
  - Content in [content/practice/practice-path.ts](content/practice/practice-path.ts), schema in [content/schema/practice.ts](content/schema/practice.ts).
- **Author-only fixtures:** reference answers and "bypass" fixtures live only in [tests/fixtures/practice-references.ts](tests/fixtures/practice-references.ts). Every starter, reference and bypass was run with Python 3.

**Logic (pure, no UI):**
- [lib/practice/concept-check.ts](lib/practice/concept-check.ts) checks authored structural requirements over the Tree-sitter tree, for example "`print("done")` is not inside the loop".
- [lib/practice/practice-policy.ts](lib/practice/practice-policy.ts):
  - Output and rule are judged separately, and completion needs both.
  - While the program errors, the rule check waits.
  - Completion never changes skill level.

**Storage:** [lib/persistence/practice-store.ts](lib/persistence/practice-store.ts) records only completed problem ids, in the same local store. Local deletion clears it, and the learner export includes it.

**Page:** `/practice-path` ([features/practice/](features/practice/), [app/practice.css](app/practice.css)).
- It opens on the first unfinished problem.
- A Basics / Combined switch.
- A "Choose problem ▾" list that closes after a choice or with Escape. Nothing is locked.
- No percentages, streaks or rankings.
- Entry links on the homepage ("Practise one rule at a time") and on the Quick Practice page.

**Checks:**
- type check and lint clean;
- content validation passes;
- unit tests 1490/1490;
- related browser tests 57 + 5 new practice-path tests, all passing.

Committed as `7f27be7` (planning docs) and `667f547` (features, LOG and PROMPTS).

## 2026-12-05 · Problem column colour hierarchy (PROMPTS 14, item 4) — confirmed (PROMPTS 16)

- **Section headings** (Problem Anatomy, Python rules) use the Problem accent, warm gold.
- **Anatomy rows** use the same role colours as the Logic boxes, so problem and plan read as one system:
  - Input: teal;
  - Process: blue;
  - Output: purple;
  - Constraints: grey.
  Each row has a matching thin bar on its left.
- **Body text** is soft grey, so the prompt is the brightest text.
- **Prompt:**
  - Same font size and colour as the rest of the column.
  - Mapped phrases keep the text colour, with a faint gold dotted underline.
  - Hover shows a light tint; selected shows a stronger tint and a solid underline.
  - Previously the phrases were large orange text and did not match.
- **Files:** `app/workspace.css`, and `data-field` on the anatomy rows in `features/problem/problem-workspace.tsx`.
- **Checks:** type check and lint clean. Learner UX, authored problem and accessibility browser tests pass (33/33).

## 2026-12-05 · Basics improvement plan (PROMPTS 15–16) — confirmed (PROMPTS 21), committed with the next entry

Build order 3 → 1 → 2:
1. **Combined opens its workspace directly.** A "← Practice path" link and a problem switcher appear in the workspace bar.
2. **Basics layout.** The problem and the full Python rules take the left ¼; code and results take the right ¾. The divider is adjustable.
3. **More detailed rule cards.** Each card adds "How Python reads it", one more example, and the real Python error messages for common mistakes.

**What was built:**

1. **Combined opens its workspace directly.**
   - On the practice path, Basics | Combined are now two links.
   - Combined opens the combined problem the learner opened last, or the first one.
   - A workspace opened with `?from=path` shows a bar with:
     - "← Practice path", which returns to the Basics problem the learner was on;
     - the same Basics | Combined switch;
     - "Choose problem ▾", to switch between combined problems.
   - The browser's back button also works.
   - A workspace opened directly shows no bar.
   - The last Basics and Combined problem are remembered on this browser as a navigation preference, like panel sizes, not learning data.
   - Files: `features/practice/practice-nav.tsx` and `practice-content.ts`; the bar is added to `features/problem/problem-workspace.tsx`.
2. **Basics layout.**
   - Left ¼: the problem, the expected output, then the full Python rules. The problem's own rule is marked and starts open.
   - Right ¾: the editor (about 55%), then Run/Stop, then "Your output" beside "Result".
   - The divider is draggable and keyboard-adjustable (new splitter kind `brief`). The page itself does not scroll.
   - The separate "See the rule" button is gone.
3. **More detailed rule cards (all 19 rules; shared by the practice path and the workspace).**
   - **How Python reads it:** 2–3 numbered steps.
   - **One more example:** a different situation with a one-line note and its output. It also introduces `//`, `%`, `**`, `range(start, stop)`, `[-1]`, `.append()`, `+` for joining text, and a branch inside a loop.
   - **Python says:** the exact message Python 3.14 shows for each of the 24 look-alikes, matching the site's runtime (Pyodide 3.14.2). `score == 0` is described honestly: no error, nothing stored.
   - All examples and messages were checked by running them with Python 3.14.

**Checks:**
- type check and lint clean;
- content validation passes;
- unit tests 1491/1491, including new rule-content tests;
- full browser suite: 316 passed, 2 failed in the first run. Both failures were tests matching the new rule chips by name; they now look inside the picker, and all 7 practice-path tests pass.

## 2026-12-05 · One title bar and a one-third left column (PROMPTS 17) — confirmed (PROMPTS 21), committed

- **Shared title bar.** A new `SiteNav` in `features/practice/practice-nav.tsx` renders, in one fixed order: Home (house icon, button style) · Practice path · Basics | Combined · Choose problem ▾.
  - The practice path and every workspace opened from it use it, so each control sits at the same pixel position. A new browser test checks this.
  - A workspace opened directly shows Home first, then a thin divider and the problem title.
  - All controls are 28px high. The old "← Home" and "← Practice path" text links are gone.
- **Left column.** Defaults to one third of the width on both the workspace (`--problem-w`) and the practice path (`--brief-w`). A dragged size is still remembered.
- **Recorded as decision 0006 R9.**
- **Checks:** type check, lint, content validation and unit tests clean; full browser suite 319/319 passed.
