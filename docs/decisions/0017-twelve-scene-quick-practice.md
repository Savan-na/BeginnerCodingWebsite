# Decision: twelve distinct Quick Practice scenes

Status: requested by the product owner on 6 December 2026. This decision supersedes the length, Warm-up and presentation rules for **new** Quick Practice sessions in decisions 0011 and 0013. Saved v1/v2 sessions retain their pinned policy and remain readable. The canonical [specification](../../Product_Specification_v1.0.md) remains authoritative for learning evidence, assistance, runtime, privacy and exclusions.

## Session contract

- Every new Quick Practice has exactly twelve short tasks. Each task uses one of twelve different authored interaction methods, once. The order follows prerequisite learning: recognise storage, order code, map language, predict output, find a bug, manipulate a value, trace a branch, trace a loop, place indentation, follow execution control flow, follow variable state, then transfer the pattern to a different context. Later rounds may rotate between authored variants while retaining this order.
- No five-question Warm-up task appears in new sessions. The first scene provides beginner-safe orientation before any blank editor. The substantial workspace remains an optional challenge after the twelve scenes, linked to the practice for evidence.
- Each task occupies a distinct visual scene, without a shared bordered question card. Review, local continuity, quiet progress, keyboard operation and reduced-motion presentation remain available.
- The finish offers **Play another round** and **Enter staged training** (the Practice path). The real-program challenge remains available as a separate option. The short scenes alone do not establish independent Python authorship or transfer mastery.

## Countdown exception for scenes 1 and 2

The owner explicitly requested 30 seconds for moving answer bubbles and 60 seconds for ordering code. This is a narrow exception to specification P10 and decision 0002 for new Quick Practice scenes only. The clock starts only when the learner starts the scene or first moves a line, never while reading the initial prompt. At zero it pauses the scene and offers **Try again** or **Continue without a timer**. Time never determines correctness, completion, skill evidence, scaffold level or ranking. The untimed path, keyboard controls and reduced-motion layout are available from the start. No other task gains a deadline. The Problem Workspace remains untimed.

## Execution trees

- The control-flow tree asks which source line actually executes next. The variable-state tree asks what a named variable contains at the next recorded execution point. Both show the complete source on the left and grow only the chosen correct path on the right. A wrong choice remains reviewable and explains the misconception; it does not advance the source highlight or reset the path.
- Candidate answers and explanations are authored. Correct paths and variable values are checked against bounded trace data from the real Python Web Worker before the tree accepts answers. If that trace is unavailable, truncated or inconsistent, the tree does not invent execution facts and offers retry.
- A supplied-code tree is tracing evidence only. It is not evidence of independently writing code.

## Verification

Validate the twelve unique methods and authored references; test session length, legacy compatibility, source/answer integrity, countdown fallback, keyboard routes, wrong-answer retry, worker-backed tree transitions, completion links, and browser flows. The remaining product risk is whether beginners can understand twelve distinct controls in one round; observe learners before wider release.

## Answer-rule correction, 6 December 2026

The owner identified a false negative in the code-order scene: two independent assignments at the same scope may appear in either order. New scene content revision 2 grades ordering from authored dependencies: both starting values must be assigned before the sum, and the sum must precede printing. It accepts either order of the starting assignments. The former exact-order rule remains available only when reading a saved revision-1 session.

The wording of Task 3 is also revised so that the starting score and earned bonus are both clearly given data, storing the sum is the work, and showing the result is the output. The other ten answer rules were reviewed against their prompts; no rule change was needed. New sessions pin revision 2, while saved revision-1 sessions retain their original presentation and answers.

## Task 4 presentation correction, 6 December 2026

The owner could not identify where to enter a prediction. Task 4 now visibly separates reading the supplied code from entering an output prediction. A large, labelled input sits under “Python will print →”, with an explicit check button below it. Checking runs the existing real Python worker and shows the actual output plus reasoning feedback. A changed answer requires a new explicit check before the task completes. The authored answer and evidence classification are unchanged; the improved presentation also applies to an unfinished saved Task 4.
