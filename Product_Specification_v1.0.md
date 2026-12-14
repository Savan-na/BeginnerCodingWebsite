# Product Specification v1.0
## Beginner Programming Learning Platform

**Status:** Implementation constitution for the first working product  
**Product release defined here:** V0.1  
**Primary language:** English, with Australian university beginners as the initial audience  
**Source of product decisions:** The referenced conversation “选择编程AI工具” (conversation ID 6ac1b8a7-e858-83ec-99ae-d0006f4bfa94), consolidated here  
**Document date:** 4 October 2026  
**Intended reader:** Product owner, designer, curriculum author, and Codex engineering team

---

## 0. How to use this specification

This document is the controlling brief for V0.1. Build the smallest coherent product that satisfies its acceptance criteria. Where a decision is marked **required**, implementation must conform. Where it is marked **proposed default**, use the stated default unless testing reveals a concrete problem; document a change before substituting another behaviour. Future features are deliberately separated from V0.1.

Decision priority, in order:

1. The learning promise and non-negotiable principles in Sections 1–3.
2. The V0.1 scope and exclusions in Section 4.
3. The observable behaviour and acceptance criteria in Sections 5–18 and 25.
4. The architecture and contracts in Sections 19–24.
5. The initial build sequence in Section 27.

When an implementation choice would change what a learner sees, how support affects evidence, or what is considered complete, update this specification or record an explicit product decision. Do not silently add gamification, a chatbot, or an answer-revealing shortcut.

### 0.1 Decision language

- **MUST:** required for V0.1 acceptance.
- **SHOULD:** expected unless there is a documented technical or usability reason.
- **MAY:** permitted, with no V0.1 dependency.
- **Deferred:** excluded from V0.1 even if the architecture leaves room for it.

### 0.2 Scope of authority

This specification defines product and implementation intent. It does not claim that every suggested library API or hosting configuration will remain unchanged. Pin compatible dependency versions in the repository, verify them during implementation, and keep integration boundaries narrow.

---

## 1. Product vision and hypothesis

### 1.1 Vision

Help a beginner turn an English programming problem into an understandable, working Python program, then do the same reasoning in a new context with less help.

The platform teaches the path between six connected representations:

~~~text
Problem language ↔ Meaning ↔ Logic ↔ Pseudocode ↔ Code ↔ Execution
~~~

The connections must remain inspectable in the same workspace. The product is successful when a learner can explain why each meaningful line exists and transfer the pattern, not merely produce expected output.

### 1.2 V0.1 hypothesis

> A first-year programming beginner who initially does not know how to start can, with language mapping, problem decomposition, progressive hints, and one-step assistance, understand and complete a real Python program and later solve a structurally similar problem with less support.

V0.1 exists to test that hypothesis. Anything that does not help test it should be excluded.

### 1.3 Differentiation

Conventional practice often compresses learning into “read problem → type code → submit.” This product exposes the intermediate reasoning, provides real execution and trace replay, and records whether success was supported or independent. It does not treat answer correctness as proof of understanding.

### 1.4 Product outcomes

The learner should be able to:

1. Identify input, process, output, and constraints in a short English prompt.
2. Recognise the underlying computational pattern across different contexts.
3. Form a sequence of operations before being expected to write a full program.
4. Use Python syntax to implement those operations.
5. Predict and inspect execution, diagnose common errors, and repair code.
6. Complete a related problem with less code-revealing assistance.

### 1.5 Initial success study

After implementation, observe a small sample of first-year beginners. Give each learner an average-of-marks problem and a transfer problem about average temperatures. Record the initial “I do not know how to start” state, support used, whether the program runs, whether the learner can explain each line, and whether the transfer is completed without Next Step. Treat this as a product learning study, not a graded examination. The qualitative result is more important than a single completion percentage.

---

## 2. Target users and jobs to be done

### 2.1 Primary audience

Australian first-year Computer Science and Software Engineering students taking an introductory programming course, particularly learners new to Python or programming. The product is institution-neutral; it does not assume a specific university syllabus.

### 2.2 Primary situations

| Situation | Learner need | Product response |
|---|---|---|
| “I can read the English, but I cannot see the program.” | Translate words into input, operations, and output. | Keyword mapping, Problem Anatomy, Logic Canvas, pseudocode. |
| “I know the idea but cannot start coding.” | A visible first action. | Reasoning-based code zones, a relevant Hint, atomic Next Step. |
| “My program runs but I do not understand it.” | Connect code to execution. | Real output, execution trace, variable state, language-to-code links. |
| “I keep making the same loop mistake.” | A specific diagnosis and practice in context. | Misconception tag, rematch, boundary challenge. |
| “I solved this only because the site helped.” | Honest evidence and a chance to try again. | Supported completion, new-context rematch, less scaffolding. |

### 2.3 Secondary audience

The product owner and content author need a small, versioned authoring system with reliable tests. A future educator audience may require dashboards or course alignment, but those are deferred.

### 2.4 Accessibility and context assumptions

Design for desktop or laptop use in V0.1, including keyboard navigation, readable text, visible focus, reduced motion, and colour-independent status. English is the initial interface language. Students may have inconsistent internet access; a loaded session should keep working locally where practical, with an honest save status.

Directional interface controls use the shared chevron style ([decision 0014](docs/decisions/0014-directional-controls.md)). Authored pseudocode and rule symbols retain their mathematical and learning meanings.

---

## 3. Non-negotiable learning and UX principles

### P1. Flow based and step based learning

The learner experiences a short flow of varied micro-interactions and, within a problem, sees a clear sequence of reasoning steps. A step is a meaningful unit of thought or code. The interface must never dump an entire solution when the learner requests one next action.

### P2. Random experience, structured learning

Session order and interaction formats may vary within authored constraints. Skill prerequisites, coverage, rematches, and transfer are deliberate. Randomness is a presentation tool, not the curriculum.

### P3. Structure before the first blank editor

On a learner’s first exposure to a new problem pattern, show the problem structure or an explicit first reasoning prompt before a blank editor is the main demand. A near-plain editor is appropriate later at Independent and Transfer levels after the learner has already seen how to decompose the pattern. At any level, the learner can reopen structure.

### P4. Hint teaches thinking; Next Step advances action

Hint offers a selected kind of conceptual help and never silently edits code. Next Step examines the current state and supplies exactly one atomic programming action, with a brief reason. The two controls, their strength, and their evidence must remain distinct.

### P5. Assistance is adjustable and never punitive

Help is neither a reward nor a penalty. It is available on request. Repeated failure should trigger temporary support, not an abrupt permanent downgrade. Learners must be able to choose “I need more structure.”

### P6. Correct output and learning objective are separate

A solution may be functionally correct while omitting the concept the problem exists to teach. The interface must report both findings clearly and respectfully.

### P7. Real Python, real execution

The learner edits ordinary Python source and runs it. Code zones and mappings are visual overlays, not a custom language or mandatory slots. The trace must be generated from actual execution.

### P8. Deterministic first

Authored content, structural analysis, test results, and explicit rules drive V0.1. There are zero required LLM calls. A later LLM fallback may be considered only after deterministic behaviour is reliable and measurable.

### P9. Capability growth, not gamification

Show specific progress such as “can trace a loop independently.” Do not add XP, streaks, leaderboards, social comparison, or a synthetic overall percentage.

### P10. Learner agency and calmness

No time pressure on the main problem. Practice Timer is an optional, low-stakes elapsed-time mode for eligible short interactions: time counts up from 00:00, with no countdown, deadline, automatic timeout or automatic submission. The learner chooses when to finish. Elapsed time does not affect correctness, mastery or completion classification and is never a speed ranking or public comparison. Errors are opportunities to inspect state. The UI should reduce uncertainty without becoming an intrusive tutorial.

---

## 4. V0.1 scope and explicit exclusions

### 4.1 Required V0.1 content

- Python Foundations, restricted to prerequisites needed by the two primary topics.
- Topic 1: Variables and arithmetic.
- Topic 2: Loops, including recognition, tracing, construction, accumulation, boundaries, debugging, and transfer.
- Topic 3 (approved, decision 0007): Selection with `if`, `else` and the comparisons `> < >= <= == !=`, taught after loops. Its scope covers choosing a branch, returning to the main sequence and conditional updates inside a loop.
- Broader topics (approved, decision 0008): `while`, nested loops, string methods, slicing and f-strings; functions; dictionaries, tuples and sets; `try`/`except`, classes, and modules across several files. Each has a Python rule and a Basics problem, and one Combined workspace problem: while, nested loops, text, functions, dictionaries and tuples, try/except, classes and modules (decision 0008, stage 5). Sets are practised in Basics and Advanced, and modules across several files in Advanced. Advanced problems combine them.
- A small authored set sufficient to generate repeatable 10–15 interaction sessions and at least one complete workspace journey per topic.
- At least two distinct real-world contexts for each transfer pattern.

**Content sequencing:** Variables and arithmetic validate core mechanics. Loops validate whether the learning design handles richer computational reasoning. Selection completes the three core structures. Decision 0008 adds the broader topics above; `input()` and `elif` chains as a topic remain future topics.

**Guiding idea (decision 0007):** Programming is a tool for solving problems by breaking a complex problem into smaller levels and solving them step by step. Teach the three core structures from simple to complex:
- **sequence:** code runs top to bottom;
- **selection:** a condition chooses which lines run, then execution returns to the main sequence;
- **iteration:** lines inside a loop run repeatedly and update values.

### 4.2 Required V0.1 product surface

1. Welcome with a concise explanation and a “Try a 10-minute session” entry; no registration wall.
2. Learning Session with 10–15 mixed micro-interactions, controlled randomisation, at most three uses of the same interaction form in one session, and sparse optional Practice Timer use on eligible, already-practised short interactions.
3. Problem Workspace with language mapping, Problem Anatomy, a simple Logic Canvas, pseudocode, visual code zones, Hint, Next Step, Run, Stop, Reset, output/error teaching, trace replay, and separate functional/concept results.
4. Session Summary showing specific skill evidence, assistance level, what the learner can now do, and what to check next.
5. Learning event and evidence persistence with a guest path and a signed-in path.
6. Practice path (decision 0007), specified in Section 5.5.

### 4.3 Explicit V0.1 exclusions

No ChatGPT-style tutor; LLM problem generation; open-ended AI grading; C, Java, or C++; multiplayer, friends, leaderboard, streak, XP, or large skill tree; UQ/UNSW course synchronisation; teacher dashboard; full mobile optimisation; live breakpoint debugger; long-horizon machine-learning recommender; content management UI; or unrestricted package installation within the Python runtime.

Do not build these as empty navigation items or placeholder buttons.

### 4.4 Release boundary

V0.1 is not complete because four pages render. It is complete when a newcomer can perform the full learning loop, the runtime and Stop control are real, supported completion is distinguished from independent completion, and the acceptance tests pass.

### 4.5 Initial content inventory: proposed minimum

Author at least two Variables/Arithmetic workspace problems, three Loops workspace problems (construction, accumulation, boundary debugging), and two transfer counterparts in genuinely different contexts. Author at least 19 single-concept Practice path problems, one per Python rule (Section 5.5). Author at least six Advanced problems using functions, dictionaries, classes and several files (Section 7.7, decision 0008), and one Basics problem per new Python rule. Author at least 18 reusable micro-interaction instances spread across the forms in Section 7, with enough eligible items at each prerequisite stage to assemble a valid 10–15 item session without exceeding the form cap. Count a transfer counterpart as a separate problem, not a change of numbers in the same prompt. This is a minimum content gate; learner testing may show that more authored variants are needed before a wider release.

---

## 5. Core learner journey and page contracts

### 5.1 Welcome

The page explains, in plain English:

> Read problems differently. Spot what the problem gives you. Turn it into programming logic. Build real code. Run it. Understand why it works.

