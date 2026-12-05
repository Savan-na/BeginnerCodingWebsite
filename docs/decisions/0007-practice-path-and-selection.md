# Approved decision: Practice path, Selection topic and five-step combined workspace

Date: 5 December 2026 (Australia/Brisbane). Approved by the product owner after reviewing the [proposal](../design/practice-path-proposal.md). This record changes V0.1 scope. The [canonical specification](../../Product_Specification_v1.0.md) is amended in Sections 4.1, 4.2, 4.5, 5.5, 6.2, 7.2, 7.7, 12.5, 12.7, 22.2, 23 and 26 to match.

Authority and unchanged rules:
- [0001](0001-v01-implementation-policy.md) assistance and completion policy;
- [0002](0002-practice-timer-and-m21-priority.md) Syntax Recall is separate from Logic Construction;
- [0006](0006-workspace-redesign.md) workspace presentation.

Hint never edits code. Next Step stays atomic and undoable. Functional and concept results stay separate. V0.1 makes no LLM calls. No gamification and no dashboard.

## Guiding idea (teacher's framing)

Programming is a tool for solving problems. Break a complex problem into smaller levels, and solve them step by step. The three core structures are taught from simple to complex:

| Structure | What the learner should understand |
|---|---|
| **Sequence** | Code runs from top to bottom, one line at a time. |
| **Selection** | A condition chooses which lines run. Afterwards execution returns to the main sequence. |
| **Iteration** | Lines inside a loop run again and again, updating values each time. |

**Decomposition** connects the three structures. A combined problem is solved by hand first, then as named values, then as ordered steps in words, then as Python, and finally checked.

## Decisions

### 1. Selection becomes the third V0.1 topic

- Scope: `if`, `else` and the comparisons `> < >= <= == !=`, taught after loops.
- Out of scope: `elif` chains as a topic, boolean operators as a topic, functions, `while`, dictionaries and `input()`.
- Conditions leave the V0.2 candidate list. Functions remain a V0.2 candidate.
- Skill IDs:
  - `compare_values`
  - `choose_branch`
  - `return_to_main_sequence`
  - `conditional_update_in_loop`

### 2. Practice path: a fifth product surface

- **Purpose.** An ordered, learner-navigable list of problems, alongside the existing 10–15 task session. The session is unchanged.
- **Entry point.** It opens on the first unfinished single-concept problem by default.
- **Basics / Combined switch.**
  - **Basics:** one Python rule per problem.
  - **Combined:** at least two concepts per problem.
- **Picker.** "Choose problem ▾" opens a grouped list and closes after a choice. Problems are never locked.
- **Status shown.**
  - The only status is *not started* or *completed*.
  - No percentages, stars, streaks, counts against others or rankings.
- **Single-concept problems.**
  - These are syntax practice. Completing one records only that it was completed.
  - Completion does not change skill state or scaffold level, and is not evidence of independent authorship (Section 7.6).
- **Combined problems.** They use the full workspace evidence rules.

### 3. Single-concept inventory

There are 19 single-concept problems, each verified against real Python 3:
- the 13 drafted in [single-concept-practice.md](../design/single-concept-practice.md);
- 1 Sequence problem: put two lines in order;
- 5 Selection problems: compare, `=` versus `==`, `if`, `else`, and returning to the main line.

Each single-concept problem has:
- a starter;
- one expected stdout;
- a concept check that the targeted rule was actually used.

A program that prints the right text a different way passes the functional check but fails the concept check, following Section 12.8.

### 4. Five-step combined workspace

This is a presentation of Problem Workspace for combined problems. It is not a new evidence form. The steps are guidance, not a compulsory wizard. The editor is always reachable.

| Step | What we provide | What the learner does |
|---|---|---|
| ① Solve by hand | The complete hand solution, as cards. | Orders the cards. |
| ② What I remember | The complete set of named values, each with its meaning and start value. | Orders them by when they are first needed. |
| ③ Steps in words | The complete step sentences. | Orders the sentences and sets each one's depth: main line, inside loop, or inside if/else. |
| ④ Translate | ③'s sentences beside the editor, plus a general "sentence → Python" table drawn from the Python rules. | Writes Python and ticks each sentence themselves after writing it. |
| ⑤ Check | A per-iteration trace table from the real run, and the problem's authored edge-case datasets. | Reads the trace and runs the edge cases. |

Rules for ①–③ (Section 7.6, Code Arrange):
- Keyboard Move up, Move down, Indent and Outdent work everywhere. Dragging is optional, never the only way.
- Wrong orders are allowed. **Check order** explains the reason for an error. It never snaps cards into place and never reveals the answer after one error.
- Arranging supplied cards is Logic Construction evidence only. It is not syntax recall or independent authorship.

Rules for ④:
- Ticks are the learner's own self-check. The system never ticks automatically and never grades a tick.
- When the learner chooses Run with unticked sentences, a quiet note may name them. The note never blocks Run.

Rules for ⑤:
- The trace table is the same bounded real trace, grouped one row per loop iteration. It is never fabricated.
- **Edge cases.**
  - Each combined problem declares one **given-data line**, an assignment the learner does not need to edit, plus authored edge-case datasets.
  - A check replaces only that line's right-hand side with an edge-case value, and runs the result in the same worker under the same limits.
  - If the given-data line was edited or removed, edge cases do not run. The learner is told why, and the main Run is unaffected.
- **Checking both is required.** Edge-case results are shown beside the main result, because some bugs pass every edge case and fail only the main data, and others do the reverse. Verified examples:
  - A longest-increasing-run solution with no `else` reset prints 6 instead of 4 on the main data, yet passes all three edge cases.
  - A maximum search that starts from 0 passes the main data but prints 0 for an all-negative list.

### 5. Combined inventory

There are three new combined problems, each with a transfer counterpart in a different context (Section 6.4):

| Problem | Concepts | Main data → expected |
|---|---|---|
| Count scores of 7 or more | loop + if + counter | `[4, 9, 7, 2, 8]` → `3` |
| Find the tallest | loop + if + update | `[152, 167, 149, 171, 160]` → `171` |
| Longest increasing run | loop + if/else + two values | `[1, 2, 5, 3, 4, 6, 7, 2]` → `4` |

The nine existing workspace problems are also listed under Combined. They keep their current workspace until five-step content is authored for them.

### 6. Language

- Python throughout.
- The learner interface is in English.
- The teacher's Java exam templates are not included.

## Implementation order

1. Specification amendments and this record.
2. Add Selection and Sequence Python rules. Add the 19 single-concept problems as validated content, with concept checks.
3. Build the Practice path surface: entry point, default first problem, Basics/Combined switch, collapsible picker and local completion status.
4. Build the five-step workspace: ①–③ arrange, ④ ticks, ⑤ trace table and edge cases.
5. Author the three combined problems and their transfer counterparts.

Every stage runs type checking, lint, content validation, unit tests and the relevant browser tests.
