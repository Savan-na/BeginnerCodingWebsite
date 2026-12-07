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

## 2026-12-05 · Plan: homepage redesign and a livelier Quick Practice (PROMPTS 39) — approved (PROMPTS 40)

The owner confirmed the topic problems (committed e53b6fe) and asked for a homepage redesign plan, plus a full rework of Start Quick Practice: more fun, and a fresh start on every click (PROMPTS 39).

Findings:

- **Start does not start fresh.** It opens an intro page, and **Start practice** then reopens the last unfinished practice. A first practice always uses the same fixed order.
- **The session page is hard to use.** Grey, low-contrast text, no page margins, dropdowns for answers, and plain feedback.
- **The pool is small.** Quick Practice draws on 20 short tasks about variables and loops only, plus workspaces. The new topics have no short tasks.
- **The homepage is out of date.** It is light while every practice page is dark. It shows neither Basics, Combined and Advanced nor the 12 topics. A large account and data panel repeats the footer.

The plan is in the reply to PROMPTS 39. Spec limits that apply:

- 10–15 tasks, at most three of one form, one workspace (§5.2, §7.3);
- no XP, stars, streaks, percentages or rankings (P9);
- the first session in a safe authored order (§7.5);
- at most two actions to a first interaction (§5.1).

The owner approved every recommendation (PROMPTS 40) and asked for the work in four stages, recorded in `docs/decisions/0011-quick-practice-and-homepage.md`. Specification §5.1, §5.2 and §7.5 are amended.

## 2026-12-05 · Decision 0011 stage 1: Start means a new practice, and the practice page looks right (PROMPTS 40) — awaiting the owner's review

- **Start opens a new practice.**
  - **Start Quick Practice** on the homepage goes straight to the first task of a new practice (`/session?new=1`). The intro page is gone; `/practice` now redirects there.
  - The first practice on a device keeps the safe authored order. Every later one gets a new seed (`lib/session/quick-options.ts`).
- **Continue.** An unfinished practice that has been worked on is kept. The homepage and the practice page show "Continue your last practice · task i of n" (`features/session/continue-practice.tsx`). An untouched practice is not offered.
- **New practice.** The practice page's top bar has **New practice ▾**. It opens the options and asks for confirmation (**Shuffle a new practice** or **Keep going**).
- **Adjust.** Beside Start, a small **Adjust** opens Topics (Mixed, Variables, Loops) and Tasks (10, 13, 15). The real session planner decides what can be offered. Options the pool cannot fill are disabled with the reason. For example, Loops opens after a first finished practice.
- **The practice page's look** (`app/session.css`).
  - It uses the same dark style as the problem pages: a sticky top bar and one big task card in a readable column with page margins.
  - Each card has a plain-words title, such as "Pick the right answer".
  - Answers are large choice buttons (a radio group, so the arrow keys work) instead of dropdowns. Check answer waits until every choice is made.
- **Tests:**
  - New `tests/unit/quick-options.test.ts` (5) covers the first-practice order, new seeds, length, the at-most-three-per-form limit, scope and the disabled reasons.
  - Browser tests now use the new Start flow and the choice buttons (shared helper `tests/e2e/choice.ts`).
  - Type check, lint, content validation and 1707 unit tests are clean. Production build is clean. The full browser suite: 360 passed (22.5 min).
- **Next:** stage 2, the fun parts (deal, trail, reveal, finish).

## 2026-12-05 · Decision 0011 stage 2: the fun parts (PROMPTS 40) — awaiting the owner's review

None of these is a score: no points, stars, streaks, percentages or rankings.

- **Stepping-stone trail** (`features/session/quick-trail.tsx`).
  - One stone per task, with its task-type icon, on a row tilted slightly back (2.5D).
  - Finished stones glow green and the current one rises.
  - A stone opens when every earlier task is finished, the session's own rule. Each stone has a spoken name, such as "Task 3 of 13: What will Python print?, finished".
- **The deal.** A new practice opens by dealing the stones face down and flipping them over (a short 3D flip), so the learner sees the mix of task types. There is no extra click.
- **Reveal.**
  - A right answer briefly lifts the card with a green glow.
  - A wrong answer now says **Not quite** (it said "Incorrect"). It shows the right answer and reasoning, then adds: "Change your answer and check again whenever you like. Trying again is never a penalty." There is no shake and no automatic move on.
- **Finish** ("Practice finished").
  - **Shuffle a new practice** keeps the same length and topics.
  - **What you can do now** shows the existing capability findings as cards.
  - **Your trail** lists every task with its plain title and what it practised. Each opens for review.
  - The recommended next step is now labelled **Start the recommended practice**.
- **Motion.** All motion is off when the system asks for reduced motion.
- **Tests:**
  - The browser journey now checks the finished trail and the Shuffle link, and saves a screenshot.
  - Texts updated in tests: "Not quite" and "Practice finished".
  - Lint and 1707 unit tests are clean. The affected browser specs passed: 49. The full browser suite: 360 passed (17.0 min).

## 2026-12-05 · Decision 0011 stage 3: the homepage (PROMPTS 40) — awaiting the owner's review

- **Dark, like the practice pages** (`app/page.tsx`, `app/home.css`). A simple top bar has the site name and links to Quick Practice, Practice path, Topics and How help works.
- **Hero.** The welcome sentence, **Start Quick Practice** with **Adjust**, a **Practice path** button, and the Read → Arrange → Run → Understand demo restyled dark.
- **Continue strip** (`features/homepage/continue-strip.tsx`). It appears only when there is saved work: the last unfinished Quick Practice, and the last Basics and Combined problems opened on this browser.
- **Four ways to practise:**
  - Quick Practice, Basics (34), Combined (17) and Advanced (6). The counts come from the content.
  - Each card has a small preview: the three existing labelled examples, and Advanced problem titles.
- **Topic map.**
  - It has every Basics topic group in learning order. There are 13 (Sequence … Notes), not twelve as first planned; decision 0011 is corrected to say so.
  - Each tile opens that topic's first Basics problem through the new `/practice-path?problem=<id>`. There are no percentages.
- **How help works.** Four cards: Hint never changes code; Next Step adds one step and is recorded as help; the learning report; your pace ("Not quite", no timer, no score).
- **The large account and data panel left the homepage.** The compact footer (**Report & data**, **Your data**) remains, and the full panel stays on `/data`. After deleting learning data or a linked account, the site now opens `/data` instead of the homepage, so the confirmation notice is still shown.
- **Motion.** The cards lift slightly on hover and the hero text rises in. Both are off under reduced motion.
- **Tests:**
  - Browser specs were updated for the new homepage and the `/data` panel.
  - A new browser test checks that a topic tile opens the right Basics problem and that the continue strip appears only with saved work.
  - Type check, lint, content validation and 1707 unit tests are clean. Production build is clean. The affected browser specs passed.