Primary action: **Try a 10-minute session**. A learner can begin without registering. If persistence beyond the current device is offered, explain it only when useful. Avoid a long onboarding carousel.

**Homepage (approved, decision 0011 §3 as revised in PROMPTS 42–48):**

- It uses the same dark style as the practice pages. A slim top bar shows Continue links only when there is saved work, plus **Practice path**.
- **Quick Start:** one sentence, the length of a practice, **Start Quick Practice**, and a smaller picture of the real Quick Practice page. The whole box starts Quick Practice. Length and topics are chosen inside Quick Practice.
- **Staged training:** laid out like Quick Start. Stage buttons and a main **Open** button for the stage shown are on the left. Pictures of the real Basics, Combined and Advanced pages are on the right; they can be swiped or paged.
- **What each stage offers:** while the stage name stays at the top, three short scripted demos per stage show one feature each, with a pretend mouse pointer and a few words of explanation.
  - A demo plays once when it comes into view and can be replayed.
  - With reduced motion it is a still picture with numbered steps.
  - The demos are illustrations: nothing is run or recorded.
- **Every topic, in order:** a flat road from Quick Practice through every Basics topic to Combined and Advanced. Each topic's stone shows a small piece of Python. On wide screens the road draws itself while scrolling and its stops pop up as they are reached. Above the road are the topic and problem counts, a legend, and a link to the next topic. Under each stop is its size, or plain counts of what is finished on this device. A topic glows when its Basics problems are finished on this device. It shows no percentages.
- Motion is short and is off when the system asks for reduced motion. Nothing is drawn tilted.
- The account and data controls stay in the footer, and the full panel is on `/data`.

**Acceptance:** A new visitor reaches a meaningful first interaction in at most two actions; no account is required.

### 5.2 Learning Session

The session presents one active task at a time, with quiet progress orientation (“8 of 12”) and no grade framing. Each task has an explicit goal and a short response loop. The sequence varies in form but follows prerequisites and coverage rules.

Example flow:

~~~text
Quick Select → Sequence → Prediction → Keyword Mapping → Bug Hunt
→ Manipulation → Problem Workspace → Prediction → Rematch → Transfer
~~~

The workspace may occupy more time than a micro-interaction. Ten minutes is an invitation and design target, not a hard cutoff.

*Owner-requested exception for new Quick Practice rounds ([decision 0017](docs/decisions/0017-twelve-scene-quick-practice.md), [decision 0018](docs/decisions/0018-student-test-quick-practice-refinements.md)):*
- A round starts with a one-time choice: **Continue with a timer** or **Continue without a timer**. The untimed choice has no clock at all.
- **Timed rounds (session policy v4).** Question 1 has 30 seconds, the two execution trees have 120 seconds each, and every other question has 60 seconds. The clock starts when the question appears and is computed from the saved start time. When it reaches zero, the question is recorded as timed out (not correct) and the round moves to the next question. An answer accepted before the deadline is never displaced. *Implemented in policy v4 and confirmed by the product owner on 7 December 2026 (PROMPTS 79). It widens the narrower decision 0017 exception below.*
- **Saved policy v3 rounds** keep the narrower exception: 30 seconds for the answer bubbles and 60 seconds for ordering code. At zero the scene pauses and offers **Try again** or **Continue without a timer**. The countdown uses a fixed deadline, so a slow page cannot stretch it.
- **Unchanged in both:**
  - time never affects correctness of a later answer, skill evidence, scaffold level, completion classification or any ranking (round answers create no skill evidence);
  - the Problem Workspace, the challenge and the Practice path stay untimed.

**Starting and presentation (approved, decision 0011):**

- **Start Quick Practice** begins a new practice every time, opening its first task in one click.
- An unfinished practice is kept and offered as **Continue your last practice**.
- **New practice** in the practice page's top bar asks for confirmation first.
- **Rounds since [decision 0017](docs/decisions/0017-twelve-scene-quick-practice.md):** every new Quick Practice round has exactly **12 questions**, mixed across topics. The finish page offers another round at **Basic**, **Intermediate** or **Hard**; only the numbers grow more complex. The length and scope options below apply only to practices saved under policies v1 and v2.
- **Adjust**, inside Quick Practice under **New practice ▾**, offers 10, 13 or 15 tasks and a Mixed, Variables or Loops scope. Options the authored pool cannot fill are shown disabled, with the reason. Mixed includes the short tasks for the broader decision 0008 topics; Loops includes only while and nested loops among them, and Variables includes none (decision 0011 stage 4).
- **Presentation of new rounds** ([decision 0017](docs/decisions/0017-twelve-scene-quick-practice.md) and [decision 0018](docs/decisions/0018-student-test-quick-practice-refinements.md); it replaces the decision 0013 presentation below for new rounds):
  - **One method per question, each used once, in prerequisite order:**
    1. recognise storage;
    2. order code;
    3. map language to code;
    4. predict output;
    5. find a bug;
    6. change a value and observe;
    7. trace a branch;
    8. trace a loop;
    9. place indentation;
    10. follow the control-flow tree;
    11. follow the variable-state tree;
    12. transfer the pattern.

    Each question has its own visual scene, without a shared bordered card. Progress reads "Question 5 of 12".
  - **The execution trees** show the full source beside a path that grows only along the correct choices. They are checked against the real Python worker's trace. If the trace is unavailable, they do not invent execution facts.
  - **A correct answer** shows a green check and **"Pass!"** for two seconds, then moves on. Motion is still under reduced motion.
  - **A wrong answer** never moves on. The learner retries. After three wrong answers an authored hint is offered. After five, the learner may skip with "We'll think about this later." A skip is recorded as skipped, never as success.
  - **The finish page** shows a reviewable list of the 12 questions with explanations, the replay levels, and the separate real-program **challenge**.
  - **Four question packs** ([decision 0021](docs/decisions/0021-more-questions-and-later-cloud-signup.md)): each method has four authored contexts, 48 questions in all. The first round on a device uses the first pack. Each later round on that device uses the next pack, so consecutive rounds do not repeat questions. Every program was checked in real Python, and the tracing questions still open only when the browser's real trace agrees. Rounds saved under the earlier scene revision keep their original questions.
- **Presentation of practices saved under policy v2** (revised by [decision 0013](docs/decisions/0013-quick-practice-rhythm.md)):
  - a practice opens with a **Warm-up** of five one-tap questions on basics;
  - progress is a thin segmented bar with quiet orientation ("Task 5 of 13");
  - each task is one card with one heading. Its form has its own action: tap, sort into groups, click in the code, change a value in the code, type the output, or order cards. Tasks without a typed answer check themselves once every answer is given;
  - a right answer gets a brief reveal of why, and a wrong one gets "Not quite" with retry. In the Warm-up only, a correct answer automatically animates to the next question after that reveal; an incorrect answer stays on the question, marks it and its card red for three seconds, then gives the card a small horizontal shake. Left and right chevrons beside the question allow manual review and movement after an answer. Motion is off under reduced motion. Other tasks remain learner-advanced;
  - task-level **Previous task** and **Next task** use persistent left/right chevrons without visible text. They retain accessible names and keyboard operation. The left chevron is disabled on the first task; the right chevron is disabled until continuation is available. On the last task, the right chevron is named **Finish session**;
  - the first practice may present three adjacent authored tasks in one small story when they share a context and pattern: connect roles, predict output, then build the working code order ([decision 0015](docs/decisions/0015-quick-practice-mini-scene.md)). The story is presentation only and does not change session assembly, answers or evidence;
  - the finish offers the practice's **challenge**, a real program to write, as well as capability cards and a **Shuffle a new practice** action.
- None of this is a score, and all motion is off under reduced motion.

**Acceptance:** A generated session contains 10–15 task instances, no interaction form appears more than three times, and a learner can always see what the next action is. A new round ([decision 0017](docs/decisions/0017-twelve-scene-quick-practice.md)) contains exactly 12 questions, each of the twelve methods once, in the prerequisite order.

### 5.3 Problem Workspace

The problem, the learner’s reasoning, code, and runtime stay in one page. See Section 8 for detailed behaviour.

**Acceptance:** A learner can move from reading the prompt through Run, Debug, Verify, and Transfer without navigating to separate hint, editor, or output pages.

### 5.4 Session Summary

Display capability statements, not a percentage:

~~~text
REPETITION
Recognise a repeat pattern     Reliable
Trace execution                Developing
Build a loop                   Supported
Debug a boundary               Exploring
Transfer the pattern           Needs another attempt

What you can now do
You can identify a collection that needs repeated processing.

What to check next time
Check the final index before running the loop.
~~~

Show when code-revealing help was used without shaming. Give one clear next action or rematch. Do not expose raw response-time comparisons or surveillance-style metrics.

### 5.5 Practice path (approved, decision 0007)

The Practice path is an ordered, learner-navigable list of problems. It sits alongside the Learning Session, which is unchanged.
- **Default.** It opens on the first unfinished single-concept problem. The default order follows the guiding idea: sequence → variables → arithmetic → output → text → lists → loops → selection.
- **Switch.** A Basics / Combined / Advanced switch chooses between:
  - Basics: single-concept problems, one Python rule each;
  - Combined: workspace problems with at least two concepts;
  - Advanced: harder problems using functions, dictionaries, classes and several files, presented as in Section 7.7 (decision 0008).
- **Picker.** "Choose problem" opens a grouped list and closes after a choice. Nothing is locked.
- **Status.** The only status is not started or completed. No percentage, stars, streak, ranking or comparison.

**Single-concept problems** are syntax practice. Each has:
- a starter;
- pseudocode for the whole program, laid out like code (Section 8.6, decision 0008 §5);
- an exact expected stdout;
- a concept check that the targeted rule was used.

Completing one records completion only. It does not change skill state or scaffold level, and it is not evidence of independent authorship (Section 7.6).

**Combined problems** use the Problem Workspace and its full evidence rules. **Advanced problems** use the presentation in Section 7.7 and record completion only, with a flag when the reference answer was viewed.

**Python rules** show only the rules each problem declares that it uses (decision 0008).

**Acceptance:**
- A new visitor reaches the first single-concept problem in at most two actions.
- The switch and picker work by keyboard.
- Completion status survives reload on the same browser.

---

## 6. Curriculum and skill taxonomy

### 6.1 Unit of learning

The stable unit is a **Skill**, under a **Topic**. A chapter is a navigation grouping only. Each problem has one primary skill and may have secondary skills. Content, events, and learner evidence refer to stable skill IDs.

### 6.2 V0.1 skills

| Topic | Required skill IDs | Example evidence |
|---|---|---|
| Python Foundations | python_read_assignment, python_read_output, python_predict_execution | Predict the state after an assignment or the value printed. |
| Variables and arithmetic | identify_information_to_store, create_assignment, update_value, trace_variable_state, store_calculated_result, print_result | Mark inputs, write assignments, store a calculated value, explain output. |
| Loops | recognise_repetition, identify_loop_start_stop_update, trace_iterations, construct_loop, collection_iteration, accumulator_update, detect_boundary_error, transfer_repetition_pattern | Identify “every,” trace a loop, build accumulation, catch an extra iteration in a new context. |
| Selection (decision 0007) | compare_values, choose_branch, return_to_main_sequence, conditional_update_in_loop | Predict which branch runs, write if/else, show that lines after the if still run, count or update inside a loop only when a condition holds. |

IDs are implementation examples to freeze in the initial content registry. Renaming an ID requires a migration for stored evidence.

### 6.3 Evidence dimensions

For each skill, record evidence across:

1. **Concept:** Does the learner understand the underlying idea?
2. **Execution:** Can the learner track state and output?
3. **Decomposition:** Can the learner turn the prompt into operations?
4. **Implementation:** Can the learner express the operations in Python?
5. **Debugging and transfer:** Can the learner repair a mistake and apply the pattern elsewhere?

Not every task measures every dimension. Each task must declare what it measures.

