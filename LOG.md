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

## 2026-12-05 · Advanced tier: the five-step method (PROMPTS 20–21) — built, then replaced before commit by decision 0008 (next entry)

The owner approved the three additions and asked for the new method to sit in a third tier: Basics, Combined, Advanced.

- **Decision and spec.** Decision 0007 Amendment A (A1–A4) adds the Advanced tier, tempting wrong cards, Which line? and trace checkpoints. Spec §4.5, §5.5, §7.7, AC-31 and AC-32 updated. A5 records an engineering proposal for evidence in the first build, which awaits owner confirmation.
- **Navigation.** The switch is now Basics | Combined | Advanced at the same place on every page. Every picker also lists Advanced problems. On a workspace opened from the path, the title stays on one line so the bar never grows.
- **Content (`content/practice/advanced-problems.ts`, schema `content/schema/advanced.ts`).**
  - Problems: count scores of 7 or more, find the tallest, and the teacher's longest increasing run.
  - Transfer counterparts: rainy days, fastest lap, longest dry spell.
  - Each problem has hand cards, value cards, step cards with depth, tempting wrong cards with reasons, edge cases and checkpoints.
  - All verified in Python 3.14: missing `else` passes every edge case and fails only the main data (6 instead of 4); comparing only on a break passes the main data and fails only `[1, 2, 3, 4]`.
- **Pure logic.**
  - `lib/practice/arrange-check.ts`: a deterministic starting order, Check order with one finding at a time, and moving by keyboard or drop.
  - `lib/practice/five-step-check.ts`:
    - finds the given-data line and replaces only its value for edge cases;
    - builds the per-pass table from the real trace.
  - `judgeAdvanced`: main data, edge cases and the idea check are reported separately.
- **Page `/practice-path/advanced`.**
  - Left column: the problem, examples and the five step tabs:
    - ①②③ arrange;
    - ④ ticks and Which line? beside the editor, with a general sentence → Python table;
    - ⑤ pass table, checkpoints and edge cases.
  - Right: the editor, Run/Stop and results.
  - After completion: a short review of what each step gave, the two habits, and a link to the counterpart.
- **Tests.**
  - `tests/unit/advanced-practice.test.ts` (25), using real Python 3.14 traces in `tests/fixtures/advanced-traces.json`.
  - `tests/e2e/advanced-practice.spec.ts` (7). The navigation-position test now covers Advanced.
- **Checks:** type check, lint, content validation and the secret audit are clean; unit tests 1516/1516.

## 2026-12-05 · Decision 0008: broader curriculum, focused rules, Advanced redesign, guided focus (PROMPTS 22–24) — confirmed (PROMPTS 27), committed with the next entry

The owner asked for more topics in Basics and Combined, for only each problem's own Python rules to be shown, for a different Advanced design, and for step-by-step focus. Their answers chose:
- all four topic groups;
- the full workspace form for new Combined problems;
- marking a completion made after viewing the answer;
- test cases plus the pass table after Run.

- **Decision and spec.** Decision 0008 is new (§1–§4). Spec §4.1, §4.3, §4.5, §5.5, §7.7, §8.1, AC-32 and the V0.2 list are updated. AGENTS.md scope is updated. The five-step page from 0007 Amendment A is withdrawn.
- **15 new Python rules** in `content/python/syntax-rules.ts` (contentVersion 4):
  - `while`, nested loops;
  - text tools, slicing, f-strings;
  - `def`, parameters, `return`;
  - dictionaries, looping a dictionary, tuples, sets;
  - `try`/`except`, classes, `import`.

  Every example and every "Python says" message was produced by Python 3.14.
- **15 new Basics problems**, one per new rule, in 5 new groups. 34 in total. Every starter fails, every reference passes, and every "right output, wrong method" version passes the output check but fails the idea check (verified in Python and by the unit tests).
- **Focused Python rules.**
  - `content/python/problem-rules.ts` lists the rules for every Basics and workspace problem.
  - Advanced problems declare their own.
  - The panel shows only those rules.