## 2026-12-05 · Homepage redesigned as a learning road (PROMPTS 42) — awaiting the owner's review

The owner rejected the stage 3 homepage (PROMPTS 42): it read as a generic AI template, with too much text, an advertising tone, little motion and an unclear main idea. Asked to choose, the owner picked the **learning road** direction. Decision 0011 §3 and specification §5.1 are revised to match.

- **Hero.**
  - One sentence and **Start Quick Practice** with Adjust.
  - Beside it, a **five-step loop** (Read → Plan → Code → Run → Understand) flips one tiny example card through the steps (`features/homepage/step-loop.tsx`). The same colours mark the same idea in every step. It pauses on pointer or choice, and does not auto-advance under reduced motion.
- **The learning road** (`features/homepage/roadmap.tsx`).
  - One winding, slightly tilted path: Quick Practice → the 13 Basics topics → Combined → Advanced. The path draws itself, stops rise in turn, and a light travels along it.
  - Pointing at a stop shows its first problems. Each stop opens its place.
  - Finished topics glow and the next topic is ringed. There are no percentages.
  - On phones the road becomes a vertical trail.
- **Top bar.** The site name, Continue links (only with saved work) and Practice path.
- **Removed** (git history keeps them):
  - the old interactive demo: `features/homepage/interactive-programming-explainer.tsx` and its parts, `lib/homepage/demo.ts`, `tests/unit/homepage-demo.test.ts` and `tests/e2e/interactive-homepage.spec.ts`;
  - the example previews;
  - the four practice cards, the help section and the topic grid;
  - their CSS.
- **Tests.** Browser specs now check the loop's five steps, the sixteen road stops, that a road stop opens the right Basics problem, and the Practice path link.

## 2026-12-05 · Homepage rebuilt around a playable mini workspace (PROMPTS 44) — awaiting the owner's review

The owner's feedback on the learning-road version (PROMPTS 44):

1. Adjust overlapped the page.
2. Tilted shapes look odd, on the homepage and elsewhere.
3. Adjust belongs inside Quick Practice.
4. The page still lacked fun, interaction and polish.
5. The step loop was too thin to show how the method helps beginners and advanced students.

Asked to choose, the owner picked "both": a playable mini workspace plus a three-stage scroll explanation. Decision 0011 §3 and specification §5.1–5.2 are updated.

- **Points 1 and 3.** The homepage no longer has Adjust. Length and topics are chosen inside Quick Practice under **New practice ▾**. The unused homepage `QuickStart` component and its CSS are removed.
- **Point 2.** There are no tilted shapes: the homepage road is flat and the Quick Practice trail is flat. Only the short flip of the deal remains.
- **Points 4 and 5: the mini workspace** (`features/homepage/mini-workspace.tsx`, data in `lib/homepage/showcase.ts`).
  - Problem, Plan and Code panes, with a Beginner / Advanced switch. Advanced is a function totalling dictionary values.
  - Choosing a phrase, plan line or code line lights all three.
  - Hint teaches and shows "code unchanged".
  - Next Step adds one line and says why. The `for` line arrives with a `pass` body, so every stage is valid Python.
  - **Run uses real Python** (the existing worker, loaded on first Run). A slider replays each recorded step with values and output, ending on the printed result.
  - Nothing is saved or recorded.
- **Three stages** (`features/homepage/stage-tour.tsx`).
  - Basics, Combined and Advanced, each with who it is for, two concrete points and a link.
  - A sticky picture follows the stage on wide screens; on narrow screens each stage has its own picture.
  - The Basics picture uses the real "Store a value" rule and its real "Not Python" forms.
- **The road** stays below as "Every topic, in order", flat.
- **Removed:** the five-step loop (`features/homepage/step-loop.tsx`).
- **Tests:**
  - New `tests/unit/homepage-showcase.test.ts` (4) covers the mappings, Hint coverage, the `pass` placeholder, replay frames and the import boundary.
  - New `tests/e2e/homepage.spec.ts` (2) covers linked highlighting, Hint not changing code, Next Step adding one line, and real Runs printing 9 and 8.
  - Homepage specs are updated.
  - Type check, lint, content validation and 1692 unit tests are clean. Production build is clean. The homepage-related browser specs passed: 24.

## 2026-12-05 · Homepage: Quick Start box, staged-training carousel and feature demos (PROMPTS 46–48) — awaiting the owner's review

The owner kept the idea of the three stages but changed the page (PROMPTS 46–47):
- no playable mini workspace;
- a Quick Start box with a smaller picture of the practice page, opening Quick Practice;
- a "staged training" box whose Basics, Combined and Advanced pictures can be swiped;
- below them, each stage's features as short demos with a pretend mouse pointer, the stage name staying at the top.

Asked to choose (PROMPTS 48), the owner picked "two boxes + feature demos + road" and demos that play once, in English. Decision 0011 §3 and specification §5.1 are updated.

- **Quick Start** (`app/page.tsx`).
  - The h1, one line about length and **Start Quick Practice** sit on the left; a picture of the real Quick Practice page sits on the right.
  - The Start link is stretched over the box, so a click anywhere in it starts a new practice.
- **Staged training** (`features/homepage/stage-carousel.tsx`).
  - Three real screenshots in a scroll-snap track: swipe, arrows, stage buttons, or ← and →.
  - Each slide is a link to `/practice-path`, `/problem/add-two-numbers?from=path` or `/practice-path/advanced`.
- **Screenshots.** `scripts/capture-home-shots.mjs` takes them from a fresh guest browser into `public/home/` (quick, basics, combined, advanced). Retake them when those pages change.
- **Feature demos** (`features/homepage/feature-demos.tsx`, player in `features/homepage/demo-player.tsx`).
  - Nine demos, three per stage. The stage header is sticky inside its stage, so the next stage's header pushes it away.
  - Each demo is a list of timed beats; the pointer moves to the element named by `data-at` and can click.
  - A demo plays once at half visibility, pauses off screen and has Replay. Reduced motion shows the final picture with ①②③ markers and no pointer.
  - The demo text reuses real content: the "Order of calculation" and "Store a value" rules with Python's real messages, and the add-two-numbers problem and plan.
  - The demos import no runtime, persistence or learning policy.
- **Removed:** the mini workspace, `lib/homepage/showcase.ts`, the three-stage tour and their tests and CSS.
- **Fixed:** the homepage top bar is now really sticky. A more specific practice-page rule had made it scroll away.
- **Numbering.** PROMPTS.md now numbers the tilted-road feedback as 44, not 43. Earlier references in LOG.md, decision 0011 and `app/session.css` are corrected.
- **Tests:**
  - New `tests/unit/homepage-demos.test.ts` (5) checks that:
    - every pointer target exists at its beat;
    - every final picture shows its result and markers;
    - Hint keeps the code and Next Step adds one line;
    - the demos import no runtime, storage or policy.
  - `tests/e2e/homepage.spec.ts` (4) is rewritten to cover:
    - the whole box opening Quick Practice;
    - paging the carousel and opening a slide;
    - a demo playing to its result and replaying;
    - reduced motion.
  - The landing and `/data` specs are updated.
  - Type check, lint, content validation and 1693 unit tests are clean. The production build is clean. The homepage-related browser specs passed: 26.