### 6.4 Pattern and context

Store a pattern ID separately from context ID. For example, “accumulator_loop” may appear as student marks, café traffic, sensor readings, or shopping-cart totals. A context change must alter the language and surface data while preserving the underlying computational pattern. Changing only numeric constants does not count as transfer.

---

## 7. Session and interaction system

### 7.1 Content/rendering separation

An authored concept or problem is independent of its interaction renderer. The same skill target may be expressed through different supported forms. Renderers do not carry curriculum logic in their UI code.

### 7.2 V0.1 interaction forms

Implement a compact set that covers the learning objectives:

| Form | Learner action | Evidence target |
|---|---|---|
| Quick Select | Choose a computational signal or operation. | Recognition. |
| Sequence / Code Arrange | Arrange authored steps or rectangular code-line cards in execution order; Code Arrange also requires meaningful indentation depth. | Logic construction/decomposition; distinct from syntax recall. |
| Prediction | Predict output or a variable after execution. | Execution. |
| Keyword Mapping | Link prompt phrases to roles or code operations. Group sorting supports dragging phrases into role zones, with a keyboard-accessible select-then-place path (decision 0013). | Language mapping. |
| Bug Hunt | Identify a specific defect or boundary issue. | Debugging. |
| Manipulation | Adjust a value, loop bound, or logic piece and observe consequences. | Causal understanding. |
| Problem Workspace | Build and run a real program. | Implementation and explanation. |
| Rematch/Transfer | Solve the same pattern in a different context with less assistance. | Independence and transfer. |
| Warm-up (decision 0013) | Answer five quick one-tap questions on basics at the start of a practice. Policy v2 practices only; new rounds have no Warm-up. | Orientation only; no skill evidence. |
| Twelve-scene round ([decision 0017](docs/decisions/0017-twelve-scene-quick-practice.md)) | Twelve short questions, one per method: storage, code order, language mapping, output prediction, bug finding, value change, branch trace, loop trace, indentation, control-flow tree, variable-state tree, transfer. | Recognition and tracing on supplied code; not evidence of writing code independently. |

Practice Timer is an optional presentation mode over an eligible short interaction, not a new form or curriculum item. It starts at 00:00 and counts up. There is no countdown, deadline, automatic timeout or time-triggered submission. The learner chooses **Finish task**, which freezes elapsed time; do not call that control Stop, which terminates Python execution. Timing is orientation and optional bounded learning metadata, not pressure. Eligibility requires prior untimed orientation/practice; sparse use must retain an untimed help path. Elapsed time cannot affect correctness, mastery, completion classification or public comparison, and must not produce speed rankings or shame language. Engineering limits on Python execution remain separate and unchanged.

### 7.3 Session assembly algorithm

**Proposed default for V0.1:**

1. Choose a target topic and a small set of skills based on recent evidence or a first-session default.
2. Include recognition/decomposition before implementation for an unseen pattern.
3. Include at least one prediction or trace task before or after workspace work.
4. Include exactly one substantial Problem Workspace item in a standard session. *Amended by [decision 0013](docs/decisions/0013-quick-practice-rhythm.md):* the workspace is not a task but the practice's **challenge**, chosen by the same rules and offered on the finish page after the short tasks. Its evidence is recorded against the practice. The first task is a Warm-up of five one-tap questions, which creates no skill evidence. *Amended by [decision 0017](docs/decisions/0017-twelve-scene-quick-practice.md):* new rounds have no Warm-up. They are 12 fixed-order questions, and the challenge remains after the round.
5. Prefer a new context for a rematch if the learner previously used code-revealing support.
6. Shuffle among eligible authored candidates using a stored session seed.
7. Reject a candidate if its inclusion would exceed three uses of a form, violate a prerequisite, or repeat the same prompt too soon.
8. End with a summary and one recommended next action.

Session size: 10–15 tasks; new rounds have exactly 12 ([decision 0017](docs/decisions/0017-twelve-scene-quick-practice.md)). A content shortage must fail visibly in authoring validation; do not silently fill with repeated clones.

### 7.4 Interaction feedback

Feedback should name the reasoning, not merely “correct/incorrect.” For a wrong prediction, show the relevant state transition. Do not move forward automatically after an error; allow review and retry. Practice Timer elapsed time must not change correctness, mastery or completion classification. Finish task is learner-controlled; there is no automatic timeout or submission, and no "too slow" feedback. *Exceptions for new rounds ([decision 0018](docs/decisions/0018-student-test-quick-practice-refinements.md)):*
- a correct answer moves on automatically after "Pass!";
- after an error the round still never moves on by itself;
- in a timed round, an expired clock records a timeout and moves on (see P10).

### 7.5 Deterministic first-session path

The first session uses an authored safe order with a known seed so the onboarding experience is reproducible. Later sessions may vary within the assembly constraints; each later Start Quick Practice uses a new seed (decision 0011). Store the seed and selected content version for debugging and analytics.

### 7.6 Syntax Recall and Logic Construction: approved M2.1 priority

Help beginners learn how to think and how to get started. Syntax Recall (recognising/recalling Python syntax) and Logic Construction (ordering actions, placing loop bodies, choosing indentation and tracking state) are distinct learning demands. Providing the complete set of code lines is acceptable during early syntax training; success arranging supplied lines is not evidence of independent syntax recall or unaided code authorship.

**Code Arrange** extends Sequence using simple rectangular cards, scrambled initially, with visible vertical positions and indentation lanes. Each card represents an authored ordinary Python line. Learners can Move up, Move down, Indent and Outdent through keyboard-accessible explicit controls; optional dragging must never be the only path. No Scratch-style jigsaw shapes, automatic correct-answer snapping or compulsory mascot is required. Allow incorrect order/indentation, inspection and revision rather than forcing a perfect move sequence or revealing the answer after one error.

**Play** deterministically assembles the learner's arrangement into Python source and uses the existing dedicated Pyodide worker and bounded real trace replay. Highlight the executing card/source line, relevant variables and stdout from actual recorded events; loop cards may highlight repeatedly. Preserve the trace's pre-line state meaning. Invalid Python shows its real syntax/indentation error with a safe card/location link where available; executable but logically wrong source runs and shows its real result. Neither outcome automatically reveals the solution. Allowed replay controls are Play, Pause, Previous, Next and Restart replay; no live breakpoints, step over/into, call-stack UI or watches.

M2.1 was the first M2 implementation priority: Code Arrange order/indentation, real Play visualisation, Practice Timer, then integration with the existing interaction architecture. Initially reuse frozen Foundations/Variables, simple iteration and student-marks accumulation content, with no new curriculum family. This priority precedes Focus Mode and optional workspace refinements; it does not remove the other required interaction forms. M1.3 records this decision only; implementation requires the next approval.

### 7.7 Advanced problem page (approved, decision 0008; replaces the five-step presentation of decision 0007 Amendment A)

1. **Problem**, with examples.
2. **Think it through: how a person would solve it.** The authored solution in words, one sentence per card: values to keep, what to do, what to print. The learner orders the cards with buttons or the keyboard; dragging is optional. **Check order** explains the first problem it finds. **Show the correct order** restores the authored order in one action, without penalty.
3. **Plan: pseudocode** that follows those sentences, in a small area at the top of the code side, above the editor, no more than a quarter of its height. It stays blurred and locked until the sentences are in order or the learner chooses Show the correct order; it then unlocks and is highlighted (decision 0008 §5).
4. **Code.** The learner writes the code; problems with several files show one tab per file.
5. **Run** executes every authored test case, including edge cases, in the real Python worker, under the same limits. Each test replaces only the given data. A pass-by-pass variable table from the real trace is shown when the program has a loop.
6. **Reference answer.** After at least one Run, the learner may choose **Show reference answer**. Completion after viewing it is recorded and shown separately from completion without it.

Advanced completion needs every test case and the idea check to pass. It is not skill evidence. Advanced offers no Hint or Next Step.

---

## 8. Problem Workspace: detailed UX contract

### 8.1 Desktop layout

**Guided focus (decision 0008 §4–§5):** the Problem area is highlighted from the start and stays highlighted. Other areas are dimmed but usable. A cue invites the learner to the next area in the page's order, and choosing an area highlights it. The code area shows its cue on hover and stays highlighted once chosen. The results area appears and is highlighted after Run. An "All bright" switch in the Plan bar of every problem page (beside "Focus on a step" on Combined) turns the dimming off and is remembered on this browser. It is presentation only, never a compulsory wizard.

**Results area:** on every problem page, the results under Run can be collapsed and expanded, and their border can be dragged or moved with the keyboard to change their height (decision 0008 §5).

**One layout for every problem page (approved, [decision 0010](docs/decisions/0010-unified-problem-pages.md)).** Basics, Combined and Advanced use the same names, controls and positions:
- the problem's title and ✓ status in the top bar;
- on the left: Problem, Think it through (where the page has it), Python rules;
- on the right: Plan (All bright · Hide plan), a Code bar with a ⋯ menu (Reset code, and Restore code from before reset, each confirmed first), the editor, Run · Stop (always shown, greyed out when nothing runs), then the Results tabs with Collapse ▾;
- Next problem → in the results bar after completing.

Hint and Next Step stay on Combined only, the reference answer on Advanced only, and Step Through on Combined only.

**Optional workspace layouts (decision 0022):** On first entry through Practice path, learners choose from three previews; Two columns is highlighted by default. The browser remembers the choice and hides the chooser. Change layout remains available without changing learning or runtime state. See [the presentation decision](docs/decisions/0022-cognition-first-workspace-presentation.md).

Use three persistent conceptual regions:

- **Left: Problem and meaning.** Prompt, phrase mapping, Problem Anatomy, and current goal.
- **Centre: Plan and code.** Logic Canvas/pseudocode as expandable layers, Monaco editor, code zones, Hint/Next Step controls near the editor, and Run/Stop/Debug/Reset.
- **Right: Context or runtime.** Shows the chosen Hint, “Why this step?”, execution output, teaching error explanation, test results, or trace variables depending on state.

Responsive collapse on smaller screens is permitted, but full mobile optimisation is deferred. Do not send the learner to another route to inspect a hint, output, or trace.

### 8.2 Workspace state flow

~~~text
READ → ANALYSE → MODEL → PLAN → BUILD → RUN → DEBUG → VERIFY → TRANSFER
~~~

The flow is a set of available layers, not a mandatory wizard. Guided learners see more layers by default. Familiar learners can proceed from Read to Build and reveal other layers when stuck. Transfer learners can begin at a near-plain editor, with structure one action away.

### 8.3 Interactive prompt mapping

Authored phrase spans have semantic roles such as data/collection, aggregation, calculation, repetition, condition, output, and constraint. Selecting a phrase shows its meaning and highlights related Logic Canvas nodes, pseudocode steps, code ranges, and trace lines where known. Selecting a code range or logic node should highlight the corresponding prompt phrase.

Scaffold presentation:

| Level | Prompt treatment |
|---|---|
| 1 Guided | Key phrases visibly underlined and clickable. |
| 2 Supported | Text appears ordinary until hover/focus or selection. |
| 3 Independent | No automatic visual marking; learner can choose Analyse. |
| 4 Transfer | Plain prompt; learner can request structure if needed. |

The mapping must be available to keyboard users through focusable phrase controls or an equivalent list.

### 8.4 Problem Anatomy

The four canonical fields are **Input**, **Process**, **Output**, and **Constraints**. At Guided level, the system provides starter entries. At Supported level, the learner completes or confirms them. At Independent/Transfer, they are hidden by default but can be opened. Missing constraints may correctly be “none stated.”

At least one V0.1 workspace problem must let the learner mark a phrase as Input, Process, Output, or Constraint and convert those annotations into a draft plan. The conversion may use authored rules; it must not invent semantics from arbitrary prose.

### 8.5 Logic Canvas