- **Advanced, redesigned** (`features/practice/advanced-problem.tsx`):
  - The left column shows the problem, then "How a person would solve it" sentences to order, with Check order and Show the correct order. Pseudocode appears once the sentences are in order. Then the problem's Python rules.
  - The right column has one editor tab per file. Run executes the main data and every test case in the real worker, and shows a pass table.
  - Show reference answer appears after the first Run. It never edits code, and completion after viewing it is marked separately.
- **Six new Advanced problems:**
  - the most common word (function and dictionary);
  - a grade report (function returns);
  - a bank account (class);
  - a cart in two files;
  - a library in three files (class, dictionary, `try`/`except`);
  - a points table (function, dictionary, tuples).

  All are verified with the real harness.
- **Worker.**
  - Bounded support for up to four extra module files, loaded from memory for one run.
  - An error reports its file and line.
  - Only main.py is traced, and the pass table ignores lines inside called functions.
- **Guided focus** (`features/problem/guided-focus.ts`, decision 0008 §4) on Combined, Basics and Advanced:
  - The Problem area starts highlighted, and the next area shows a cue.
  - The code area shows "Click to start writing code" on hover.
  - The results area appears after Run and is highlighted.
- **Checks:** type check, lint, content validation and unit tests (1559) are clean. The full browser suite is running.
- **Not yet built:** Combined workspace problems for the new topics, in the full workspace form. They come next, one at a time, each with a step graph, five hint categories, Next Step recognition and tests.


## 2026-12-05 · One pseudocode format, a locked Advanced pseudocode area, collapsible results, guided focus refined (PROMPTS 25, 28–30) — confirmed (PROMPTS 27, 32), committed

The owner liked the Advanced pseudocode and asked for four changes. Recorded as decision 0008 §5. The specification is updated in §5.5, §7.7, §8.1 and §8.6.

1. **One pseudocode format** on Basics, Combined and Advanced: one action per line, `←` for keeping a value, and a line ending in `:` opens a block that is indented under it.
   - All 34 Basics problems now show pseudocode for the whole program (practice path contentVersion 3).
   - The 9 Combined plan lines are rewritten in this layout. They keep their ids and mappings, with a new optional `indent` field.
   - The spec §8.6 limit still holds: words, not Python syntax. Combined leaves the given values in the prompt.
   - Tests check that Basics pseudocode never repeats a line of a correct answer. They caught `try:` in one problem, which was reworded.
2. **Advanced pseudocode** sits in a small area at the foot of the left column, at most a quarter of its height. It stays blurred and locked until the sentences are in order or restored, then unlocks and is highlighted.
3. **Results under Run** (`features/practice/results-dock.tsx`) on Basics and Advanced:
   - Collapse ▾ / Expand ▴, and a draggable, keyboard-operable top border.
   - Combined already had a resizable results panel that closes and reopens.
4. **Guided focus:**
   - Problem is always highlighted, and the code area stays highlighted once chosen.
   - Click orders: Basics, rules → code; Combined, anatomy → rules → plan → code; Advanced, solve-it sentences → rules → pseudocode → code.
   - The rules are a pure function, `guidedState`, with unit tests.
   - Fixed during screenshot review: the editor takes focus when it loads, which had marked the code area as chosen. Focus now counts only when it follows the learner's own pointer or key press.
   - Also fixed: the code area and results now share height correctly, so dragging the border moves it by the full amount.
   - The owner asked to remove the blue frame (PROMPTS 28). A highlighted area is now simply fully bright, and the pseudocode unlock glow is removed too.
   - **All bright** (PROMPTS 29): a switch beside "Focus on a step" in the Combined workspace turns the dimming off. It is remembered on this browser. Focus on a step and All bright turn each other off.
   - Advanced pseudocode moved to the top of the code side, above the editor (PROMPTS 30). The left column scrolls as one again.