- **Follow-up (PROMPTS 49–50).** The owner asked for Staged training to use a button like Quick Start.
  - The box now has the same layout as Quick Start: kicker, heading, stage buttons, one line and a main **Open <stage>** button on the left, and the swipeable pictures with arrows and dots on the right.
  - The caption over the pictures is removed.
  - The carousel browser test now opens the stage through the main button.
- **Follow-up (PROMPTS 51).** The owner asked for "Every topic, in order" to be more fun (`features/homepage/roadmap.tsx`).
  - Each topic's stone shows a small piece of Python for its topic (`1→2`, `x =`, `+ *`, `print`, `[ ]`, `for`, `if`, `while`, `.up`, `def`, `{ }`, `try`, `#`), with its number in a corner badge.
  - On wide screens the road draws itself as the page scrolls. A glowing traveller follows the drawn end. Stops not reached yet are small and faded, and pop up when reached. The road is complete by the end of the page.
  - The hover card adds one example line of Python above the first problems.
  - With reduced motion, or on phones, the whole road shows at once with no traveller.
  - The old looping dot and the timed road animation are removed.
  - Finished and next marks are unchanged. There are no percentages.
- **Follow-up (PROMPTS 52).** The owner asked for some practical information on the road. It uses only facts the site already has:
  - **Above the road:**
    - the counts: 13 Basics topics, 34 Basics problems, 17 Combined, 6 Advanced;
    - a legend: finished on this device, next, and "Nothing is locked: start at any stop.";
    - a link to the next topic, or "Start with Quick Practice" before any progress.
  - **Under each stop**, its size ("3 problems"; Quick Practice "13 tasks · about 10 min"). After progress, Basics topics and Advanced show "1 of 3 done" or "✓ all 3 done". Combined shows only its size, because its completion is not in the simple practice record.
  - **The hover card** starts with the stop's name and size.
  - On phones the stones have one width so the labels line up.
  - **Tests:**
    - a new homepage browser test checks the counts, the legend, the absence of %, the next link and a stop's size and code mark;
    - the 8 browser specs that open the homepage passed (56 tests) on a fresh production build;
    - type check, lint and 1693 unit tests are clean;
    - the full browser suite passed (356) on the build before these road changes.

## 2026-12-05 · Portfolio demo deployment, decision 0005 (PROMPTS 53–54) — in progress

The owner started the portfolio-demo deployment (PROMPTS 53). Asked to choose (PROMPTS 54), the owner:
- approved committing all of decision 0011 and pushing `release/v0.1-readiness` to the private repository;
- will import the repository on the Vercel website;
- keeps Vercel's login protection on the preview, with an automation bypass key for the tests.

- **Committed and pushed.** Commit `83cfcd5` holds decision 0011 stages 1–3 and the homepage. The client/source/worker secret audit passed first. `main` is unchanged.
- **Data statements reviewed** in the source, for the guest-only setup with Supabase unset:
  - With cloud saving unconfigured, the page says "Saved on this device." and "Learning continues on this device. Cloud saving is unavailable."
  - Source snapshots are taken at Run and Debug, not per keystroke.
  - The export schema refuses traces and credentials.
  - There are no analytics and no requests to outside servers.
  - "About 10 minutes" matches specification §5.1, where ten minutes is a design target.
  - "Nothing is locked" matches the Basics and Advanced pages.
  - The live preview still has to be checked.
- **Smoke configuration.** `playwright.smoke.config.ts` can read `SMOKE_BASE_URL` and `VERCEL_AUTOMATION_BYPASS_SECRET` from the git-ignored `.env.smoke.local`. It sends the secret only as Vercel's bypass header (with the bypass cookie, so worker and Wasm requests pass too) and turns traces off. `docs/demo-deployment.md` is updated to match.
- **Local smoke** on the production build (Chromium) passed: editor ready in 0.5 s, first Run in 1.9 s, Stop and replay working.
- **Vercel.** The owner imported the repository (Hobby plan, no environment variables), which first deployed the older `main` to production. Pushing `d13f7b1` created the protected preview of `release/v0.1-readiness`. The owner added a Protection Bypass for Automation secret to `.env.smoke.local`; it was never shown in chat or logs.
- **Deployed smoke passed in all five browsers:** Chromium, Chrome, Edge, Firefox and WebKit.
- **Guest path, export, deletion and the visible data statements were checked on the preview.** They match the guest-only setup.
- Times and open points are recorded in `docs/release-readiness.md`:
  - Vercel's preview toolbar script is blocked by our CSP, which logs console errors;
  - the export names local upload-queue records `cloudRecords` and reported 2 local conflicts;
  - the public production domain still serves the old `main`.
- **Owner decisions (PROMPTS 59–60):**
  - the Vercel toolbar is off for pre-production and production;
  - merge `release/v0.1-readiness` into `main`, so the public production domain serves the new homepage.
  `main` is fast-forwarded with no merge commit and pushed. Decision 0005 has a dated update.
- **Production check** of `21a9fb6` on `https://beginner-coding-website.vercel.app`:
  - the new homepage went live about 70 s after the push;
  - the deployed smoke passed in all five browsers;
  - the main pages logged no console errors and contacted no outside origin.

## 2026-12-06 · Decision 0011 stage 4: short tasks for the eight broader topics (PROMPTS 61)

The owner asked, in order:
1. stage 4;
2. the small open points;
3. putting the URL into the portfolio;
4. the official V0.1.

This entry covers step 1.

**New content: 20 short tasks**, 2 or 3 per topic, in `content/interactions/broader-topics.ts`. The pool grows from 20 to 40.
- Every fixture's output was checked in real Python before its answer was written.
- Text answers are always one of the offered choices.
- Every topic has one Quick Select, Sequence or Keyword Mapping task. The planner needs it before a topic's Combined problem can be the practice's workspace.
- Display copy is added in `lib/presentation/micro-copy.ts`.

**Scopes** (`lib/session/quick-options.ts`). Six of the topics share `python_foundations`: text, functions, dictionaries, try/except, classes and modules. Their 15 tasks and 6 Combined problems are excluded by ID from the Variables and Loops scopes. While and nested loops belong to Loops. Mixed has everything.

