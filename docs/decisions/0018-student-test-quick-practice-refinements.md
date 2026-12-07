# Decision: refine Quick Practice from student testing

Status: approved by the product owner in the 7 December 2026 student testing feedback. The canonical [product specification](../../Product_Specification_v1.0.md) and [decision 0017](0017-twelve-scene-quick-practice.md) still govern authored prerequisites, truthful evidence, runtime, privacy and exclusions.

## Interaction and feedback

- Question 6 demonstrates the original three loop passes, highlighting the executing print line and revealing one output per pass. The learner then changes the bound to five, predicts the output count and checks with the real Python worker. This replaces the range slider.
- Question 9 asks for each statement's **immediate parent**. The `if` header is directly in the loop body; the update is directly in the `if` body and therefore also nested in the loop. A placed code line remains a separate ordered block, and clicking it removes its placement. Existing pinned answers retain their authored grading; wording is clarified in revision 3.
- A correct final answer displays a green check and “Pass!” for two seconds before the next task. The display is feedback, not evidence. Reduced motion keeps it still. A clock expiry cannot displace an answer accepted before the deadline.
- Execution trees have an internally scrolling path at a bounded height. New nodes move into view within that path; the source code stays visible beside it. Keyboard users can focus and scroll the path.
- After three recorded incorrect submissions, an authored reasoning hint becomes available. After five, the learner can skip, with “We’ll think about this later.” displayed before leaving. Skipped is recorded separately from solved and timeout; it never counts as success. Hints do not edit code or claim independent evidence.

## Replay and homepage

- The result page keeps its separate real Python challenge. The two neighbouring finish actions are replaced by a replay prompt with exactly three levels: Basic, Intermediate and Hard. All levels retain the twelve prerequisite ordered methods; authored number complexity rises across levels, without claiming a new mastery level or changing evidence policy. The level is pinned in the session seed and survives reload.
- Below the homepage Quick Start, each of the twelve methods has a short visual demonstration on the left and a plain language explanation on the right. These scripted previews are illustrative; they never run Python or create evidence. Reduced motion shows their end state.

## Verification

Check schema validation for skipped results, five attempt threshold, all three replay levels, twelve method references, keyboard operation, reduced motion, actual Python checks for execution trees, and browser transitions. Observe whether the longer homepage remains easy to scan on narrow screens.

## Wording change, 7 December 2026

At the owner's request (PROMPTS 77), the success message is shortened from "You Pass!" to **"Pass!"**. Its timing, meaning and evidence are unchanged.

## Timed rounds confirmed, 7 December 2026

The owner confirmed the timed-round rule as implemented in policy v4 (PROMPTS 79):
- in a timed round, every question has its own clock: 30 seconds for question 1, 120 seconds for each execution tree, and 60 seconds for the others;
- when a clock runs out, the question is recorded as timed out and the round moves on.

Untimed remains available, and a timeout never affects learning evidence.
