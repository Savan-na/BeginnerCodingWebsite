# Decision: a faster, more varied Quick Practice

Status: approved by the product owner on 2026-12-06 (PROMPTS 71–73). It amends [specification](../../Product_Specification_v1.0.md) §7.2, §7.3 and §7.4, and decision 0011 §2. Session policy changes from `session-orchestration-v1` to `session-orchestration-v2`; saved v1 practices stay valid and open as before.

## Context

The owner found Quick Practice dull and the page ugly (PROMPTS 71). A review of the live page confirmed it:

- **Slow rhythm.** Every task needs three clicks: choose, **Check answer**, **Next task**.
- **Every task type feels the same.** The six forms are all rendered as rows of bordered choice buttons plus a Check button, and ordering uses text Up and Down buttons.
- **Visual noise.**
  - A guidance box sits inside the task card.
  - "Quick Select" appears twice.
  - Thirteen bordered icons run across the top.
  - Every button, chip and box has a border.
- **A coding task in the middle.** The required Problem Workspace sends the learner to another page halfway through, which breaks the flow.

## Owner decisions

1. **A warm-up round, then varied interactions.** The owner chose this over an all-quiz session, which would have broken the form cap (§7.3) and practised recognition only.
2. **No Problem Workspace inside Quick Practice.**
3. **A real program is recommended at the end** (owner's choice of the three options, after I explained that the learning record depends on it). The workspace still records evidence against the practice, so the Summary, the rematch in a new context and the Independent judgement keep working.
4. **Visual clean-up as proposed.**

There is still no countdown, score, streak, percentage or ranking (P9, §7.2 Practice Timer rules). "Quick" means one action gives an answer, not time pressure.

## 1. Session shape (policy v2)

- A practice still has **10, 13 or 15 tasks**. No form appears more than three times, and prerequisites still hold.
- **Task 1 is a Warm-up**: five quick questions on basics.
  - Questions are drawn by the practice seed from an authored pool, filtered by the practice's topics.
  - A question is used only when the learner is oriented to its skills, so the first practice uses beginner-safe questions only.
  - The Warm-up counts as one task of its own form, "Warm-up".
- **The other tasks are short interactions only:** the six micro forms and Code Arrange. A session must still include a Prediction or Code Arrange task (§7.3 item 3).
- **Challenge.** The planner also chooses one Problem Workspace as the practice's **challenge**, using the v1 workspace rules:
  - its pattern was practised earlier in this practice;
  - transfer targets need their source.
  The challenge is **not a task**: it is not on the trail and not needed to finish. The finish page offers it as **"Write a real program"**. Opening it links the attempt to the practice, and finishing it records workspace evidence under the practice and returns to the finish page.
- **The recommendation.** "What to try next" keeps choosing the same authored experience, and the recommended problem becomes the next practice's challenge. The new-context rematch (§11.7, AC-23) is therefore the challenge at the end of the recommended practice.

## 2. Interactions (§7.2, §7.4)

Each form gets its own action, using the existing content and answer rules. Evaluation and evidence are unchanged.

| Shape of the authored task | Interaction |
|---|---|
| One question with choices | **Tap to answer.** The tap is the answer: instant feedback, no Check button. |
| Several items sharing the same few choices (e.g. given or calculated; input, process or store) | **Sort into groups.** Drag a card into a group; tapping the card and then the group remains available for keyboard users. It is checked when every card is placed. |
| A choice that is a line number or a code fragment of the shown program (Bug Hunt) | **Click it in the code.** |
| An editable value in the program (Manipulation) | **Change the value in the code.** The program runs for real on each change and shows its output, then the questions follow. |
| A typed value (Prediction) | **Type the output in a console line.** After the check, the real output is revealed. |
| An order (Sequence) | **Cards with move handles,** by pointer or keyboard. |
| Warm-up | **One tap per question,** five in a row, with a one-line "why" after each. |

**Feedback (§7.4) still applies:**
- A wrong answer shows the reasoning.
- The learner can try again.
- Nothing moves on by itself after an error.
- After a right answer, **Enter** (or the Next button) moves on.

**Owner amendment, 6 December 2026:** In the five-question Warm-up, replace visible Previous/Next question text buttons with accessible left/right chevrons beside the question. A correct tap shows the one-line why, then automatically animates to the next Warm-up question. A wrong tap keeps the question in place and available for retry, marks the choice and whole card red for three seconds, then gives the card a small horizontal shake. The right chevron may move past an answered question; the left chevron permits review. Under reduced motion, the motion effects are omitted while the same answer and navigation rules apply. The final correct answer stays on question five; **Next task** is shown only when actionable. This amendment changes only Warm-up question navigation; other task forms still need the learner to choose Next task.

**Owner amendment, 6 December 2026:** The task-level **Previous** control is shown only after the learner reaches a task with an earlier task available. It is absent on the first task rather than disabled.

**Owner amendment, 6 December 2026 (latest):** The task-level Previous and Next task text controls are replaced by persistent left and right chevrons below the card. Both arrows remain visible; the left is disabled on task one and the right is disabled until the task permits continuation. Accessible names remain Previous task, Next task, and Finish session on the final task. This supersedes the earlier visibility rules for task-level navigation. The five-question Warm-up's own question arrows keep their separate behaviour.

**Owner amendment, 6 December 2026:** The Keyword Mapping task “Storing and displaying” uses draggable phrase cards and role drop zones. The shared group-sorting renderer offers the same pointer interaction to other authored group tasks. Selecting a phrase and then its group remains the keyboard path. Responses, checking, evidence and saved data remain unchanged.

## 3. Visual clean-up

- **One heading per task**, in plain words. The form name appears once, as a small label. The guidance box inside the card is removed.
- **Progress.** The row of 13 bordered icons becomes a thin segmented progress bar with "Task 5 of 13". Segments stay clickable for review.
- **Buttons.**
  - Choices are borderless tinted blocks.
  - Secondary actions (Previous, Inspect) are text buttons.
  - Only the main action is a filled button.

## Consequences

- **Specification.**
  - §7.3 item 4 ("exactly one Problem Workspace in a standard session") changes to "one challenge Problem Workspace offered after the session".
  - §7.2 gains the Warm-up form.
  - The AC-03, AC-05, AC-19 to AC-24 evidence is updated to the v2 flow.
- **Cloud.** The server check in migration `202610070001` accepts only `session-orchestration-v1`. A new migration also accepts v2. It must be run on the hosted project with the others (owner guide, step 2).
- **Warm-up answers** are kept in the practice record. They create **no skill evidence**: a five-second recognition question is orientation, not proof of a capability. This keeps the Summary honest.
- **Saved v1 practices** keep their in-session workspace task.