**Check over 200 seeds:**
- Mixed reaches all 20 new tasks and all 8 new Combined problems.
- After a first practice, a 13-task Mixed practice includes at least one new task in 173 of 200 seeds.
- Variables is unchanged.
- The very first practice is unchanged.

**Docs.** The inventory section was generated from the content. Also updated: a dated update in decision 0011 §4 and one sentence in specification §5.1.

**Tests:**
- new unit test `tests/unit/broader-topic-micros.test.ts`;
- new E2E `tests/e2e/broader-topic-micros.spec.ts`, which runs every task by keyboard and compares real Pyodide output with the answers;
- updated micro counts;
- the narrow-pool shortage test now excludes the broader IDs.

**Line endings.** Python on Windows had written CRLF into LF files. They were put back before review.

**Results:** typecheck, lint, `validate:content` and all 1719 unit tests pass, the build passes, and the 21 new E2E tests pass (Chromium).

## 2026-12-06 · Small open points from the deployment check (step 2 of PROMPTS 61)

**False "version conflicts" in the export: fixed.**
- The cause: `features/session/continuity.ts` queued every meaningful session change for a future cloud upload *before* the local save raised the revision. Two different versions of one session therefore shared revision 1, and the queue blocked the record. Every later version was then appended to the conflict list, sometimes twice.
- Reproduced on the dev server: start Quick Practice, answer one task, reload, export. That gave 3 conflicts.
- Fix:
  - A saved session is queued only after its local save, with the saved revision.
  - Linking attempts to the session still uses its newest state at once (`cloudSessionLinked`), so attempts never lose their session ID.
  - A visit-only session gives each meaningful change its own revision.
  - A blocked queue item keeps one copy of each later version.
- The same reproduction now exports with 0 conflicts.
- Test: `tests/unit/session-cloud-capture.test.ts` (3 tests). Two of them fail on the old code.

**`cloudRecords` keeps its name.** The export format is versioned. The architecture note already says this collection includes records still queued on this device, and `scope.cloud` says whether a cloud was included.

**Keyboard pass, automated against production.**
- Homepage, practice path, Advanced, Quick Practice, a workspace and `/data` all have one `h1`, named landmarks, no unnamed controls and no images without `alt`, and every Tab stop showed a focus ring.
- Fixes:
  1. **Code editor.** Monaco keeps Tab for indentation, and the only way out (Ctrl+M) was invisible. Esc then Tab or Shift+Tab now leaves the editor; the next other key makes Tab indent again. A hint shows only while the editor has focus, and the editor's accessible name includes it.
  2. **Homepage carousel.** Its scroller was an unnamed Tab stop and now has `tabIndex=-1`. The stage buttons and arrows move it.
  3. **Quick Practice** now has its own page title.
  4. **Typing on the practice pages (a real bug on the live site).** Basics, Combined and Advanced passed the live code to the editor as its starting text, so every keystroke rebuilt Monaco and focus fell to the page. On production, typing "x", a short pause, then "y" left only "x". The editor now receives its starting text only when the code is replaced or the file tab changes (`single-concept-problem.tsx`, `advanced-problem.tsx`). The code-workspace page passes a fixed value and was not affected.
- **Homepage carousel race (seen as a flaky test: 1 in 8 runs).** While a button-driven smooth scroll was still under way, its passing positions set the shown stage back, so "Open Combined" could briefly open Basics. Scroll positions are now ignored until a button or key scroll reaches its stage. The test passed 20 of 20 repeats.
- The production build makes one session per Start. Two sessions 17 ms apart appeared only on the dev server, from React's development double effects.
- Test: `tests/e2e/keyboard-access.spec.ts`.

**Screen-reader pass (owner, about 15 minutes, not automatable).** Use NVDA (free) with Chrome or Edge on Windows:
- Homepage: the headings list (NVDA+F7) shows one h1 and the stage and feature headings; the Start Quick Practice link is announced.
- Quick Practice: answer one task by keyboard only; Check answer and the feedback ("Correct" / "Not quite" and why) are read out.
- Workspace: the editor is announced as "Python source" with the Tab hint; type code; Esc, Tab to Run, Enter; the output is announced.
- `/data`: Export and Delete are reachable and the confirmations are read.

**Results for steps 1 and 2 together:** typecheck, lint, `validate:content`, the client secret audit, all 1722 unit tests, the production build and the full browser suite (383 tests, Chromium) pass. Nothing is committed yet; the owner is asked first.

**Published (PROMPTS 62).** The owner approved committing and pushing. `8094214` is on `release/v0.1-readiness` and on `main`, fast-forward with no merge commit. Production served it after about 90 s. The deployed smoke passed in Chromium, Chrome, Edge, Firefox and WebKit. On the live practice page, typing "x", a pause, then "y" now keeps both, and Esc then Tab moves to Run.

## 2026-12-06 · Portfolio entry (step 3, PROMPTS 63)

- `docs/portfolio/README.md` has the portfolio text in English and Chinese, each as one line, a short version and a longer version. It says plainly that the code was written with Claude Code under the owner's direction.
- Five screenshots of the live site (1440 × 900) are in `docs/portfolio/`. `scripts/capture-portfolio-shots.mjs` retakes them.
- The owner adds the link to their own portfolio.

## 2026-12-06 · Step 4 preparation: everything that needs no owner action (PROMPTS 65)

The owner asked me to finish everything I can do alone, then send them their own steps.

- **CI.** The GitHub workflow `.github/workflows/ci.yml` already ran typecheck, lint, content validation, unit tests, build, the secret audit, all browser tests and a three-browser smoke. Its recent failures on `main` and on the PR were the homepage carousel race fixed in `8094214`.
- **AC-22 coverage.** "I need more structure" had no browser test. There are now two:
  - `e2e/keyboard-access.spec.ts`: by keyboard, at the default level, code untouched;
  - `e2e/learning-summary.spec.ts`: in a rematch; the attempt still counts as Independent afterwards.
  The policy for every level is already covered in `unit/learning-evidence.test.ts`.
- **New documents:**
  - `docs/acceptance-evidence.md`: the AC-01 to AC-32 evidence table. Open items: AC-10 (owner review of the zone presentation), hosted AC-25 and AC-26, the human pass for AC-27, and AC-30.
  - `docs/privacy-notice-draft.md`: Version A for the guest-only site and Version B for cloud saving, with placeholders for the operator details.
  - `docs/supabase-setup-owner-guide.md`: project in Sydney, the four migrations in order, anonymous and email sign-in, URLs, keys into Vercel without ever sharing the secret key, then my hosted checks.
  - `docs/novice-observation-kit.md`: who to ask, consent, a script, a record sheet and how to read the result.
- **UQcloud zone (PROMPTS 64), answer recorded.** The EAIT guide allows zones for work or study purposes. A zone shuts down when the UQ account becomes inactive, for example at graduation, and is deleted 30 days later. It is a self-managed server. So the site stays on Vercel and cloud saving would use Supabase.
- `npm audit`: 0 vulnerabilities.