The canvas represents operations and data flow in a simple, accessible sequence or graph. For average:

~~~text
marks ─→ SUM ────┐
                 ├→ DIVIDE → average → PRINT
marks ─→ COUNT ──┘
~~~

For V0.1, support the small node set needed by variables/arithmetic and loops. The learner can inspect, rearrange, or add authored operations where the problem allows. The canvas must remain usable without drag-and-drop through buttons or keyboard controls. It maps to pseudocode and code intentions; it does not auto-generate an entire answer on opening.

### 8.6 Pseudocode

Pseudocode states actions in ordinary words (“For each mark, add it to total”), linked to phrase and code mapping IDs. It may be revealed through Hint or plan view. It must not be the full Python solution disguised as prose.

Pseudocode uses one shared layout on Basics, Combined and Advanced pages (decision 0008 §5): one action per line, `←` for keeping a value, a line ending in `:` that opens a block, and the block's lines indented under it, like code. It stays in words, not Python syntax. Combined pseudocode leaves the given values in the prompt. Basics pseudocode never repeats a line of a correct answer, so writing the practised rule stays the learner's job.

### 8.7 Visual code zones

Zone labels derive from the problem’s reasoning graph: for example Variables/Calculation/Output, or Setup/Repetition/Output. They are editor decorations or adjacent UI. They MUST NOT be inserted into the saved Python source as mandatory comment lines or enforced syntax positions. Code that uses a valid alternative layout remains valid.

The zones fade or disappear with higher scaffold levels. If code is reorganised, mapping and zone presentation update where possible; an uncertain mapping should be omitted rather than shown incorrectly.

*Implementation note (2026-12-06, [decision 0012](docs/decisions/0012-visual-code-zones.md)):* in the problem workspace, zones are shown both as the plan's step chain beside the editor and as inline labels at the end of each recognised line (for example "◂ Input"). The labels are editor decorations only and show at the Guided and Supported levels.

### 8.8 Focus Mode

“Focus on current step” temporarily dims unrelated regions and shows a single current goal plus its relevant prompt phrase and code area. Exiting Focus restores the full workspace. It is a visual simplification, not a separate step gate. At least the Guided workspace should support it.

### 8.9 Runtime pane behaviour

After Run, the right pane switches to Runtime and shows stdout, stderr/exception, run status, then functional and concept results. Errors have a short “What this means” explanation and an “Inspect” prompt. The raw Python exception remains visible. After Debug, the pane switches to trace controls and variable state while the prompt/code mapping continues to work.

### 8.10 Reset behaviour

Reset restores the authored starter source for the current problem after a clear confirmation when unsaved edits exist. It must not erase attempt history or evidence. The learner can undo or retrieve the last pre-reset snapshot during the current attempt.

---

## 9. Hint system

### 9.1 Single entry

The workspace exposes one control named **Hint**. It opens a menu of help types:

1. Python tools.
2. Variables needed.
3. Programming logic.
4. Pseudocode.
5. Code structure.

These levels differ in strength; they are not five separate floating buttons.

### 9.2 Hint content contract

Every hint is authored for a problem or reusable skill and has a learning goal, text, possible example, assistance strength, and any linked mappings. A Python tool hint may explain a function’s purpose, arguments, and a small neutral example. A logic hint can ask the learner what operation is needed. A code-structure hint may show a skeleton but should avoid inserting exact answer code.

Hints never alter the editor. They are available repeatedly and are not spent like a currency. The interface must not invent a fabricated generic hint when authored content is missing.

### 9.3 Hint sequencing

The learner chooses a category. The system may recommend a lower-strength relevant category first based on current state, but it cannot prevent choosing more structure. Log the category revealed, not merely a boolean “hint used.”

### 9.4 Assistance classification

Documentation-style tool lookup is low assistance. Pseudocode and code structure are stronger. Next Step is always code-revealing assistance. These distinctions affect the completion label and later rematch choice.

---

## 10. Next Step Engine

### 10.1 Product contract

Next Step is available near the editor. One press may change the source by **one atomic programming action** only. The action is determined by the current code and the authored step graph, not by copying the next line of a reference answer. It must preserve learner code unless the learner explicitly accepts a targeted repair.

Examples:

| Current state | Permitted next action | Not permitted |
|---|---|---|
| One of two input assignments exists. | Add the second assignment, using valid learner names where possible. | Add all remaining calculation and output. |
| “result = a +” is unfinished. | Offer a repair/completion of that expression. | Jump to print. |
| A calculation works but result was not stored. | Suggest or insert a result assignment. | Declare the problem complete on output alone. |
| Runtime output is wrong. | Direct learner to Debug/inspect, or make one precise repair if confidently diagnosed. | Continue blindly along a canonical solution. |

### 10.2 Atomicity definition

An atomic action creates or repairs one semantic step node: one variable assignment, one operation, one output action, or one loop construct. For a block statement, the minimal syntactically valid shell may include an indented placeholder, but the explanation counts it as one structural action and the placeholder must not be mistaken for completed logic. A Next Step result has exactly one step ID and one “why” explanation.

### 10.3 Analysis priority

1. Capture current source and editor selection.
2. Parse with Tree-sitter Python.
3. Detect incomplete syntax and offer repair of the current thought first.
4. Detect a known runtime-blocking issue from the latest run, if current source still matches that run.
5. Recognise completed semantic steps, including reasonable variable-name alternatives.
6. Evaluate authored prerequisites and identify the earliest unmet step.
7. Plan one insertion or targeted edit at a safe location.
8. Preview/commit the edit through Monaco with undo support.
9. Re-parse and assert that no unrelated source was changed.
10. Show “Why this step?” with the related prompt/logic mapping and record before/after snapshots.

If parsing or semantic confidence is insufficient, do not guess and overwrite. Offer a relevant Hint, highlight the uncertain area, and allow the learner to continue manually. Unknown but functionally valid solutions must remain usable.

### 10.4 Step graph and semantic recognisers

Each problem declares step IDs, prerequisites, objective links, and one or more recognisers. Recognisers must be structural where possible (for example, assignment from addition of two existing values), not exact-string matches. Variable renaming, spacing, comments, and harmless reordering should not break recognition. Tree-sitter answers “what structure exists”; runtime tests answer “does it work”; the step graph answers “was the intended concept practised.”

### 10.5 Why panel and reflection gate

After insertion, show a short reason, visible for approximately 3–5 seconds and remaining accessible on demand. Do not force an animation delay. If a learner rapidly requests a third consecutive Next Step without meaningful manual work, a lightweight Reflection Gate may ask one simple conceptual question before revealing the next action. It is not punitive, cannot trap the learner, and must be accessible. The event is logged as a support signal.

### 10.6 Completion and evidence effect

A learner may use Next Step as often as needed. An attempt with code-revealing Next Step is labelled Supported or Guided Independent according to the extent of support; it is not labelled Independent. The session planner should later offer a same-pattern, new-context rematch. Completion does not erase the learning value of the supported attempt.

---

## 11. Adaptive scaffolding

### 11.1 Four presentation levels

| Level | Name | Default presentation |
|---|---|---|
| 1 | Guided | Visible phrase cues, filled Anatomy, code zones, accessible Hint and Next Step. |
| 2 | Supported | Phrase cues on hover/focus, unfilled or confirmable Anatomy, zones without answer tokens, help closed by default. |
| 3 | Independent | Near-plain editor with light orientation, Hint collapsed, Next Step as an escape hatch. |
| 4 | Transfer | Plain prompt and editor after prior orientation; no automatic zones/pseudocode, subtle Hint, support on request or stuck signal. |

Scaffold level is per skill/pattern, not per chapter or account. A learner may be independent in variables and guided in loops.

### 11.2 First exposure rule

Level 3 or 4 must not be assigned to a learner’s first encounter with a new pattern merely because they completed another topic. Before first code entry, show an explicit problem anatomy or one clear first-action prompt. Thereafter, an independent or transfer task may start with a plain editor because the learner has already seen the structure, and “I need more structure” remains available.

### 11.3 Decision inputs

Use recent evidence for the target skill/pattern: problem decomposition quality, functional and concept results, support usage by strength, successful transfer, and repeated misconceptions. Do not promote on a single correctness streak or lower a level after one failure.

### 11.4 V0.1 transition rules: proposed default

- Start an unseen pattern at Guided.
- Move from Guided to Supported after at least two successful, distinct attempts including an independently identified input/process/output, with no Next Step on the most recent attempt.
- Move to Independent after successful functional and concept checks on two distinct problems, including at least one without code-revealing support and one in a different context.
- Offer Transfer after an Independent attempt; use a different context and reduced cues.
- Keep a stable level after a single failure. After two repeated misconception events, offer temporary Anatomy/Hint/Focus and a targeted rematch.
- Reconsider the stored level only after a broader recent evidence window, and never hide requested help.

These are conservative defaults, not a psychometric claim. Implement transitions as a pure, tested policy module so the thresholds can change without rewriting the UI.

### 11.5 Stuck signals

Possible signals: extended inactivity after the prompt, repeated failed runs with the same error, repeated deletion/retyping, or repeated Next Step use. V0.1 should use only signals it can measure reliably and privately. A stuck signal may offer “Need a hint?”; it must not trigger automatic source edits.

### 11.6 Assistance dependency

Track a per-attempt profile: mapping opens, hint category reveals, pseudocode view, code structure view, Next Step actions, and any full-solution exposure (none in V0.1). Summaries may describe the assistance used. Do not collapse all help into one count or expose a falsely precise “dependency percentage” to learners.

---

## 12. Real Python editor, runtime, and debug

### 12.1 Editor