- **Checks:**
  - Type check, lint, content validation and unit tests (1588) are clean.
  - The full browser suite passed 325/325 before this round.
  - After this round's changes, the full suite (329 tests) reported one failure: an old test still expected the previous pseudocode wording. It has been updated.
  - **Not yet run:** the final browser re-run.
    - Every headless browser on this machine stopped drawing frames, even on a blank page.
    - It is an environment problem, not this site's code.
    - Eight old headless-browser processes could not be stopped.
  - The browser tests run again as soon as the environment recovers.

## 2026-12-05 · One layout for Basics, Combined and Advanced (decision 0010, PROMPTS 31–34) — confirmed (PROMPTS 37–38), committed with the next entry

The owner found the three kinds of problem page too different (PROMPTS 31, 33). They approved the proposal and its three choices (PROMPTS 34): the title in the top bar, results as tabs, and the shared name "Think it through". Recorded as decision 0010, and the specification is updated in §7.7 and §8.1. It is presentation only: no learning, evidence or completion rule changes.

- **Top bar.** The problem title and ✓ status are in the top bar on all three pages. On Basics, "Practice path" is now a link.
- **Left column**, the same bar and order everywhere: Problem, then Think it through (Combined: Problem Anatomy; Advanced: how a person would solve it), then Python rules.
- **Plan** at the top right on all three, with the same bar: [Focus on a step, Combined only] · All bright · Hide plan.
  - Basics pseudocode moved here from the left column.
  - The Advanced pseudocode area is now this Plan, still locked until the sentences are in order.
  - All bright is now on every page.
- **Code bar** "Code · main.py, or file tabs · ⋯".
  - Basics and Advanced gain the ⋯ menu with Reset code and Restore code from before reset, worded as on Combined.
  - Each action asks first. Restore is offered only while the code is the untouched starter, so it never overwrites later edits.
- **Run bar.** Stop is always shown and greyed out when nothing runs, Combined included.
- **Results tabs** on all three:
  - Basics: Output · Check;
  - Combined: Output · Step Through · Hints;
  - Advanced: Output · Test cases · Each pass.
  - Tabs show ✓/✗ marks once checked. **Collapse ▾** replaces Combined's ×, and the bar stays to expand again.
- **Next problem →** sits in the results bar after completing, on all three pages. On Combined it appears when both checks pass and the workspace was opened from the practice path.
- **Guided focus order**: Basics rules → plan → code; Advanced think it through → rules → plan → code; Combined unchanged.
- **Shared parts** in `features/problem/workspace-parts.tsx`.
- **Fixed during testing:**
  - The new Code bar made the code area taller than its old minimum, so on Advanced the results area could cover Run. The minimum is now 240 px.
  - The plan now gives way first when the results are made taller.
- **Not done:** Combined has no separate completion record to show as ✓ in its top bar; it keeps its saved-attempt status.
- **Checks:** type check, lint and unit tests are clean. The Practice path and Advanced browser specs pass, 23/23, including new tests for the shared layout. The full suite result is in the next entry.

## 2026-12-05 · Tidier export controls and a learning report (decision 0009, PROMPTS 26) — confirmed (PROMPTS 37–38), committed

The owner found the export button and area messy after exporting. They asked for a concise, visual learning report for review (PROMPTS 26), and approved the plan (PROMPTS 32). Recorded as decision 0009, and the specification is updated in §16.3.

- **Footer.** One **Report & data ▾** button opens a small panel with:
  - Download learning report;
  - Download raw data (JSON).
  - Status messages stay inside the panel, so the one-line footer no longer grows. Escape and a click outside close it.
- **Review record** `practice:review:v1`, in the same local store:
  - each run is recorded once its checks settle, on Basics, Combined and Advanced;
  - per problem it keeps the last three distinct mistakes, with a repeat count and the code that ran, and the latest working solution;
  - no timing; the untouched starter and undecided checks are not recorded;
  - the learner export includes it as kind `practice-review`, and local deletion clears it. It is not evidence.
- **The report**, a self-contained HTML file with no scripts that can be printed or saved as PDF:
  1. one bar per cause of mistakes;
  2. each mistake with Python's message, why it happened, and a line diff from the code that ran to the learner's working version, marking the line where Python stopped;
  3. the rules to revisit, beside the wrong form that tripped the learner;
  4. the pseudocode beside the learner's own working code.
  - Counts only, and no reference answers.