## 2026-12-06 · Owner answers (PROMPTS 68) and AC-10 visual code zones

**The owner's answers:**
- **Cloud saving: yes.** The owner first wanted to test on a UQcloud zone. The code needs Supabase's sign-in, row-level security and database functions, which a 1 GB zone cannot run without self-hosting Supabase or rewriting the backend. I recommended a free Supabase test project as the test step instead; waiting for the owner to confirm.
- **AC-10: delegated to me.** I chose inline role labels at the end of each recognised line (IDE inlay-hint style). Recorded in [decision 0012](docs/decisions/0012-visual-code-zones.md) and as a note in specification §8.7.
- **Feedback: a Google Form.** Waiting for the owner to create it and send the link; then I add a Feedback link and mention it in the privacy notice.
- **NVDA:** the downloaded installer, `nvda_2026.3.2.exe` (about 68 MB), is the right file.
- **Privacy notice:** the owner filled in the operator name and contact email. The email reads `savannah/gong@student.uq.edu.au`; the `/` looks like a typo. I asked the owner to check it.

**AC-10 implementation:**
- `lib/presentation/code-zones.ts`: a pure function turns high-confidence recognised steps into line labels. It shows nothing when the code is stale, syntax-broken, unsupported or ambiguous. It shows only the role when one mapping covers several plan items. Labels appear at Guided and Supported only.
- `features/code-editor/python-editor.tsx`: Monaco injected-text decorations (`showIfCollapsed` is required for the labels to render). Labels clear on any edit and are redrawn once recognition matches the source. The cursor skips over them.
- `features/problem/problem-workspace.tsx`, `features/code-editor/code-workspace.tsx`: wiring. `app/globals.css`: muted label with a colour for each role.
- **Tests:** `unit/code-zones.test.ts` (5) and `e2e/code-zones.spec.ts` (2).
- **Checks:**
  - typecheck and lint clean;
  - 1,727 unit tests passed;
  - production build passed;
  - 65 browser tests passed (code zones, Next Step, authored problem, keyboard access, edit application, assessment, Practice path, Advanced).
- `docs/acceptance-evidence.md`: AC-10 is now Met.
- PROMPTS: the regeneration script had been removed from the temporary folder, so entry 68 was appended directly from the conversation record.

## 2026-12-06 · Feedback link, Supabase test project, commit and push (PROMPTS 69–70)

- **NVDA (PROMPTS 69).** The owner asked why they need a screen reader. I explained that it is a test of AC-27 for blind learners. The options are Windows Narrator (built in), asking UQ Student Accessibility or a screen-reader user, or a documented temporary exception (not recommended). Waiting for the owner's choice.
- **Supabase:** the owner agreed to a free test project first. In `docs/supabase-setup-owner-guide.md` the name is now `beginner-python-test`.
- **Feedback link.** Every page footer, and the Your data page, links to the owner's Google Form:
  - the URL is in `lib/presentation/site-links.ts`;
  - the link opens in a new tab with `rel="noopener noreferrer"`;
  - screen readers hear "(opens a Google Form in a new tab)";
  - the site sends nothing to the form.
- **Privacy notice draft:**
  - contact email corrected to `savannah.gong@student.uq.edu.au`;
  - new section "Feedback form" (optional, sent to Google, no personal details or code).
- **Tests:** `e2e/feedback-link.spec.ts` covers the homepage, a problem page and Your data.
- **Checks:** typecheck, lint, content validation, 1,727 unit tests and the build all passed; full browser suite 168 passed, 1 failed. The failure is in `e2e/learning-summary.spec.ts` and is intermittent: run alone, a different test in that file failed once in two rounds. It also fails without this change (with the change stashed and the site rebuilt: 7 passed, 1 failed in three rounds). So it is an existing flaky test, not caused by this work; to be investigated separately.
- The owner asked to commit and push. Pushing `main` publishes the code zones and the Feedback link.
- **Pushed** 13c06fb to `release/v0.1-readiness` and fast-forwarded `main` (which also brought 9b6204b and f2d5982). Production checks on Vercel:
  - the release smoke test passed in all 5 browsers;
  - `e2e/code-zones.spec.ts` and `e2e/feedback-link.spec.ts` passed against the live site.

## 2026-12-06 · Quick Practice: Warm-up, varied interactions, challenge program (PROMPTS 71–73, decision 0013)

- **Request (PROMPTS 71):** Quick Practice is dull, and the page has too many bordered buttons.
- **Owner decisions (PROMPTS 72–73):**
  - a Warm-up round, then varied interactions;
  - no coding task inside Quick Practice;
  - the finish page recommends a real program, which still records evidence;
  - the visual clean-up as proposed.
- **Recorded in** [decision 0013](docs/decisions/0013-quick-practice-rhythm.md). Specification §5, §7.2 and §7.3 item 4 are amended, and decision 0011 notes that its §2 is superseded.
- **Session policy v2 (`session-orchestration-v2`):**
  - Task 1 is a Warm-up of five one-tap questions, drawn by seed from 32 authored questions (`content/interactions/warm-up.ts`). The questions are filtered by topic and by what the learner has been introduced to, so a first practice uses beginner-safe questions only.
  - Warm-up answers are kept but create no skill evidence.
  - The other tasks are short tasks and Code Arrange.
  - The planner picks one eligible Problem Workspace as the practice's *challenge*. It is not a task. The finish page offers it as "Write a real program". Finishing it records workspace evidence under the practice and returns to the finish page.
  - Saved v1 practices still open as before.
- **Interactions:** `features/interactions/quick-task.tsx` and `lib/presentation/quick-task-shape.ts`. Each task shape has its own interaction:
  - tap to answer;
  - sort cards into groups;
  - click the line or fragment in the code (Bug Hunt);
  - change the value in the code, which runs for real (Manipulation);
  - type the output in a console line (Prediction);
  - move cards up and down, or drag them (Sequence).
  Evaluation and evidence rules are unchanged.
- **Look:**
  - borderless choices;
  - one heading per task;
  - a thin progress bar with "Task 5 of 13";
  - text buttons for secondary actions (`app/session.css`).
- **Cloud:** new migration `supabase/migrations/202612060001_quick_practice_v2.sql` accepts v1 and v2 practice records. **The owner must run it on the test Supabase project** (owner guide, step 2, migration 5 of 5).
- **Bug found by the tests and fixed:** after a reload, a finished Warm-up lost the last question's feedback. The component read the last draft (4 answers) instead of the submitted 5.
- **Tests:**
  - new `unit/quick-practice-v2.test.ts` (8);
  - new `e2e/quick-practice-v2.spec.ts` covers each interaction shape: wrong answer, retry, then right. It also checks that every Warm-up answer claiming program output matches real Python (AC-28).
  - Rewritten for v2: `unit/session.test.ts` and `e2e/session.spec.ts`. Updated: `unit/learning-evidence.test.ts`, the cloud unit tests and `e2e/learning-summary.spec.ts` (rematch through the challenge). Also updated: the cloud, homepage, presentation and practice-clarity browser tests.
  - Shared helpers: `tests/unit/warm-up-fixture.ts` and `tests/e2e/quick-answer.ts`.