Use Monaco Editor as a client component with a single ordinary Python text model per attempt. Required: syntax highlighting, line numbers, accessible text editing, error markers, selected-line decoration, semantic mapping highlights, visual zones, programmatic edits with undo, and explicit save status. Monaco’s edit and decoration APIs support these patterns; integration must be tested against the pinned version. [Monaco model API](https://microsoft.github.io/monaco-editor/typedoc/interfaces/editor_editor_api.editor.ITextModel.html).

Preserve student source exactly when adding visual guidance. Source snapshots exclude decorations and overlays.

### 12.2 Runtime architecture

Run Python in Pyodide in a dedicated module Web Worker, communicating with the UI via typed messages. The worker executes code, captures stdout/stderr, returns structured exceptions, and runs authored functional tests. Keep Python off the UI thread. Pyodide documents its web worker model. [Pyodide web worker guide](https://pyodide.org/en/stable/usage/webworker.html).

The worker is an execution and responsiveness boundary, not a claim of a hardened security sandbox. Never place service secrets or other users’ private data in the browser or worker.

### 12.3 Run contract

Each Run gets a unique run ID and an immutable source snapshot. Show loading/ready/running/finished/stopped/failed states. Capture stdout with an explicit size cap, report truncation, and preserve the original exception class and message. Tests execute in fresh, isolated program state so one test does not contaminate another. A new run supersedes stale messages from previous workers.

**Proposed safety defaults:** cap normal execution time per run and per test; cap output bytes and trace events; show a clear “Program ran too long” or “Output limit reached” state. Use configurable constants and verify on target browsers. An infinite loop must never freeze the editor.

### 12.4 Stop contract

V0.1 Stop terminates the active worker, invalidates its run ID, and creates a clean worker for the next run. Stop must work on an infinite loop. Do not present a cosmetic Stop button. The web platform’s Worker terminate operation ends the worker immediately. [MDN Worker.terminate](https://developer.mozilla.org/en-US/docs/Web/API/Worker/terminate). SharedArrayBuffer-based cooperative interruption is deferred.

### 12.5 Input and dependencies

V0.1 authored tasks must have explicit execution contracts: fixed starter data, harness-provided variables, or bounded stdin fixtures. The UI must tell the learner which contract applies.

**Edge-case datasets (decision 0007).** A combined problem may declare one given-data line plus authored edge-case datasets.
- An edge-case check replaces only that line's right-hand side, then runs the source in the same worker under the same limits.
- If the learner edited or removed the given-data line, edge cases do not run. The UI explains why, and the main Run is unaffected. Do not support arbitrary interactive input waits or arbitrary package installation in V0.1.

### 12.6 Teaching errors

Show raw Python error and a short authored explanation for high-frequency beginner errors (for example NameError, SyntaxError, TypeError, ZeroDivisionError, IndexError). A pedagogical misconception tag is separate from the technical exception. An IndexError during a loop can indicate an off-by-one boundary; the system must only attach that tag when the code/range evidence supports it.

### 12.7 Debug: execution trace replay

Debug runs the actual Python program once under instrumentation such as sys.settrace, records bounded line/call/return/exception events and serialisable local values, then lets the learner replay the trace with Previous, Next, and Play/Pause. Highlight the executed source line, show variable state at that event, and preserve the prompt-to-code mapping. The trace is a replay of a real run, not a live paused debugger. Large or unserialisable values must be abbreviated safely.

A per-iteration table view of the same recorded trace is permitted (decision 0007); it groups real events and never fabricates rows. The trace renderer must distinguish “variable not created yet” from a variable with value None. The UI must state when trace collection was capped. No live breakpoints, step into/over/out, watches, or call stack control in V0.1.

### 12.8 Assessment

**Functional result:** authored runtime tests for observable behaviour.  
**Concept result:** structural/semantic checks against the problem’s learning objective.  
**Completion:** both required results pass.

Example: print(a + b) may produce the correct number, while “store the result in a variable” remains incomplete. Report “Your output is correct; one learning goal is still missing,” then explain the missing concept. Do not call a valid alternative Python solution “wrong” because it ignored visual zones.

---

## 13. Content model and authoring contract

### 13.1 Repository-owned content

Problem definitions, phrase mappings, reasoning graphs, pseudocode, step graphs, hints, misconception rules, test fixtures, and transfer relationships live in version-controlled typed files under /content. They are reviewed like code. V0.1 does not require a database-backed content management system.

Every published item has a stable ID, schema version, and content version. A running attempt refers to the exact content version used at its start. Changing a step graph or expected test result produces a new content version; previous attempts retain their historical interpretation.

### 13.2 Required entities

| Entity | Required fields | Purpose |
|---|---|---|
| Topic | id, title, order, skillIds | Navigation and content grouping. |
| Skill | id, title, dimension, prerequisites, patternIds | Atomic capability tracked over time. |
| Pattern | id, description, prerequisiteSkillIds, transferContexts | Shared computation independent of story. |
| Problem | id, version, title, prompt, topicId, patternId, contextId, primarySkillId, secondarySkillIds, scaffold policy, execution contract | Authored learning task. |
| ProblemMapping | id, phrase span or exact phrase anchor, role, logicNodeIds, stepIds, optional code recogniser | Bidirectional meaning link. |
| ProblemStep | id, goal, prerequisites, semantic recogniser, optional safe edit plan, explanation, objectiveIds | Unit of Next Step and concept assessment. |
| Hint | id, category, strength, text, linkedStepIds, optional neutral example | Progressive help. |
| FunctionalTest | id, fixture, expected observable output, timeout, visibility | Behavioural check. |
| ConceptObjective | id, recogniser, explanation, required flag | Intended learning check. |
| MisconceptionRule | id, evidence predicate, explanation, relatedSkillId, remediationProblemIds | Pedagogical diagnosis. |
| InteractionTemplate | id, renderer, skillIds, prompt data, answer rule, feedback, time mode | Reusable micro-interaction. |

Store text and mappings so authors can validate them without launching the app. Mapping spans should use stable anchors with validation against prompt text; a modified prompt must fail validation if it breaks a mapping.

### 13.3 Illustrative typed problem definition

The following is a schema example, not a mandate to hard-code this exact task. It shows the level of completeness required of authored content.

~~~ts
type ProblemDefinition = {
  id: string;
  version: number;
  topicId: string;
  patternId: string;
  contextId: string;
  primarySkillId: string;
  secondarySkillIds: string[];
  title: string;
  prompt: string;
  execution: {
    mode: "fixed_script" | "provided_globals" | "stdin_fixtures";
    starterSource: string;
    providedNames?: string[];
  };
  anatomy: {
    input: string[];
    process: string[];
    output: string[];
    constraints: string[];
  };
  mappings: Array<{
    id: string;
    exactPhrase: string;
    occurrence: number;
    role: "input" | "process" | "condition" | "output" | "constraint";
    logicNodeIds: string[];
    stepIds: string[];
  }>;
  logicNodes: Array<{
    id: string;
    operation: string;
    dependsOn: string[];
  }>;
  pseudocode: Array<{
    id: string;
    text: string;
    stepId: string;
  }>;
  steps: Array<{
    id: string;
    goal: string;
    prerequisiteIds: string[];
    recogniserId: string;
    safeEditId?: string;
    why: string;
    objectiveIds: string[];
  }>;
  hints: Array<{
    id: string;
    category: "tools" | "variables" | "logic" | "pseudocode" | "structure";
    strength: 1 | 2 | 3 | 4 | 5;
    text: string;
    linkedStepIds: string[];
  }>;
  functionalTests: Array<{
    id: string;
    fixtureId: string;
    expectedStdout: string;
    timeoutMs: number;
  }>;
  conceptObjectives: Array<{
    id: string;
    recogniserId: string;
    required: boolean;
  }>;
  misconceptionRuleIds: string[];
};
~~~

Prefer a validated serialisable schema with a registry of recogniser and safe-edit IDs. Avoid arbitrary executable functions inside content if they prevent static validation or safe tooling. The actual implementation may use TypeScript modules for typed composition.

### 13.4 Content validation

The content build must reject:

- Duplicate IDs or missing referenced skills/patterns/steps.
- Step-graph cycles.
- A missing prerequisite or objective recogniser.
- Broken prompt phrase anchors.
- A mapped step without a human-readable “why.”
- A Hint category without a sensible authored response when that category is shown.
- A published problem without at least one functional test and one required concept objective.
- A transfer label whose context does not differ from the source problem.
- A session pool too small to meet the 10–15 item and per-form maximum constraints.
- Test fixtures that contradict the learner-visible execution contract.

### 13.5 Canonical V0.1 examples

**Variables example:** “Define two numbers, add them, store the result, and print it.” Primary skill: store_calculated_result. A direct print can pass functional output but fail the storage objective.

**Loop example:** “Process every student mark and calculate the total.” Primary skill: construct_loop. Secondary skills: collection_iteration, accumulator_update, trace_variable_state. Transfer contexts can use café orders or sensor readings.

**Boundary example:** “Why does this loop process one extra item?” Primary skill: detect_boundary_error. The expected diagnosis is an off-by-one bound, when supported by the code.

### 13.6 Authoring rule for tests

Functional tests must test the user-visible contract. For a fixed-script beginner problem, use the stated fixed values and assess the declared concept separately. For a provided-globals or stdin problem, run multiple fixtures, including a boundary case, in fresh state. Do not claim broad correctness from a single sample. Tests are teaching evidence, not an anti-cheat system; client-side test definitions may be inspectable.

---

## 14. Learning data model

### 14.1 Three layers

1. **Content Model:** authored topic, skill, pattern, problem, step, mapping, interaction, hint, and test definitions in Git.
2. **Interaction Model:** what the learner did in a session and attempt.
3. **Learner Model:** evidence inferred from interactions, including skill states, assistance, misconceptions, and transfer.

Do not collapse these into one “score” table.

### 14.2 Attempt as the centre

An Attempt begins when a learner opens a Problem Workspace item. It persists the selected problem/content version, pattern/context, session ID, start and completion times, starting scaffold level, completion kind, and final assessment. Child records carry events and source snapshots.

Completion kind:

- **Incomplete:** required results have not passed.
- **Supported:** completed with substantial code-revealing assistance.
- **Guided Independent:** learner wrote most code, but used meaningful hints or limited code-revealing assistance.
- **Independent:** both result types pass and no code-revealing assistance was used on this attempt.

An attempt’s completion kind and a skill’s evidence state are different. A single Independent attempt is not automatically proof of transferable mastery.

### 14.3 Minimal relational persistence

The following is the proposed V0.1 database shape. Auth identities live in Supabase Auth; content definitions remain in Git.

| Table | Key fields | Notes |
|---|---|---|
| learner_profiles | user_id, created_at, display_preference, consent_version | No unnecessary demographic profile. |
| sessions | id, user_id, seed, plan_json, started_at, ended_at, content_bundle_version | Reproduce task selection. |
| attempts | id, user_id, session_id, problem_id, problem_version, pattern_id, context_id, scaffold_level_start, started_at, completed_at, completion_kind, final_functional_pass, final_concept_pass | Central learner record. |
| interaction_events | id, user_id, session_id, attempt_id nullable, event_type, occurred_at, payload_json, schema_version | Validated event types and bounded payloads. |
| code_snapshots | id, user_id, attempt_id, trigger_event_id, source_text, source_hash, created_at | Taken at meaningful events only. |
| hint_usage | id, user_id, attempt_id, hint_id, category, strength, occurred_at | Distinct from Next Step. |
| next_step_usage | id, user_id, attempt_id, step_id, reason_code, before_snapshot_id, after_snapshot_id, occurred_at | Audit each revealed step. |
| execution_runs | id, user_id, attempt_id, source_snapshot_id, mode, status, duration_ms, stdout_excerpt, error_type, error_excerpt, functional_result_json, concept_result_json, occurred_at | Bounded output; full trace need not persist. |
| misconception_observations | id, user_id, attempt_id, rule_id, skill_id, evidence_event_id, occurred_at, resolved_at nullable | Record evidence, not a fixed personality label. |
| skill_evidence | id, user_id, skill_id, dimension, attempt_id, source_event_id, outcome, assistance_band, pattern_id, context_id, occurred_at, policy_version | Append-only evidence. |
| skill_states | user_id, skill_id, dimension, state, scaffold_level, evidence_window_json, policy_version, recalculated_at | Derived cache, reproducible from evidence. |

Use UUIDs or equivalent stable IDs. Every learner-owned row carries user_id even if a parent relationship could imply it, making row-level ownership explicit. Foreign keys and deletion cascades must be defined. Avoid storing raw trace payloads by default; retain transient trace in the browser for replay.

### 14.4 Event vocabulary

Initial event types include:

~~~text
session_started, interaction_started, interaction_answered,
keyword_mapping_opened, anatomy_marked, logic_node_changed,
pseudocode_opened, focus_mode_toggled, hint_opened,
next_step_requested, next_step_applied, reflection_gate_answered,
code_snapshot_created, run_started, run_finished, run_failed,
run_stopped, debug_started, trace_step_viewed,
functional_test_passed, concept_objective_passed,
attempt_completed, rematch_started, session_completed
~~~

Events need occurred_at, session/attempt reference where relevant, content version, schema version, and a bounded typed payload. No per-keystroke event stream. A “code changed” event may indicate that meaningful editing occurred without storing every character.

### 14.5 Snapshot triggers

Take a source snapshot at Run, Hint reveal, Next Step before and after, Debug, and Submit/Complete. Deduplicate identical source hashes. Do not record “s → su → sum” character sequences. Separate snapshots from analytics events so retention can be managed independently.

### 14.6 Technical and pedagogical errors

An execution record may say “IndexError.” A misconception observation may say “off_by_one_boundary” only if a validated rule supports it. The learner-facing explanation should describe evidence and a correction route; a technical exception alone is not a diagnosis.

### 14.7 Guest and account persistence

No registration wall. **Proposed default:** create a guest identity through Supabase anonymous auth when the online backend is available, and queue session records locally when it is unavailable. Offer an optional account upgrade to retain progress across devices. Test guest-to-account migration so attempts are not lost or duplicated. Do not expose a secret service key to the browser. If anonymous auth is unsuitable in the chosen deployment, preserve the no-registration experience with local-only guest state and make the persistence limit explicit before public release.

Supabase documents anonymous sign-in and identity linking; an anonymous account cannot be recovered on another device without linking an identity. It also requires an explicit cleanup policy for abandoned guest identities. [Supabase anonymous sign-ins](https://supabase.com/docs/guides/auth/auth-anonymous).

---

## 15. Evidence, mastery, and completion policy

### 15.1 Internal state and learner display

Use evidence states, not a percentage:

~~~text
No Evidence → Exploring → Developing → Reliable → Independent
~~~

State is computed per skill and dimension. The learner-facing summary may use “Needs practice” for weak evidence, with a specific next action. Never show an exact-looking number that the evidence cannot support.

### 15.2 What counts as evidence

Each evidence row records:

- The skill and dimension being measured.
- The observed task and pattern/context.
- Functional and concept outcome where relevant.
- Assistance band: none, reference hint, reasoning hint, structure hint, code-revealing Next Step.
- Whether the action was a first attempt, revision, rematch, or transfer.
- Any misconception rule triggered.
- The policy version used to derive the state.

Correctness, independence, and transfer are separate dimensions of the decision. A correct answer with repeated Next Step use is positive supported evidence, not independent evidence.

### 15.3 V0.1 state algorithm: proposed default

Use a transparent rule engine with a recent evidence window, not an opaque prediction model.

| State | Minimum evidence |
|---|---|
| No Evidence | No valid observation for that skill/dimension. |
| Exploring | At least one valid observation, including partial success or diagnosed error. |
| Developing | At least two meaningful observations with improvement or one successful supported completion. |
| Reliable | At least two successful observations on distinct tasks, with required concept result passing and no repeated unresolved misconception in the recent window. |
| Independent | Reliable plus a successful no-code-reveal attempt and successful same-pattern transfer in a different context, with the target concept and functional checks passing. |

Do not downgrade after one failure. Mark the state as needing review after repeated recent contrary evidence and offer temporary support. Preserve the evidence history so state recalculation is explainable.

### 15.4 Attempt-level independence

An attempt may be Independent if functional and required concept checks pass and no code-revealing assistance was used in that attempt. A documentation-style Hint does not automatically disqualify it. A concrete answer skeleton or Next Step does. The implementation must define a stable assistance classification per hint and log it. Transfer is required for the higher skill state, not necessarily for the current attempt label.

### 15.5 Supported work and rematch

Supported completion is a legitimate outcome. The planner should offer a same-pattern rematch in a different context and at equal or slightly reduced scaffolding. If the rematch succeeds without code reveal, append independent evidence and update the state. Never erase the supported attempt.

### 15.6 Misconception memory

Repeated observations of the same misconception can trigger a targeted exercise, such as an edge-case loop boundary task, instead of replaying a whole topic. A misconception observation is time-bound evidence, not a permanent label. The system should show learners a constructive prompt (“Check the final index”) rather than internal tags.

### 15.7 Evidence auditability

For each displayed state, an internal diagnostic view should be able to answer: Which attempts contributed, which assistance was used, which context changed, and which rule produced this state? This view is for development and support, not a learner dashboard.

---

## 16. Privacy, analytics, and data governance

### 16.1 Data minimisation

Collect only learning behaviour, authored-task responses, selected code snapshots, support use, execution summaries, and skill evidence needed for adaptation and product improvement. Do not collect gender, precise location, social graph, unrelated browser history, or key-by-key typing. Do not send code to an LLM in V0.1.

### 16.2 Separation of purpose

Learning records support the student experience. Aggregate product analytics answer whether the design works: first-action success, hint/Next Step rates, stop reliability, concept-vs-functional disagreement, rematch independence, and transfer. Do not use hidden behavioural scoring as a learner-facing grade.

### 16.3 Privacy defaults

**Proposed defaults for implementation review before public beta:**

- Store only bounded execution output excerpts, not full unbounded console streams.
- Retain raw code snapshots for 90 days and derived skill evidence for as long as the learner account exists; make these windows configurable and disclose them.
- Provide a simple progress export and account/learning-data deletion path before public beta.
- **Learning report (approved, [decision 0009](docs/decisions/0009-learning-report.md)).**
  - The footer's one **Report & data ▾** button offers **Download learning report** beside the raw export.
  - The report is a self-contained HTML file made on the device, with no scripts and nothing sent anywhere. It shows the learner's mistakes, how they fixed them, the rules to revisit and their own working solutions.
  - It shows counts only, never scores or percentages, and never reference answers.
  - It reads a local review record, `practice:review:v1`: the last three distinct mistakes per problem, each with the code that ran, and the latest working solution, with no timing.
  - The learner export includes the review record, and local deletion removes it. It is not evidence.
- Avoid third-party behavioural analytics in V0.1; use first-party event storage and aggregate queries.
- Keep identifiable records and aggregate reports separate.
- Never put a Supabase service-role or other secret in client code, worker code, or content.

These are product defaults, not a claim of legal compliance. Obtain an Australian privacy/legal review before a public release and revise the notice, retention, and deletion procedure accordingly.

### 16.4 Access control

Enable Row Level Security on every exposed learner table. A learner may access only their own rows; test read, insert, update, and delete policies with two distinct users and an unauthenticated client. Grants and RLS policies both matter. [Supabase RLS documentation](https://supabase.com/docs/guides/database/postgres/row-level-security). Auth integrates with RLS. [Supabase Auth documentation](https://supabase.com/docs/guides/auth).

### 16.5 Analytics definitions

| Metric | Definition | Interpretation guardrail |
|---|---|---|
| Start rate | Visitors starting a session / Welcome visitors. | Not evidence of learning. |
| First action rate | New learners taking a meaningful first action on a workspace problem. | Exclude automated page events. |
| Stuck recovery | Attempts with a stuck signal followed by a meaningful action within the same attempt. | Treat signals as imperfect. |
| Supported completion | Completed attempts using code-revealing help. | Positive learning progress, not mastery. |
| Independent completion | Completed attempts with no code-revealing help. | Still needs transfer evidence for skill state. |
| Transfer success | Same pattern, distinct context, independent functional and concept success. | Do not count a numeric-only variation. |
| Concept gap rate | Functional pass with required concept failure. | Helps improve content and feedback. |
| Runtime reliability | Runs finishing, stopping, or timing out as designed. | Track browser and worker failures separately. |

Analytics must report content version and policy version where relevant, so changes do not masquerade as learning gains.

---

## 17. Recommendation and session adaptation

V0.1 uses an explicit rule order:

~~~text
Find weak or under-evidenced skill
→ consider recent misconception
→ consider recent assistance use
→ choose eligible pattern/problem
→ prefer a new context for rematch or transfer
→ choose a less recently used interaction form
→ enforce prerequisites and session constraints
~~~

The initial session is authored and deterministic. Subsequent sessions use a seeded selection within these constraints. No long-term AI recommender is needed. If there is insufficient content for a requested recommendation, show the closest validated authored path rather than inventing a problem.

---

## 18. End-to-end example: average of marks

This example is the reference journey for implementation and acceptance.

1. **Read:** “Given a list of student marks, calculate the total, find the average, and print the result.”
2. **Map:** The learner selects “list of student marks” and sees Input/Collection. “Calculate the total” maps to aggregation. “Find the average” maps to calculation. “Print” maps to output.
3. **Analyse:** Anatomy lists Input = marks; Process = total, count, divide; Output = average; Constraint = count must not be zero if empty input is allowed.
4. **Model:** Logic Canvas connects marks to SUM and COUNT, then DIVIDE and PRINT. If the learner omits COUNT, the system gives a reasoning prompt before code.
5. **Plan:** Pseudocode describes the steps in everyday language.
6. **Build:** Guided code zones show Setup/Calculation/Output, while the source remains normal Python. The learner writes a partial program.
7. **Hint:** A tools hint can explain sum(iterable) or len(collection) with neutral values.
8. **Next Step:** If only marks exists, one press inserts or proposes only total = sum(marks), with a short explanation. A second press may add count = len(marks). It never reveals the full program in one action.
9. **Run:** The program executes in a worker. Output and tests appear. If marks is undefined, the raw NameError and a plain-language explanation appear.
10. **Debug:** A trace replay shows each executed line and the variables created so far. Selecting “calculate the total” still highlights the mapped code line.
11. **Verify:** Functional output and required concept checks report separately.
12. **Transfer:** A new-context average-of-temperatures problem reduces automatic scaffolding. Success without code reveal creates transfer evidence.

The first implementation slice may use the simpler “add two numbers, store result, print” task while preserving this average-of-marks journey as the V0.1 product validation path.

---

## 19. Technical architecture

### 19.1 Frozen V0.1 stack

| Layer | Choice | Reason and constraint |
|---|---|---|
| Language | TypeScript | Shared contracts and validation. |
| Web framework | Next.js App Router with React | Four routes, server/client separation, deployment path. |
| Styling | Tailwind CSS | Consistent UI primitives; no custom design system project. |
| Editor | Monaco Editor | Real source model, decorations, markers, controlled edits. |
| Python parser | Tree-sitter Python through a browser-compatible binding | Structural recognisers and incomplete-source analysis. |
| Python execution | Pyodide | Real Python in browser. |
| Runtime isolation | Dedicated Web Worker | Keep execution off UI thread; Stop by termination. |
| Trace | Python sys.settrace instrumentation and browser replay | Actual execution with bounded capture. |
| Assessment | Runtime functional tests plus structural concept checks | Separate behaviour from objective. |
| Data | Supabase PostgreSQL and Auth | Attempts/evidence persistence and learner ownership. |
| Deployment target | Vercel | Initial hosting target, subject to browser worker/Wasm asset verification. |
| Unit/integration tests | Vitest | Deterministic policies and content validation. |
| Browser end-to-end tests | Playwright | Real worker/editor/learning flows. |
| Version control | GitHub | Reviewable content and code history. |

This stack follows the referenced design decisions. Pin exact compatible package versions and lockfile when the repository is created; do not copy version numbers from a narrative document. Next.js documents the App Router and the boundary between server and interactive client components. [Next.js App Router](https://nextjs.org/docs/app), [server/client components](https://nextjs.org/docs/app/getting-started/server-and-client-components). Tree-sitter is an incremental parser and has a web binding; verify the Python grammar/Wasm combination during the first technical spike. [Tree-sitter introduction](https://tree-sitter.github.io/tree-sitter/), [web binding](https://github.com/tree-sitter/tree-sitter/blob/master/lib/binding_web/README.md).

### 19.2 Logical boundaries

~~~text
Next.js routes/server components
  ├── Welcome and content delivery
  └── Auth/session loading

Client learning shell
  ├── Session planner and interaction renderers
  ├── Problem Workspace and Monaco
  ├── Mapping / Anatomy / Logic / Hints
  ├── Tree-sitter semantic analysis
  ├── Deterministic Step Engine
  ├── Assessment and evidence policy
  ├── Persistence queue
  └── Python worker client
         └── Pyodide + bounded run/test/trace

Supabase
  ├── Auth identities
  └── Learner-owned sessions, attempts, events, evidence, states

Git content bundle
  └── Skills, problems, mappings, steps, hints, tests, interactions
~~~

The code editor, Tree-sitter, and Pyodide are browser-only modules behind client boundaries. Server components may deliver authored content and authenticated data, but never execute student Python. The UI must remain responsive during worker loading and execution.

### 19.3 Worker protocol

Use typed, versioned request/response messages. Proposed core messages:

~~~ts
type WorkerRequest =
  | { v: 1; type: "initialise"; requestId: string }
  | { v: 1; type: "run"; requestId: string; runId: string;
      source: string; fixture: unknown; limits: RuntimeLimits }
  | { v: 1; type: "test"; requestId: string; runId: string;
      source: string; tests: TestFixture[]; limits: RuntimeLimits }
  | { v: 1; type: "trace"; requestId: string; runId: string;
      source: string; fixture: unknown; limits: RuntimeLimits };

type WorkerResponse =
  | { v: 1; type: "ready"; requestId: string }
  | { v: 1; type: "progress"; requestId: string; runId: string;
      phase: string }
  | { v: 1; type: "stdout"; requestId: string; runId: string;
      chunk: string }
  | { v: 1; type: "result"; requestId: string; runId: string;
      result: ExecutionResult }
  | { v: 1; type: "trace-result"; requestId: string; runId: string;
      trace: TraceEvent[]; truncated: boolean }
  | { v: 1; type: "error"; requestId: string; runId?: string;
      error: StructuredRuntimeError };
~~~

Stop is handled by the main-thread worker client, which terminates the worker and emits a local stopped result. It must discard any late message with an old run ID. No Supabase token, secret, or unrelated learner data enters this protocol.

### 19.4 Runtime boundaries and quotas

Use one active user run at a time. Execute test cases in fresh Python state. Limit wall-clock time, captured output, trace events, source size, and object serialisation depth. Define limits in one module and display clear messages when exceeded. Worker restart should be automatic after Stop or a hard timeout. Verify memory use on target browsers and avoid multiple loaded Pyodide instances per tab.

**Proposed first constants:** 5 seconds per ordinary Run or test fixture, 64 KiB of combined stdout/stderr per run, 10,000 trace events, 50 KiB of student source, and a shallow bounded representation of locals. These are engineering safety limits, not learner time limits. The worker client enforces wall time from outside the worker so a tight Python loop cannot prevent cancellation. Tune only after measuring actual V0.1 tasks and document changes.

Do not claim the worker provides adversarial security isolation. The first deployment runs code written by the learner in their own browser; content and third-party scripts must be trusted and reviewed. Use a restrictive Content Security Policy compatible with the pinned Monaco/Pyodide build and explicitly test Wasm and worker asset loading in production.

### 19.5 Parsing and assessment boundary

Tree-sitter recognisers inspect syntax and relationships but do not declare full program correctness. Python execution tests observable behaviour. The authored step graph checks objective coverage. A result combines these findings without treating exact source matching as the truth.

The parse layer returns a normalised analysis object:

~~~ts
type CodeAnalysis = {
  sourceHash: string;
  syntaxState: "empty" | "incomplete" | "parseable";
  diagnostics: Array<{ kind: string; start: number; end: number }>;
  recognisedStepIds: string[];
  recognisedConceptObjectiveIds: string[];
  unresolvedNames: string[];
  confidence: "high" | "medium" | "low";
};
~~~

The Step Engine consumes this object and the problem step graph. It must not import React or Monaco; editor edits are returned as a plan to an adapter. This makes decisions unit-testable.

### 19.6 Persistence boundary

The client queues validated events/snapshots and writes them to learner-owned tables. Idempotency keys prevent duplicate records after retries. The app must show whether progress is saved, pending, or local-only. If the network drops during a session, learning continues locally and sync resumes when possible. Server and database policies validate ownership and reasonable payload size; the client is not trusted merely because it produced an event.

### 19.7 External service dependency

Core learning interactions, code execution, and deterministic assessment should continue after page load without calling an LLM or a server-side code runner. Supabase is needed for cross-device persistence and account management. If Supabase is temporarily unavailable, clearly mark local-only progress and preserve the session until it can be synchronised or exported.

---

## 20. Engineering constraints and quality attributes

### 20.1 Product invariants

The following must be enforced in code and tests:

1. A first encounter with a new pattern exposes structure before the learner is asked to work from a blank editor.
2. Visual zones never alter or constrain ordinary Python source.
3. Hint never edits source.
4. One Next Step reveals one step graph node only.
5. Next Step does not silently overwrite learner code.
6. Run and Debug use real Python, and Stop truly ends the active worker.
7. Functional and concept assessment remain separate.
8. Independent attempt evidence is impossible after code-revealing assistance on that attempt.
9. Transfer requires a distinct context, not different numbers.
10. No XP, streak, leaderboard, or chatbot is introduced in V0.1.

### 20.2 User-facing performance targets

These are proposed targets to validate on a representative desktop browser and normal connection:

- Welcome becomes usable promptly without loading Monaco/Pyodide up front.
- Opening a workspace shows prompt and structure before the large runtime bundle finishes loading.
- Local Hint and Next Step decisions feel immediate after parser readiness; target under 300 ms for small beginner programs.
- The UI stays interactive during an infinite loop; Stop responds visibly at once and the worker is gone within a short bounded period.
- Run status always indicates loading, running, finished, stopped, or failed; never a frozen spinner.

Measure and revise budgets from actual devices. Correctness and clear feedback take priority over a falsely fast indicator.

### 20.3 Accessibility requirements

Keyboard access for all key controls and mapped phrases; clear focus ring; non-colour status labels; screen-reader announcements for run completion, errors, and step insertion; adjustable text scaling; reduced-motion support; no timed requirement for completing the core problem; and a non-drag alternative for Logic Canvas operations. Monaco-specific keyboard and screen-reader behaviour must be manually tested.

### 20.4 Error handling

No silent failure. Distinguish content validation error, parser unavailable, runtime loading failure, student Python error, runtime limit, worker crash, and persistence failure. The learner-facing copy should state the next useful action. Log diagnostic IDs for developers without exposing internals or private code unnecessarily.

### 20.5 Browser support

Define and test a modest supported desktop browser matrix during implementation (current Chrome, Edge, Firefox, and Safari where Pyodide/Monaco compatibility permits). Record any browser-specific limitation before release. Avoid a public compatibility promise before the real worker, Wasm, editor, and trace flows are tested.

### 20.6 Observability

Capture client errors and worker failure categories, with content/version and browser metadata but without dumping full source into error logs. Keep performance counters and learning analytics separate. Redact source in operational telemetry unless a learner explicitly submits a support report.

---

## 21. Repository structure

The initial repository should follow this shape, adjusting only for framework conventions:

~~~text
beginner-coding-platform/
  app/
    page.tsx                       # Welcome
    session/page.tsx               # Learning Session
    problem/[problemId]/page.tsx   # Problem Workspace
    summary/[sessionId]/page.tsx   # Session Summary
  components/
    ui/
    accessibility/
  features/
    session/
      planner/
      renderers/
    problem/
      anatomy/
      mapping/
      logic-canvas/
      pseudocode/
    hints/
    next-step/
    code-editor/
    runtime/
    debugger/
    assessment/
    mastery/
    persistence/
  content/
    schema/
    skills/
    patterns/
    variables/
    loops/
    interactions/
  lib/
    parser/
    step-engine/
    assessment/
    evidence/
    analytics/
    validation/
  workers/
    python.worker.ts
  supabase/
    migrations/
    tests/
  tests/
    unit/
    integration/
    e2e/
    fixtures/
  public/
    wasm/
  docs/
    architecture/
    content-authoring.md
    decisions/
  .env.example
  package.json
  README.md
~~~

Keep /content declarative and testable. Keep policy logic in pure modules under /lib or /features, not embedded in page components. Keep worker messages and content schema types in one shared contract location. Maintain a short architectural decision record when a choice changes a product invariant.

---

## 22. Testing and verification strategy

### 22.1 Test pyramid

**Content validation:** Every authored problem, mapping, step graph, hint, test, and transfer relationship passes schema and cross-reference validation.

**Unit tests:** Session planner constraints; syntax/semantic recognisers; step priority and atomicity; scaffold transitions; completion classification; evidence state; misconception predicates; pure analytics calculations.

**Worker integration tests:** Pyodide loads, runs valid Python, captures stdout/error, executes fixtures in fresh state, produces trace events, caps output/trace/time, and survives a Stop/recreate cycle.

**Browser end-to-end tests:** Welcome to summary, editor rendering, mapping highlights, Hint, Next Step insertion/undo, Run/Stop/Debug, persistence, supported rematch, account/guest path, and keyboard use.

**Manual learner review:** At least a few genuine first-year or similarly new learners, observed without guiding them through the interface. Record where they hesitate, misread a control, or cannot explain a generated step.

### 22.2 Essential Step Engine fixtures

At minimum:

1. Empty editor: first action matches the current authored goal.
2. “a = 5”: proposes only the missing second input when that is the next step.
3. “x = 5; y = 10”: recognises two variables regardless of names.
4. “result = a +”: repairs the incomplete calculation before considering output.
5. “print(x + y)”: functional pass can coexist with missing stored-result concept.
6. Valid alternative ordering/spacing/comments: no false missing-step result.
7. Existing correct step: Next Step does not duplicate it.
8. Unknown or ambiguous solution: no destructive edit; safe fallback Hint.
9. Rapid repeated Next Step: Reflection Gate appears only at the specified threshold.
10. Code-revealing help: completion cannot be Independent.
11. Loop with len(items) + 1: boundary misconception only when supported by parse/runtime evidence.
12. Undo after insertion returns the exact prior source.
13. Five-step check (decision 0007): a longest-increasing-run solution with no `else` reset fails the main data (6, not 4) but passes all edge cases. A maximum search that starts at 0 passes the main data but fails an all-negative edge case.
14. A single-concept problem whose output is correct but which bypasses the targeted rule passes the functional check and fails the concept check.

These tests are the product’s safety net; the engine must not be “mostly working” only for the authored happy-path source.

### 22.3 Runtime and debugger cases

Test print output, exception, multiple runs, infinite loop Stop, output flood, timeout, invalid syntax, stale worker response, repeated Stop, Pyodide load failure, trace line order, variable state before/after assignment, function call/return, exception event, and trace truncation. Verify that user code is never sent to a server-side execution endpoint.

### 22.4 Data and privacy cases

Two-user RLS isolation, anonymous guest ownership, guest-to-account migration, offline queue retry without duplicates, deletion cascade, snapshot retention job, export, and bounded event payloads. A browser reload must recover the current attempt or clearly state when it cannot.

### 22.5 Accessibility and usability cases

Keyboard-only completion of a guided problem, focus order among three columns, screen-reader announcement after Run and Next Step, reduced motion, sufficient contrast, and Logic Canvas alternative to dragging. Practice Timer must work without a countdown or deadline; keyboard-accessible Finish task freezes elapsed time without automatic submission. Timing never blocks progression or changes correctness, mastery or completion classification.

### 22.6 Continuous integration gate

Every change should pass type checking, linting, content validation, unit tests, and relevant integration tests. Run browser E2E on pull requests or at least before merge/release as the environment permits. Release requires a production build and an actual deployed-browser smoke test of worker/Wasm asset loading; a local development run alone is insufficient.

---

## 23. Acceptance criteria by capability

The IDs below form a release checklist. A criterion is complete only with a reproducible test or recorded manual verification.

| ID | Capability | Acceptance criterion |
|---|---|---|
| AC-01 | No registration wall | A new visitor can start a session without creating an account. |
| AC-02 | First structure | On first exposure to a pattern, problem structure or a first reasoning action appears before the blank editor is the primary demand. |
| AC-03 | Session length | Standard session has 10–15 task instances and records its selection seed. New rounds: exactly 12 ([decision 0017](docs/decisions/0017-twelve-scene-quick-practice.md)). |
| AC-04 | Form variety | No form occurs more than three times in a session; authored pool shortage is flagged. |
| AC-05 | Structured randomness | Prerequisites, skill coverage, rematch, and transfer constraints hold across many seeds. |
| AC-06 | Practice Timer | Sparse optional use on eligible short interactions starts at 00:00 and counts up; learner-controlled Finish task freezes elapsed time. No countdown, deadline, automatic timeout or time-triggered submission. Elapsed time does not affect correctness, mastery or completion classification; no speed ranking, public comparison or shame language. The Quick Practice round countdown is an owner-approved exception (P10); it never affects evidence. |
| AC-07 | Mapping | Clicking/focusing a mapped prompt phrase highlights related logic, pseudocode, and code when present; reverse mapping works where authored. |
| AC-08 | Anatomy | Input/Process/Output/Constraints are visible or accessible according to scaffold level; a learner can annotate at least one problem. |
| AC-09 | Logic and plan | A learner can inspect a simple Logic Canvas and linked pseudocode without leaving the workspace. |
| AC-10 | Visual zones | Zone labels guide code writing but never enter Python source or invalidate alternative layout. |
| AC-11 | Hint | One Hint entry offers five authored categories; opening one never edits source and logs category/strength. |
| AC-12 | Next Step atomicity | One request inserts/proposes at most one semantic step and shows its reason; undo restores previous source. |
| AC-13 | Next Step state | Incomplete syntax, known runtime blocker, and already-complete steps are handled in priority order. |
| AC-14 | Safe uncertainty | An unrecognised solution is not overwritten or falsely declared wrong; a safe Help path remains. |
| AC-15 | Python Run | Real Python executes in a worker with stdout, stderr, and structured error status. |
| AC-16 | Stop | An infinite loop can be stopped; editor remains responsive and a subsequent Run works. |
| AC-17 | Debug | Actual execution yields bounded trace replay with line and variable state; it is clearly replay, not live breakpoints. |
| AC-18 | Dual assessment | Functional and required concept results are shown separately, including functional-pass/concept-fail case. |
| AC-19 | Completion label | Supported, Guided Independent, Independent, and Incomplete are calculated from result and assistance evidence. |
| AC-20 | Skill evidence | Per-skill, per-dimension state is derived from stored evidence, with transfer required for Independent state. |
| AC-21 | Temporary support | A struggling learner is offered targeted help without a one-failure permanent scaffold downgrade. |
| AC-22 | Learner choice | “I need more structure” works at every scaffold level. |
| AC-23 | Rematch | A supported completion can lead to a distinct-context same-pattern attempt. |
| AC-24 | Summary | Summary states capabilities and next action without percentage, XP, streak, or leaderboard. |
| AC-25 | Persistence | Attempts, selected snapshots, help, runs, evidence, and states survive reload or are clearly local-only while offline. |
| AC-26 | Privacy | No per-keystroke logging; learner-owned tables pass two-user RLS tests; no secrets in client/worker. |
| AC-27 | Accessibility | Critical flow works with keyboard and readable status independent of colour; run/step feedback is announced. |
| AC-28 | Content quality | All published content passes schema validation, fixture tests, mapping checks, and step-graph acyclicity. |
| AC-29 | Stack integration | Production build loads Monaco, parser Wasm, and Pyodide worker on supported target browsers. |
| AC-30 | Hypothesis trial | A novice can complete the average-of-marks journey, explain key lines, and attempt an average-of-temperatures transfer; observations are documented. |
| AC-31 | Practice path | Opens on the first unfinished single-concept problem. Basics/Combined/Advanced switch and collapsible picker work by keyboard. Status is only not started/completed; completion survives reload. |
| AC-32 | Advanced page | Sentences are keyboard-arrangeable; Check order explains; Show the correct order restores it. Run executes every test case in the real worker, replacing only the given data, with a real pass table. Show reference answer appears only after a Run, and viewing it is recorded with completion. |

AC-30 is a research gate, not a promise that every participant succeeds. If the observed learner cannot start or explain the result, the product should be revised before widening scope.

---

## 24. Risks and mitigations

| Risk | Consequence | V0.1 response |
|---|---|---|
| Tree-sitter recognisers misread unconventional valid code. | Next Step inserts wrong code or concept check misjudges. | Confidence threshold, safe fallback, runtime/concept separation, alternative-solution fixtures. |
| Pyodide download or Wasm startup is slow. | Learner sees an inert editor. | Load progressively, explain state, cache assets, measure production performance. |
| Worker loops or output floods. | Browser performance suffers. | Dedicated worker, Stop termination, time/output/trace caps, stale-run handling. |
| Trace instrumentation is too heavy. | Debug feels unusable. | Trace only on request, cap events and values, test representative loop programs. |
| Content authoring becomes too expensive. | Few sessions feel repetitive. | Reusable interaction renderers, typed templates, versioned authoring validation, small carefully chosen content set. |
| Scaffolding becomes answer delivery. | Learner completes without understanding. | Atomic Next Step, “why” panel, reflection gate, supported label, later rematch. |
| Scaffolding becomes compulsory friction. | Capable learner abandons task. | Adaptive defaults, collapsible layers, direct Build/Run path for familiar patterns. |
| Learner state appears more precise than evidence warrants. | Misleading feedback. | Evidence labels, minimum observations, no percentage. |
| Guest progress is lost or duplicated. | Trust and learning continuity suffer. | Local queue, explicit save state, migration/idempotency tests. |
| Client-side tests are inspectable. | Some users can game completion. | Treat product as a learning environment, not a high-stakes exam; use concept/transfer evidence. |
| Sensitive learner code leaks through logs or policies. | Privacy harm. | RLS/grants tests, bounded snapshots, source redaction in operational telemetry, deletion/export. |
| Scope expands during implementation. | Core journey stays unfinished. | Use exclusions, AC release checklist, staged build plan, written change decisions. |

---

## 25. Definition of done and release decision

V0.1 may be called ready for a limited learner trial when:

1. AC-01 through AC-29 pass or have an explicitly documented, low-impact exception accepted by the product owner.
2. At least one variables and one loops workspace journey work end to end with authored content.
3. The session contains enough validated interactions to satisfy its 10–15 and form-variety contract.
4. The production deployment passes the worker/Wasm/Monaco smoke test.
5. Guest progress, ownership, and privacy controls are verified.
6. The learning study described in AC-30 is scheduled or performed for the next iteration decision.

Public launch requires the privacy review and a functioning export/deletion process. Do not declare the product complete based on a demo in which only the canonical answer works.

---

## 26. Phased roadmap

### Phase 0 — Technical and content foundation

Create repository, pin stack, establish content schema and validator, verify Monaco and Tree-sitter in browser, verify Pyodide worker Run/Stop/trace, and build one vertical-slice problem. This is a technical proof, not the release.

### Phase 1 — V0.1 core learning loop

Implement Welcome, deterministic first session, variables/arithmetic content, complete Problem Workspace, Hint/Next Step, functional and concept assessment, basic evidence, and Summary. The first use case is “add two numbers, store and print the result.”

### Phase 2 — V0.1 product validation scope

Add loops content, varied micro-interactions, controlled session planner, transfer/rematch, scaffold levels, guest/auth persistence, analytics, and teaching trace polish. Complete the average-of-marks to average-of-temperatures journey and all release criteria.

### Phase 3 — Post-trial correction

Observe novice learners, review event and evidence data, fix confusion and false diagnoses, tune authored content and rule thresholds. Preserve the deterministic architecture.

### V0.2 candidates, conditional on evidence

Richer learner-authored problem annotation and Logic Canvas manipulation; a more sophisticated trace experience; more contexts; improved accessibility and smaller-screen layout. Live breakpoints and LLM fallback are separate research decisions, not automatic next steps. If an LLM is later added, use it only after deterministic analysis cannot safely handle a case, disclose its use, protect source privacy, and keep functional and concept verification deterministic.

---

## 27. Concrete initial build plan for Codex

### 27.1 First repository task

1. Create a Next.js App Router + TypeScript repository with Tailwind, Vitest, Playwright, lint/type checks, and a lockfile.
2. Add this specification at docs/product-specification-v1.0.md and link it from README.
3. Add an architecture decision record for the browser-only Python runtime and no-LLM V0.1 boundary.
4. Create placeholder route shells only to support the vertical slice; do not fill the app with fake data or inactive controls.
5. Add CI for type check, content validation, unit tests, and production build.

**Exit:** A new developer can install, run, test, and understand the repository from README; CI is green.

### 27.2 Vertical slice: one real variables problem

1. Define stable skill IDs, content schema, and validation.
2. Author “add two numbers, store result, print,” including phrase mappings, anatomy, logic, pseudocode, step graph, hints, tests, and concept objective.
3. Build the workspace shell with the three regions and visible first structure.
4. Integrate Monaco and visual zones that do not alter source.
5. Integrate Tree-sitter parsing and one structural recogniser.
6. Implement deterministic Next Step for that problem with atomic edit and undo.
7. Integrate Pyodide worker with Run/Stop and output/error.
8. Implement dual assessment and a minimal completion summary.
9. Add unit and browser tests for direct print functional pass/concept fail and infinite-loop Stop.

**Exit:** A beginner can complete a real Python program; direct print does not satisfy stored-result objective; Stop works.

### 27.3 Broaden the core

1. Add trace replay and teaching error explanations.
2. Add Hint categories with assistance logging.
3. Implement Problem Anatomy annotation and simple Logic Canvas linking.
4. Add Focus Mode and mapping across prompt, plan, code, and trace.
5. Add loops problem set and misconception rules.
6. Expand recognisers for variable renaming and alternative valid layouts.

**Exit:** Average-of-marks journey works from Read through Debug and Verify.

### 27.4 Session, evidence, and persistence

1. Add interaction renderers and validated templates.
2. Add seeded session planner with 10–15 tasks and maximum-three form constraint.
3. Add evidence/completion/scaffold policy as pure modules.
4. Add Supabase migrations, RLS tests, guest and optional account flow, local retry queue.
5. Add Summary, rematch, and distinct-context transfer.
6. Add privacy export/deletion path and aggregate analytics queries.

**Exit:** A complete session can be resumed, summarised, and used to choose the next experience without LLM calls.

### 27.5 Release verification

Run all tests, production build, deployed browser smoke test, accessibility review, data isolation test, and learner study. Fix severe usability failures before adding new topics or modes. Record any accepted exception against an AC ID.

### 27.6 Work-unit discipline

Each engineering task should state: product requirement ID, implementation files, content changes, tests, demo scenario, and unresolved risk. Prefer vertical slices that produce real learner behaviour over broad scaffolding. A feature is not done if only its UI exists; its event, evidence, error, and test behaviour must be connected.

---

## 28. Traceability to the design conversation

This document consolidates the referenced conversation’s four visible design stages:

- **Adaptive scaffold model:** Four levels per skill/pattern; assistance dependency; temporary help; state-aware Next Step; supported/independent distinction.
- **Problem Workspace UX:** Three-column connected workspace; interactive prompt language; Anatomy; dynamic visual code zones; one Hint entry; atomic Next Step; Focus Mode; editable reasoning layers; Run/Stop/Debug.
- **Learning and data model:** Content/interaction/learner separation; Skill as primary unit; Attempt and events; important code snapshots rather than keystrokes; misconception and transfer evidence; interpretable mastery states; data minimisation.
- **MVP and architecture:** Variables/arithmetic and loops; 10–15 varied interactions; four principal pages; Next.js, Monaco, Tree-sitter, Pyodide worker, trace replay, Supabase, Git-owned content, Vitest/Playwright; explicit non-goals.

Where the conversation presented illustrative numbers or a future concept rather than a frozen implementation rule, this specification labels its concrete V0.1 choice as a proposed default. The product principles and exclusions remain binding.

**Source coverage note:** The conversation reference available for this handoff returned the four detailed design messages above and the final request. Those messages refer to earlier exploration that was not separately returned by the reference. This specification therefore treats the available detailed decisions and the present request as authoritative, while making implementation defaults explicit rather than attributing unreturned details to earlier discussion.

### Final implementation instruction

Build the full V0.1 learning loop in the order above. Use the acceptance criteria as the release contract. Preserve the core distinction between **helping a learner think**, **revealing one next action**, and **proving independent transfer**.