- **How causes are found.** A deterministic match of Python's exact message against the problem's own rules' "Not Python" forms, with no LLM (`lib/report/diagnose.ts`). When the cause is unclear, it claims nothing specific and shows the error type's general meaning.
- **Fixed after screenshot review:**
  - The footer panel had light text on a light background on the dark pages.
  - The why line squeezed a multi-line wrong form into one line, and its sentence used the rule example's names (`lives`) beside the learner's code (`stars`).
  - The why line now states the rule's idea. The wrong form and its own sentence are shown together under Rules to revisit.
  - Removed lines now come before added lines in the diff.
- **Checks:** type check, lint and unit tests are clean (17 report tests). A new browser test covers a mistake, its fix, the report and the raw export.
- **Full checks before commit (both entries):** type check, lint and content validation are clean. Unit tests: 1592 passed. The full browser suite on a fresh production build: 335 passed (19.5 min). The one earlier failure, the Stop button now always shown but disabled until a run, was a test expectation and is fixed.

## 2026-12-05 · Combined problems for every new topic (decision 0008 stage 5, PROMPTS 38) — confirmed (PROMPTS 39), committed

The owner asked for one Combined problem per new topic, starting with `while`, run automatically up to the homepage step (PROMPTS 38).

- **`while`: Weeks to reach a savings goal** (`/problem/weekly-savings-goal`).
  - Its own recogniser (`lib/step-engine/recognise-while.ts`) and planner (`lib/step-engine/plan-while.ts`).
  - Accepted: learner names, `<`/`<=` and their mirrors, `+=` or the long form, comments and CRLF.
  - Printing `4`, a `for` loop, printing the total, or printing inside the loop are judged "not yet".
- **A shared template engine for the other seven topics.**
  - Each step is one authored statement.
  - The learner's statements are matched token by token, with their own names, and must sit in the right block of their parent step.
  - Next Step writes one statement with the learner's names. Every candidate is reparsed and must advance exactly its step.
  - Unfamiliar valid code stays "uncertain", never "wrong".
  - Files: `content/families/template-workspaces.ts`, `content/families/topic-problems.ts`, `lib/step-engine/recognise-template.ts`, `lib/step-engine/plan-template.ts`.
- **The seven problems:**
  - List every T-shirt option (nested loops);
  - Make a name badge (strip, upper, f-string, slice);
  - A function for room areas (def, parameters, return);
  - Update library loans (dictionary keys, `items()` tuples);
  - Double the numbers safely (try / except ValueError in a loop);
  - A bank account class (`__init__`, `self`, a method);
  - Fence a square garden (`import math`).
- **Each problem has:** a page, its own Combined picker group, focused Python rules, a skill, a pattern and a context.
- **Registry:** 25 skills, 14 patterns, 16 contexts, 17 workspaces.
  - The session contract's bound on oriented skill ids rose from 17 to 64, because the registry outgrew it.
  - The non-loop topics use the registry topic `python_foundations`, because sessions allow at most three topics. Nothing learner-visible changes.
- **Found while checking.** Next Step's analysis is a separate generated bundle (`public/vendor/analysis/learner.js`). `npm run assets` or `npm run build` must regenerate it before Next Step knows a new problem.
- **Housekeeping.** Some edits had written doubled carriage returns. All changed files are back to their committed line endings.
- **Tests:**
  - `tests/unit/while-loops.test.ts` (18) and `tests/unit/topic-problems.test.ts` (93) cover recognition, alternative valid code, direct-print bypasses, step-by-step Next Step, CRLF and uncertainty.
  - The browser spec `tests/e2e/topic-workspaces.spec.ts` runs mappings, Hints, real Runs, the bypass and Next Step on all eight pages, plus the picker.
  - Type check, lint, content validation and 1702 unit tests are clean.
  - Production build is clean. The full browser suite on that build: 360 passed (18.1 min), 25 of them new.
- **Committed** after the owner's confirmation (PROMPTS 39).