- **Test environment note:** `.env.local` now holds the test Supabase project's URL and publishable key. The browser tests assume cloud saving is off, so the test build is made with those two values blanked (`NEXT_PUBLIC_SUPABASE_URL= NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY= npm run build`). The production build output was checked and does not contain the project address.
- **Checks:** typecheck and lint clean; content validation passed (32 Warm-up questions); 1,739 unit tests passed; production build passed; the secret audit passed. **The full browser suite passed: 397 of 397**, run against the build with the cloud values blanked.
- Not committed or pushed. Waiting for the owner to look at it and say so.

## 2026-12-06 · Open items on the homepage, full re-check (PROMPTS 74, decision 0016)

- **Owner instructions (PROMPTS 74):**
  - The owner's screen-reader check found no major problems. The full test moves to the next phase.
  - Hosted testing moves to the next phase.
  - The legal check will be done later. This is recorded explicitly in decision 0016, `docs/open-items.md` and `docs/acceptance-evidence.md`.
  - Show all unfinished work at the bottom of the homepage, in English.
  - Re-check the homepage and the whole project, then give a link to the latest homepage before commit and push.
- **Built:**
  - `lib/presentation/open-items.ts`: the single list.
  - `features/homepage/open-items.tsx`: the "Not finished yet" section, the last section of the homepage.
  - `app/home.css`: its styles.
  - `docs/open-items.md`: the detail, with who acts on each item.
  - `docs/decisions/0016-open-items-on-homepage.md`: the decision.
  - New test in `e2e/homepage.spec.ts`.
- **Found in the working tree:** another agent (commits signed "Codex": 2951b6c and 190e1a0, Supabase email handling, already pushed to the release branch) left uncommitted work for decisions 0014 (chevron controls) and 0015 (Quick Practice mini scene). I did not change it. The next commit would include it, so the owner is told before committing.
- **Full re-check (all in English):**
  - typecheck and lint clean;
  - content validation passed;
  - secret audit passed (314 files);
  - 1,741 unit tests passed;
  - production build passed, with the cloud values blanked;
  - **full browser suite 402 of 402 passed**, including the new open-items test and the other agent's mini-scene tests.
- **Preview:** the latest build is served on this computer at http://localhost:3000 for the owner to review. Nothing is committed or pushed yet.

## 2026-12-07 · Quick Practice student-trial changes, homepage refinement and production sync

- **Owner requests:** implement the seven student-trial changes to the new twelve-scene Quick Practice; align the homepage's right-side explanations with their animated left-side demos; make `12 Ways to think` one uniform heading; replace the old homepage screenshots with current captures and rotate several Quick Practice question screenshots. The owner also asked for feature-grouped commits, pushes, a clean working tree and the latest app online.
- **Quick Practice:** the twelve scenes now include the observed three-pass Python run before changing the loop bound; movable code blocks retain their identity and can be taken back by clicking; the indentation question explains where an `if` belongs inside a loop; correct answers show a brief softened background, green check and `You Pass!` for two seconds before automatic advancement. Three wrong tries reveal an authored hint, five reveal a confirmed skip with “We’ll think about this later.” Two execution trees scroll inside a bounded area while the code remains visible. The result page offers Basic, Intermediate and Hard replay levels. The session remains versioned so saved v1/v2/v3 practices still open.
- **Homepage:** expanded 12 Quick Practice and 9 staged-learning explanations with concrete descriptions, top-aligned the headings beside their demos and kept each right text block within the left demo's height. Re-captured Basics, Combined, Advanced and three current Quick Practice question screenshots. The hero rotates the bubble, ordering and mapping shots and stops rotating when reduced motion is requested. `12 Ways to think` has one font and size throughout. Decision [0019](docs/decisions/0019-homepage-demo-copy-and-current-screenshots.md) records the product choice.
- **Database:** the owner reported that `202612060002_quick_practice_v3.sql` and `202612060003_quick_practice_v4.sql` each returned `Success. No rows returned` in the website's Supabase SQL Editor; v2 had been applied earlier. I could not access the owner's Supabase console, so this is their report, not an independent database inspection.
- **Verification before production:** `npm run typecheck`, `npm run lint`, `npm run validate:content`, 1,747 unit tests, `npm run build` and `npm audit --audit-level=high` passed. The full Chromium production-build browser suite passed **413/413** after updating older assertions for the v4 pace choice and for cloud ownership metadata stored beside local learning data. The protected release preview passed real Python Run/Stop/replay in Chromium. Generated screenshots were visually inspected.
- **Commits and pushes, grouped by function:** `e3740c9` (twelve-scene practice and session flow), `bc9c996` (homepage copy, captures and rotation), `72baff4` (practice/workspace presentation), `9419a3e` (decisions and release guidance), `21c4f65` (configured-project deletion-recovery test) and `0f4d645` (browser regression updates). These were pushed to `release/v0.1-readiness`; `main` was fast-forwarded to `0f4d645`. GitHub reported the Vercel production deployment successful.
- **Production check:** without signing in or sending a protection bypass, `/` and `/session?new=1` returned HTTP 200. The live site at `https://beginner-coding-website.vercel.app/` passed real Python Run/Stop/replay. A new deployed smoke checked the rotating homepage previews, the first Quick Practice answer, automatic advancement and the visible guest cloud-save status. The owner’s Google Feedback form returned HTTP 200.

## 2026-12-07 · Public beta direction, cross-browser smoke and remaining gates

