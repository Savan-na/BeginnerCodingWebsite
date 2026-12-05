# Approved decision: broader curriculum, focused Python rules, and a redesigned Advanced tier

Date: 5 December 2026 (Australia/Brisbane). Decided by the product owner (PROMPTS 22–25 and 28–30). This record changes V0.1 scope and replaces parts of [0007](0007-practice-path-and-selection.md) Amendment A. The [canonical specification](../../Product_Specification_v1.0.md) is amended in Sections 4.1, 4.3, 4.5, 5.5, 7.7 and 26 to match. [AGENTS.md](../../AGENTS.md) scope lines are updated.

Unchanged:
- V0.1 makes no LLM calls. No gamification and no dashboard.
- Hint never edits code. Next Step stays atomic and undoable.
- Functional and concept results stay separate.
- Basics completion is not skill evidence.
- Python only. The learner interface is in English.

## 1. Broader curriculum (owner decision)

The owner chose to cover programming more completely. These topics leave the exclusion and V0.2 lists and join V0.1:

| Group | Topics |
|---|---|
| Loops and text | `while`, nested loops, string methods, slicing, f-strings |
| Functions | `def`, parameters, `return`, calling a function |
| Collections | dictionaries (read, write, loop), tuples, sets |
| Programs | `try`/`except`, classes and objects, `import` and modules split across several files |

- **Basics:** one Python rule and one single-concept problem for each new topic, verified with real Python, as in decision 0007.
- **Combined:** new problems use the **full workspace form**: Problem Anatomy, step graph, the five Hint categories and Next Step. They are authored one at a time, because each needs a step graph and Step Engine recognition for its new constructs. Until a category has an authored workspace problem, it is not listed. Nothing is shown as a placeholder.
- `input()` stays excluded: programs in the browser use given data, not keyboard input.

## 2. Python rules show only what the problem uses

- The Python rules panel shows only the rules that the problem practises or needs, not the whole reference.
- Each problem declares its rule ids, and content validation checks that every id exists.
- This applies to Basics, Combined and Advanced. Decision 0006 R6 still holds: rules are documentation-level help and are not recorded as hints.

## 3. Advanced is redesigned

This replaces the five-step presentation in 0007 Section 4 and Amendment A2–A4 for the Advanced tier. Advanced problems must differ from Combined. They use function calls, dictionaries, classes, and several files that affect each other.

Page order:
1. **Problem.**
2. **How a person would solve it.** The problem's solution in words, as a human thinks it through: which values to keep, what to do, and what to print. It is split into single sentences, which the learner puts in order.
   - Buttons and keyboard both work; dragging is optional.
   - **Check order** explains the first problem it finds.
   - **Show the correct order** restores the authored order in one action. This is a learner choice, never a penalty.
3. **Pseudocode** that follows those sentences, as a reference.
4. **Code.** On the right, the learner writes the code directly. Several files are shown as tabs when a problem has them.
5. **Run** runs every authored test case, including edge cases, in the real Python worker. It also shows a pass-by-pass variable table from the real trace when the program has a loop.
6. **Reference answer.** After at least one Run, a **Show reference answer** button appears. Viewing the answer is recorded with the completion: the problem then shows *Completed after viewing the reference answer*, separate from *Completed*. It is never a penalty, and the learner may still finish.

Rules that change for Advanced only:
- Reference answers for Advanced problems ship in client content, because the learner can choose to see them. Basics, Combined and workspace problems still never ship an answer.
- Completion needs every test case and the idea check to pass. It is recorded in the local practice record, with the answer-viewed flag. It does not change skill state, scaffold level or Independent evidence.
- Advanced offers no Hint or Next Step, as in 0007 A5.

The five-step workspace built for Amendment A is withdrawn before release. Its tested pieces are reused: the given-data replacement, the real-trace pass table, and arranging with Check order.

## 4. Guided focus (owner request, PROMPTS 24)

Every problem page guides the learner's attention one area at a time. As refined by the owner in PROMPTS 25 (§5):
- The **Problem** area is highlighted from the start and stays highlighted throughout. The other areas are dimmed.
- Highlighted means fully bright, with no frame. The owner removed the blue frame in PROMPTS 28.
- The next area in the page's order shows a short cue, such as "Next: click here to see the Problem Anatomy". Choosing an area, by pointer or keyboard, highlights it.
- Hovering over the code area shows "Click to start writing code". Once chosen, the code area stays highlighted.
- The results area appears only after Run, and Run highlights it.

Order of the areas the learner chooses (Problem is always highlighted, Results follow Run):

| Page | Order |
|---|---|
| Combined | Problem Anatomy → Python rules → Plan → Code |
| Basics | Python rules → Code |
| Advanced | How a person would solve it → Python rules → Pseudocode → Code |

This is presentation only, not a compulsory wizard:
- Dimmed areas stay readable and fully usable, and choosing one simply highlights it.
- Nothing is locked, and nothing is recorded as evidence.
- Reduced motion turns the transition off.

## 5. Owner refinements (PROMPTS 25)

1. **One pseudocode format.** Basics and Combined use the same pseudocode format as Advanced. There is one action per line and `←` for keeping a value. A line ending in `:` opens a block, and the block's lines are indented under it, like code.
   - Basics gain pseudocode for the whole program.
   - Combined plan lines are rewritten in this layout. They keep their ids and mappings, with an `indent` field.
   - The specification's Section 8.6 limit still holds: pseudocode stays in words, not Python syntax. Combined pseudocode leaves the given values in the prompt.
   - Basics pseudocode never repeats a line of a correct answer, which content tests check.
2. **Advanced pseudocode is a small locked area.** It sits at the top of the code side, above the editor, as the owner asked in PROMPTS 30. It takes at most a quarter of that side's height.
   - It stays blurred and locked until the sentences are in order or the learner chooses Show the correct order.
   - It then unlocks and is highlighted.
3. **Collapsible, resizable results.** On all three kinds of page, the results under Run can be collapsed and expanded. Their border can be dragged, or moved with the keyboard, to change their height. Combined already had this: the results panel resizes and closes, and Show results reopens it.
4. **Guided focus as in §4.** Problem is always highlighted. The code area stays highlighted once chosen. The click orders are those in §4's table.
5. **All bright (PROMPTS 29).** An "All bright" switch beside "Focus on a step" in the Combined workspace turns the guided dimming and cues off.
   - It is remembered on this browser.
   - Turning on "Focus on a step" turns it off, and the other way round.

All of these are presentation only. They change no completion, evidence or scaffold rule.

## Implementation order

1. This record and the specification amendments.
2. Focused Python rules for every existing problem.
3. Advanced redesign. The worker gains bounded support for several source files. Six new Advanced problems use functions, dictionaries, classes and modules.
4. New Python rules and Basics problems for every new topic.
5. Combined workspace problems for the new topics, one at a time, each with Step Engine recognition and tests.

Every stage runs type checking, lint, content validation, unit tests and the relevant browser tests. Each stage is committed only after owner confirmation.