- **Owner decision:** the site should enter an open testing and iterative improvement phase, rather than be called a completed V0.1 product. [Decision 0020](docs/decisions/0020-public-beta-testing.md) calls the production domain a public beta and keeps the Section 25 gates visible. The homepage unfinished-work list and [open items](docs/open-items.md) are updated to match the deployed cloud saving and beta status.
- **Smoke configuration bug found and fixed:** the first ten-case cross-browser run sent the protected-preview Vercel bypass header to the public production site. All five Python Run/Stop/replay cases passed; cloud-save status passed only in Chromium and four browsers displayed a local-only status. Firefox and Chrome passed the cloud check when retried separately. `playwright.smoke.config.ts` now uses the bypass only for protected preview URLs containing `-git-`. A clean public production run, with no bypass header, passed **10/10** across Chromium, Chrome, Edge, Firefox and WebKit, including guest cloud saving in each browser. The public URL, not a localhost link, is what testers should receive.
- **Repeated-run limit found after the passing run:** another rapid five-browser smoke again left browsers after the first in local-only mode. I instrumented the smoke with Supabase Auth response codes only, without logging tokens or learner data. Chromium received HTTP 200 and synced; the immediately following Chrome anonymous registration received **HTTP 429** and the page said “Learning continues on this device. Cloud saving is unavailable.” Individual Firefox and Chrome retries after a pause had synced. The smoke now treats a confirmed 429 as a valid test of honest local fallback, while requiring a cloud sync when Auth has not reported that limit. This is a test-project capacity limitation, not proof of a browser-specific failure; a class or group using one shared IP needs its Supabase rate limits reviewed before relying on cloud continuity.
- **Fallback smoke recheck:** the revised public production test passed **10/10** across Chromium, Chrome, Edge, Firefox and WebKit in one run. The first anonymous Auth path returned HTTP 200 and reached cloud saving; later rapid sign-ups returned HTTP 429, and each browser still completed the first question and showed the local-only status while real Python Run/Stop/replay also passed. The homepage open-items text now names this provider limit. This check does not claim that cloud persistence works for every simultaneous tester.
- **Public feedback path:** the footer Feedback link points to the owner’s Google Form. The form URL responded with HTTP 200. This is a reachability check; the owner should also open it in a private browser window and confirm its question wording and response permissions.
- **GitHub Linux CI:** the `main` run for `0f4d645` passed audit, typecheck, lint, content validation, unit tests, build and secret audit, then stopped at browser case 194/413. Its assertion expected the cloud-configured local-save explanation in CI, where cloud variables are absent. The test now checks the common visible save status in both configurations. A new run is needed after the next push; the old run is not green.
- **Recheck of the CI fix:** the changed browser case passed once with the configured Supabase build and again after a production build with both public Supabase environment values deliberately blank, matching CI. The normal configured build was restored afterward. The homepage and local-attempt browser files passed 28/28, and typecheck, lint, content validation, 1,747 unit tests and the production build passed again after the public-beta copy update.
- **Open before broad promotion/full V0.1:** the [privacy notice](docs/privacy-notice-draft.md) remains a draft and needs an Australian privacy/legal review under specification §25. Hosted two-account RLS isolation, email linking and recovery, cloud deletion/retention, ordinary-device speed, the full screen-reader pass and novice observation remain to be recorded. Public beta availability does not close these gates.

## 2026-12-07 · Latest public-beta commits, CI investigation and owner pause

- **Further commits and deployment:** `7ff7ca8` added a public-site Quick Practice smoke check and limited the Vercel bypass header to protected previews; `17deb22` recorded the public-beta scope; `d0a4e11` logged the rollout; `a890901` made the smoke distinguish a confirmed anonymous-auth HTTP 429 from an ordinary cloud-save failure; `14fa242` explained the limit in beta guidance; `579d138` recorded the repeated public smoke and local fallback. These commits were pushed to `release/v0.1-readiness` and fast-forwarded onto `main`. Production served the latest beta copy, and the working tree was clean at `579d138` before this log-only edit.
- **Production observations:** unauthenticated requests to `/` and `/session?new=1` returned HTTP 200. The owner’s Google Form returned HTTP 200. The latest production smoke passed 10/10 in Chromium, Chrome, Edge, Firefox and WebKit: first-question Quick Practice and real Python Run/Stop/replay. In a rapid multi-browser run, the first anonymous Supabase Auth request succeeded and later ones received HTTP 429; those browsers continued locally and displayed the truthful local-only save status. This does not establish cloud saving under classroom-scale shared-IP load.
- **Linux CI failure investigated:** GitHub Actions run `47756442699` for `d0a4e11` passed the earlier gates and 412 of 413 Chromium browser tests, then failed `tests/e2e/twelve-scenes.spec.ts` case “Task 2 timeout keeps the arranged lines and offers an untimed continuation.” After the test advanced Playwright’s clock by 61 seconds, the expected “Time is up for this try.” text did not appear. The captured failure state still showed “30s remaining.” The same full Chromium suite had passed 413/413 on local Windows. This points to timing drift in the legacy scene’s chained one-second timeout under Linux CI load, but the cause is not confirmed by a passing fix. The current test also installs a fake clock before opening the scene, which may affect local-save timing. No timer code or test was changed after this investigation.
- **Planned but not executed:** use an elapsed-time deadline for the 30/60-second legacy scene countdown, reset that deadline on retry, then test timeout through Playwright clock fast-forward; consider increasing the CI job limit from 50 to 60 minutes because the failed run took about 48 minutes and skipped later smoke work. Run targeted and full relevant checks, push the fix, and verify a green GitHub run before calling the release gate passed. This is a proposed next step, not completed work.
- **State at the owner’s pause:** GitHub Actions run `47758355917` for `579d138` was still in progress when checked; its result was not yet known. The owner explicitly paused the previous run and asked only for the attempts and progress to be recorded here. No further functional change, commit, push or deployment is part of this log-only update.

## 2026-12-07 · Review of the project and the log (PROMPTS 75–76)

- **Commit and push (PROMPTS 75):** the other agent did this before I acted. Everything up to `579d138` is on `main` and live, including decisions 0013 and 0016 from this session. Nothing of mine is waiting to be committed.
- **CI:**
  - The last two GitHub runs failed: `47725461676` and `47756442699`. The cause is the Task 2 countdown test in `twelve-scenes.spec.ts` on Linux.
  - Run `47758355917` (`579d138`) was still in progress at 06:22 UTC.
  - The last green run is `13c06fb`.
- **Documents behind the code:**
  - **Specification.** It does not yet mention decisions 0017–0020. Its §5 and §7.2–7.3 still describe the Warm-up from decision 0013, which new practices no longer use. The countdown in scenes 1–2 is an exception to P10, recorded only in decision 0017.
  - **`docs/acceptance-evidence.md`.** AC-03 and AC-04 still cite the Warm-up and 10/13/15 tasks. New practices have exactly 12 scenes.
  - **`PROMPTS.md`.** The owner's instructions to the other agent are missing (see the note after entry 76).
- **Uncommitted:** the other agent's last LOG entry ("owner pause") and this entry.

## 2026-12-07 · CI fix, specification catch-up, "Pass!" (PROMPTS 77)

- **CI cause:**
  - The saved-v3 scene countdown (`features/session/twelve-scene.tsx`) took one second per timeout. Each next second was scheduled only after React redrew.
  - Under Playwright's fake clock, and on a loaded Linux runner, redraws lag. So `clock.runFor(61 s)` ran only about half the ticks, which matches the "30s remaining" captured in CI.
- **Fix:**
  - The countdown now stores a fixed deadline and computes the remaining time from it, with a 250 ms interval.
  - "Try again" sets a new deadline.
  - A slow page can no longer stretch the time.
  - The v4 per-question `RoundClock` already worked this way.
- **CI time limit:** the job limit rose from 50 to 60 minutes (`.github/workflows/ci.yml`). The failed runs took 41–48 minutes.
- **"You Pass!" is now "Pass!"** in `features/session/twelve-scene.tsx`, the browser and smoke tests, and decision 0018 (wording note).
- **Specification updated to the 12-question rounds** (P10, the Quick Practice starting and presentation section, the §7.2 table, §7.3, §7.4, AC-03, AC-06):
  - 12 questions, each method once, in prerequisite order;
  - Basic, Intermediate and Hard replay;
  - "Pass!", then the round moves on automatically;
  - hint after 3 wrong answers, skip after 5;
  - the pace choice;
  - the countdown exception.
  Saved v1–v3 practices keep their rules.
- **Found and flagged:**
  - Policy v4's timed mode puts a clock on all 12 questions. When it runs out, it records a timeout and moves on.
  - Decision 0017 had allowed only the narrow v3 exception: two scenes, pause and choose.
  - The specification now describes the v4 behaviour as implemented, and the owner is asked to confirm it.
  - A timeout creates no skill evidence, because round answers create none.
- **New tests:** two unit tests in `unit/twelve-scenes.test.ts` cover v4 expiry. Before them, `expireAndAdvance` had no test.
- **`docs/acceptance-evidence.md`:** AC-03, AC-04 and AC-06 now cite the twelve-scene tests and the exception.
- **Targeted checks:** `e2e/twelve-scenes.spec.ts` and `e2e/student-feedback.spec.ts` passed 27/27 (each test run 3 times); `unit/twelve-scenes.test.ts` passed 8/8.

## 2026-12-07 · 48 Quick Practice questions and later guest sign-up (PROMPTS 78, decision 0021)

- **Owner asked:**
  - Learners see the same Quick Practice questions every time. They want more questions.
  - What is needed for more people to save to the cloud?
- **Owner chose:**
  - four contexts per method, 48 questions;
  - create the guest cloud identity only after the first learning action.
- **Questions (scene revision 4):**
  - Three new packs for all 12 methods: shopping, weather and reading, in `content/interactions/twelve-scene-packs.ts`. Pack 0 is the old content.
  - They differ in bug type, operation, branch direction, loop bound and nesting, not only in names.
  - The first round on a device is pack 0. Each later round takes the next pack, named in the seed (`basic:r2:<id>`).
  - New rounds pin `contentVersion: 4`. Saved revision 3 rounds are unchanged, and no database migration is needed.
- **Code made data-driven:**
  - The renderer's hard-coded values now come from each scene: bound change, loop values and column, tree start label, printed name, order feedback and line-task text.
  - `lib/content/scene-trace.ts` checks each scene's recorded route, output and values.
- **Real Python:**
  - Every new program was run in CPython 3.14 with a line tracer before authoring.
  - `e2e/scene-packs.spec.ts` runs each new pack's prediction, changed bound and both trees in Pyodide inside the real round, and checks the pack rotation.
- **Bug found and fixed:** in question 6, the changed bound was saved as a draft that the session validator rejected, so local saving could fail. The validator now accepts exactly the authored new bound as a draft field.
- **Later sign-up:**
  - `IdentityState` gained `waiting`.
  - `browser-session.ts` creates the anonymous identity only on an answer, finish, run, help, evidence, workspace link or sign-in email request.
  - Before that, the status reads "Saved on this device. Cloud saving starts after your first answer."
- **Tests and checks:**
  - unit: `twelve-scenes` 13/13, quick-options passed, cloud-persistence 99/99;
  - content validation: 48 distinct questions at every level;
  - typecheck, lint, content validation and the secret audit (324 files): passed;
  - all unit tests: 1,757/1,757 passed;
  - production build (Supabase variables blanked): passed;
  - browser tests: 419 passed and 1 failed, out of 420.
- **The one browser failure:** `learning-summary.spec.ts:51` fails only inside the full run. Run alone it passed 4/4, and it also failed in the earlier PROMPTS 77 run, whose build did not include this work. It looks like a load-dependent flaky test, not a regression; it is recorded here for a later fix.
- **Environment note:** `cloud-sync.spec.ts` reads the Supabase URL from `.env.local` on the test side. Run browser tests with the two `NEXT_PUBLIC_SUPABASE_*` variables blanked for both the build and Playwright. Otherwise one deletion test looks in the wrong local store.
- **PROMPTS 77 check:** typecheck, lint, content, audit, 1,749 unit tests and the build passed. Browser tests: 411 passed and 2 failed: the same flaky test, plus `cloud-sync` because of the environment note above. Both pass on re-run.
- **Docs:** decision 0021, a new specification bullet ("Four question packs"), and the AC-03 evidence.
- **Owner actions for classroom use (Supabase dashboard, not code):**
  - raise the anonymous sign-in limit (default 30 per hour per IP);
  - set up custom SMTP for email;
  - consider the Pro plan (from US$25 a month), which does not pause.

## 2026-12-07 · Showcase README, timed rule confirmed, commit and push (PROMPTS 79)

- **README** rewritten as a showcase page:
  - what the site is, with the live and GitHub links;
  - the two modes, with all 12 Quick Practice methods in a table;
  - the three stages, what makes the site different, screenshots and the stack;
  - how to run and check it, an honest status and the documentation links.
  The old milestone history stays in the decision and review documents.
- **Portfolio screenshot script:** the Quick Practice step now follows the twelve-question round (untimed, answer question 1).
- **Timed rounds confirmed** by the owner: every question is timed, and a timeout moves the round on. This is recorded in specification P10, in AC-06 evidence and in decision 0018.
- **Links checked without login:** the live site and the GitHub repository both return 200, and the repository is public.
- **Not guaranteed:** reachability from every network. `vercel.app` and GitHub are often blocked or slow in mainland China, and this cannot be tested from here.

- **Pushed** 3e3f05b, f46c918, 957ef1a and dc2584f to `release/v0.1-readiness` and `main`.
- **Live site after the Vercel deploy:** three fresh rounds showed score, price and temperature, so the packs rotate. Portfolio screenshots were retaken from the live site, and `docs/portfolio/README.md` figures were updated.
- **CI run 47776757849 (957ef1a):** failed only because `unit/broader-topic-micros.test.ts` timed out. It plans 300 sessions, which took 6.1 s against the 5 s default; it is not related to this work. The test now has a 30 s limit. The earlier e2e countdown failure did not recur at the unit stage.
- **CI run 47777236701 (191517b) passed** on Linux: unit, browser and smoke tests (Chromium, Firefox, WebKit). This is the first green CI since `13c06fb`. The "Remote CI" row is removed from `docs/open-items.md`.
