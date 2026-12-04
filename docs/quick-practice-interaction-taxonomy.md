# Quick Practice interaction taxonomy and first-session design freeze

Date: 8 October 2026 (Australia/Brisbane). **Product-owner design freeze; implementation gaps and audit findings below are not implementation authorization.** Teacher feedback is a P0 interaction-design constraint. This checkpoint changes documentation only. No M4 or new implementation batch begins here.

Authority: [canonical product specification](../Product_Specification_v1.0.md), Sections 0–3, 6–8, 11–13, 15, 17, 20–23; AC-02–05/07/15–20/23/27/28/30; [initial implementation policy](decisions/0001-v01-implementation-policy.md), [Syntax & Logic Lab decision](decisions/0002-practice-timer-and-m21-priority.md) and [Lab clarification](decisions/0003-code-arrange-timing.md). The product owner's current explicit decision refines the interaction vocabulary and future default session design. It does not replace the root specification, change curriculum scope or canonical IDs, migrate historical records, or alter assistance/evidence algorithms.

## 1. P0 teaching principles

- **Teach how to start.** Every first-pattern path must help answer: What should I do first? What should happen next? How does this problem become programming actions? A collection of final-answer quizzes is insufficient.
- **Separate Syntax Recall from Logic Construction.** Recognising assignment notation or remembering Python loop form differs from choosing operations, ordering dependencies, placing a loop body and reasoning about state. Supplied fragments are allowed. Syntax failure is not automatically logic failure; arranged supplied syntax is not proof of unaided syntax recall.
- **Use ordinary rectangular Python blocks.** Code is real Python, not a new language. Scratch-style jigsaw shapes are not required.
- **Make structure two-dimensional.** Vertical position represents sequence/execution order; horizontal indentation represents block membership. Indentation is meaningful Python structure, not decorative alignment.
- **Allow productive failure.** Construct → run → observe → understand → repair. Learners may make incorrect order and indentation. Prevent impossible editor corruption, duplicate identity corruption or unbounded payloads; do not disable every pedagogically wrong move or snap automatically to the solution.
- **Play is core infrastructure.** Show actual executing lines/blocks, captured state transitions and real stdout/errors, with step observation. A decorative success animation is not execution.

These principles govern future interaction work ahead of cosmetic variation. Existing zero-LLM, ordinary-source, worker responsiveness/Stop, trace bounds, keyboard access, non-punitive assistance and separate functional/concept findings remain binding.

## 2. Exactly ten canonical interaction forms

This is the complete current V0.1 Quick Practice design taxonomy. An eleventh form requires an explicit future product decision. A timer, assistance category, feedback panel, syntax-learning intention or transfer context is not an additional form.

| # | Frozen form | What the learner does | Primary purpose | Distinct layout/affordance required |
|---|---|---|---|---|
| 1 | **Quick Select** | Select one concise answer. | Syntax recall, recognition, lightweight concept check. | One short choice group; avoid repeated paragraph-plus-answer tasks dominating the session. |
| 2 | **Keyword → Code Mapping** | Connect natural-language phrases to computational roles, logic and corresponding code. | Language → meaning → logic → code. Core differentiator. | Inspectable source/target connections; focusable phrase and code/role targets, with authored reverse links where supported. Example: “for every mark” ↔ `for mark in marks:`. |
| 3 | **Step Prediction** | Choose or place the first/next logical programming action. | How to start and what to do next. | Partial plan/program with one next-action position and prerequisite context. This is not final-value prediction. |
| 4 | **Code Builder** | Select needed code blocks from a candidate tray and place them into a program. | Decide which operations are required. | Program/work area left; candidate tray right. Required and pedagogically appropriate optional/distractor blocks. Inclusion decisions are central, unlike arranging an already complete supplied set. |
| 5 | **Arrange & Indent** | Reorder known real Python blocks vertically and indent/outdent horizontally. | Sequence plus block structure. | Rectangular Python blocks and visible indentation lanes; explicit keyboard movement alternatives. Incorrect executable and syntax-invalid arrangements remain expressible. |
| 6 | **Play & Visualize** | Run or step through actual Python and observe execution. | Connect structure to behavior. | Executing line/block, captured variable state/transitions, stdout/error and replay controls. Real worker capture, not fictional execution. |
| 7 | **Variable State Tracker** | Predict/fill intermediate values across execution steps. | Execution mental model, especially accumulators. | State table with named variables and successive steps; learner fills intermediate cells, then compares with actual capture. A lone final-value field is insufficient. |
| 8 | **Manipulate & Observe** | Change one meaningful value/parameter/structural choice and inspect the consequence. | Causal understanding. | One bounded change beside current source and execution comparison. Examples: range stop, or initialization inside/outside the loop. New captures must match the changed source. |
| 9 | **Bug Hunt + Repair** | Identify a specific defective line/structure, then repair or select a correction and inspect it. | Productive failure and debugging. | Prefer selecting/highlighting the actual code line to a detached text MCQ. A targeted correction and real replay follow; uncertainty must not become guessed automatic repair. |
| 10 | **Mini Coding / Problem Workspace** | Write real Python after prior orientation. | Application and implementation with reduced scaffolding when eligible. | Reuse the full existing Monaco workspace, connected structure, Hint/Next Step, runtime and replay. Never first expose a new pattern as an unexplained blank editor. |

All forms need visible focus, readable non-colour status and screen-reader-compatible controls. Dragging may be offered, but inclusion, movement and indentation need keyboard alternatives. Do not label a button “Drag” if the delivered action is only selection; instructions must match implemented affordances.

## 3. Interaction identity and visual distinction

**Identity is determined primarily by the learner's physical and cognitive action, not an internal component name.** Read paragraph → click one of four answers remains effectively the same interaction even with another title, icon or badge. Different curricular questions can be useful without constituting different forms.

Audit both mechanics and intention: phrase linking is cognitively different from defect localization, but identical detached dropdowns do not deliver the intended visual/manipulation distinction. Conversely, a real parameter change followed by new execution is a distinct causal action even if a select control sets that parameter.

Future acceptance must demonstrate spatial/central-action differences: connected mapping targets, one next-action gap, candidate tray plus program, two-dimensional code stack, execution replay, intermediate-state table, bounded parameter comparison, actual defect location and ordinary editor. Cosmetic relabelling cannot satisfy diversity.

## 4. Shared Play and productive failure

Play & Visualize is both a standalone observation form and infrastructure embedded in other forms:

- Code Builder → Play the constructed program.
- Arrange & Indent → Play that arrangement.
- Manipulate & Observe → Play the changed program.
- Bug Hunt / Repair → Play the original defect, then the chosen correction.

Reuse the existing dedicated Pyodide worker, bounded real trace replay and source/revision/run freshness guards. Stop terminates Python; Pause pauses replay; Finish task is learner-controlled activity completion. These controls remain distinct. Old captures become stale after a change even if the source later looks identical. Do not fabricate intermediate values/output, infer execution by evaluating source in UI code, or label a static preview as a live run.

Trace line events capture **state before the indicated line executes**. Show an assignment's effect only at a later actual event that captures it or in genuine terminal locals. Recorded stdout positions show only the captured output prefix; absent positions cannot support an invented intermediate output. Distinguish not-created from `None`, terminal from last-captured state, and truncated/unavailable capture from complete execution. A syntax-invalid program may have an actual error and no usable trace; keep revision available without inventing steps.

Productive failure does not relax runtime/source/output/trace bounds, ownership or preservation. A wrong loop body or final print placement must be tryable, but the UI must not permit data corruption. Feedback should invite inspection/revision, not reveal a complete answer automatically.

## 5. Progression, continuity and intentions

Frozen direction:

**Recognise → Map → Build → Structure → Execute → Manipulate → Debug/Repair → Transfer → Write independently.**

Not every session includes every stage. First exposure broadly follows this direction; a familiar learner can reopen structure without a compulsory wizard. Step Prediction bridges Map and Build. State tracking connects Execute to Manipulate.

**Meaningful continuity > random interaction variety.** Do not change to an unrelated concept just to break up a repeated-looking activity. One pattern can progress through language → steps → code pieces → structure → execution → state. Preserve exact constructed source across related stages where applicable, rather than replacing it with a canonical solution before observation.

Future-facing metadata, documentation only:

| Proposed `learningIntention` | Meaning | Evidence boundary |
|---|---|---|
| `syntax-recall` | Recognise/recall Python notation or form. Supplied fragments permitted; explicitly disclose the support. | Not automatically logic-construction or unaided implementation evidence. |
| `logic-construction` | Choose/order operations, place blocks and reason about evolving state. Includes execution reasoning supporting that mental model. | Does not by itself prove recalled syntax or unaided authorship. |

Keep existing concept/execution/decomposition/implementation/debugging-transfer dimensions separately. The audit's intention labels describe recommended future emphasis, not executable classifications or historical evidence reinterpretation. Mixed tasks need a declared primary intention and explicit limits; do not infer all capabilities from one response. No `learningIntention` field is added to the current schema in this checkpoint.

Code Builder/Arrange may support decomposition/structure observations; Mini Coding may support implementation; Play/Tracker may support execution. Merely opening Play is not proof of understanding. Existing assistance policies govern revealed code/scaffolds; a future evidence adapter requires explicit review. Independent **skill** evidence continues to require qualified same-pattern, distinct-context transfer. Independent attempt and Independent skill state remain different.

## 6. Canonical default 13-task first-session design

This is the frozen **future default structure**, not a claim that the current planner/content can deliver it. Task 11 and Task 13 are learning roles, not extra forms. Tasks 9–10 are two task phases using form 9, with actual Play supporting repair.

| Task | Form / role | Purpose and continuity |
|---|---|---|
| 1 | Quick Select | Low-pressure recognition/entry. |
| 2 | Keyword → Code Mapping | Connect the problem's phrases to roles, logic and Python. |
| 3 | Step Prediction | Choose the first/next programming action in that pattern. |
| 4 | Code Builder | Select required program pieces for that example. |
| 5 | Arrange & Indent | Structure those pieces vertically and horizontally. |
| 6 | Play & Visualize | Run the SAME or directly related constructed program. Never arbitrarily switch example here. |
| 7 | Variable State Tracker | Fill intermediate state in that execution/pattern. |
| 8 | Manipulate & Observe | Change one element; observe a fresh real consequence. |
| 9 | Bug Hunt + Repair: locate | Identify a meaningful defect in the previous/closely related program. |
| 10 | Bug Hunt + Repair: Repair + Play | Correct that defect and inspect actual corrected execution. |
| 11 | Syntax Recall intention | Brief syntax reinforcement using Quick Select or another suitable one of the ten forms. |
| 12 | Mini Coding / full Problem Workspace | Exactly one substantial workspace; reduced scaffolding after sufficient orientation and eligibility, structure still available. |
| 13 | Transfer / Rematch role | Same computational pattern, genuinely different context using existing transfer relationships; delivery constraint below requires resolution before planner implementation. |

Tasks **2–7** should use one pattern and the same/closely connected authored example wherever possible. Sharing generic topic “loops” is insufficient if the operations/objective change. In particular, builtin `sum()`/`len()` average cannot replace explicit loop accumulation. Tasks 8–10 extend the mental model causally rather than resetting to disconnected quizzes.

### Constraints and unresolved delivery decisions

1. **Form cap:** Sections 4.2/7.3 and AC-04 still require at most three task instances of a form. The new continuity priority defeats arbitrary unrelated switching, not that hard cap. Plan continuity within the cap; report shortage if impossible. Do not rename an activity or call it embedded infrastructure to conceal another independently submitted task. Standalone Play counts as form 6; replay within a structural task is infrastructure, not a separately submitted task. Tasks 9/10 count twice under form 9. Task 11 and any Task 13 probe count under their actual action form. No counting algorithm changes here.
2. **Task 13 versus one substantial workspace:** The existing approved policy normally places a full new-context rematch after Summary/in a later session. Task 12 already occupies the one substantial workspace. Freeze Task 13's transfer purpose, but **do not insert a second full workspace**. A future approved implementation must choose either an eligible non-substantial transfer probe referencing the existing relationship, with tightly limited evidence claims, or a transfer/rematch bridge recommending the later full attempt. A recommendation alone is not a demonstrated transfer task or transfer success. Which delivery satisfies the 13-task design remains a product/content decision; this document does not silently invent a probe, count a recommendation as answered content or waive eligibility.
3. **Inventory availability:** The existing transfer relationships are workspace pairs, not ready-made Task 13 micro-probes. Current first-session eligibility has no transfer-source IDs. The frozen 20-item inventory also lacks complete Builder/Tracker/Step Prediction presentations and a continuous Tasks 2–7 bundle. A compatible future presentation/content-version and planning authorization is required; do not clone tasks or invent relationships to claim the sequence is implemented.
4. **Transfer before independent writing:** Task 12 is reduced-scaffold application after orientation, not automatic Independent skill proof. The overall progression can continue through Task 13/a later eligible transfer and subsequent independent writing. Do not promote a first-pattern learner simply to force that sequence, or award transferable independence for Task 12 alone.
5. **Canonical document vocabulary:** Section 7.2's legacy names describe the current inventory. This explicit decision freezes the future ten-form design without changing stored legacy forms. A future schema/renderer/session migration must be versioned and reviewed; no runtime rename or historical reinterpretation occurs here.

Existing approved transfer pairs: `shopping_subtotal` → `travel_distance` (`combine_store_display`); `student_marks_total` → `cafe_sales_total` (`accumulator_loop`); `average_marks_builtin` → `average_temperatures_builtin` (`builtin_average_store_output`). Only changed constants is not transfer. A temperature iteration task is not the counterpart of builtin average merely because both use temperatures.

## 7. Teacher-priority execution examples

These are **design demonstrations**, not newly authored curriculum items, runtime captures or evidence. Reuse the frozen non-empty marks `[12, 15, 18]` when demonstrating the complete programs. The values below are expected outcomes to verify through real Python in future implementation; no new execution was performed for this documentation checkpoint.

### A. Initialize once versus reset each iteration

Correct core:

```python
total = 0

for mark in marks:
    total = total + mark
```

Incorrect but executable exploratory core:

```python
for mark in marks:
    total = 0
    total = total + mark
```

For runnable demonstrations, precede either core with `marks = [12, 15, 18]` and append `print(total)` outside the loop. The learner moves the initialization block across the loop boundary, then Plays each actual arrangement. Preserve everything else.

| Event to inspect | Initialize once: expected accumulated value | Reset inside: expected behavior |
|---|---|---|
| After first update, captured later | 12 | 12 |
| Before second update | 12 | 0, after the second reset |
| After second update, captured later | 27 | 15 |
| After third update / terminal state | 45 | 18 |
| Final actual stdout | `45` | `18` |

Replay highlights the repeated reset line and its later captured `0`, then the update line. The learner must **see** 12 → 0 and 15 → 0 in actual state evidence. Do not show the pre-line state as if the reset/update has already executed, or simply tell the learner the rule instead of running the arrangement. The Tracker can ask intermediate cells before capture is revealed. The requested smaller illustration, mark 4 then 6 with total 0 → ? → ?, is a generic design illustration only, not a new frozen task dataset.

### B. Final print outside versus repeated print inside

Outside core:

```python
for mark in marks:
    total = total + mark

print(total)
```

Inside core:

```python
for mark in marks:
    total = total + mark
    print(total)
```

Precede both with `marks = [12, 15, 18]` and `total = 0`. Change only print indentation. Both execute valid Python and end with total 45; one prints **45 once**, the other prints **12, 27, 45 on successive lines**. Replay must show the actual print-line visits and genuinely captured stdout prefixes. Final locals alone cannot demonstrate this behavioral difference. The learner moves print one indentation level left/right, Plays and explains the observed number of outputs before repairing for a final-total-only contract.

## 8. Action language and visual requirements

Use specific directions: “Choose one answer”; “Drag the code blocks you need into the program” when dragging exists, with keyboard equivalents; “Put the lines in order”; “Move the loop body one level right”; “Fill in the value after each iteration”; “Click the line that causes the error”; “Change one value and run the code again.” Avoid “Check reasoning,” abstract policy terms and repeated pedagogical disclaimers in the normal learner flow. Keep essential save, error, assistance and trace-limit messages honest.

The existing display-copy cleanup helps wording but does not manufacture new interaction mechanics. Static homepage previews remain previews; they cannot count as implemented forms, real execution or successful task evidence.

## 9. Current implementation audit

Inspected current working tree, including uncommitted presentation work. Sources: [micro renderer](../features/interactions/micro-inspector.tsx), [micro schema](../content/schema/micro.ts), [Lab renderer](../features/interactions/code-arrange-lab.tsx), [Lab controller](../features/interactions/code-arrange-session.ts), [three Lab profiles](../content/interactions/code-arrange.ts), [session planner](../lib/session/planner.ts), [workspace](../features/problem/problem-workspace.tsx), [display copy](../lib/presentation/micro-copy.ts). “Distinct” assesses the central action, not quality or whether two topics differ. Partial target coverage is stated explicitly.

| Current name / implementation | Frozen target | Genuinely distinct action? | Current status | Selection-style only? | Gap and suggested future action |
|---|---|---|---|---|---|
| Quick Select | Quick Select | Yes as the base selection form; no novelty across its variants | Dropdown answers; some items have several fields, one also a free name field | Mostly yes | **Keep/redesign**: one concise response; review multi-field tasks separately without changing frozen answers now. |
| Keyword Mapping micros | Keyword → Code Mapping | No distinct manipulation yet; semantic matching intention exists | Several detached role dropdowns; not connected phrase/code targets | Yes | **Redesign** using authored connections/reverse focus; retain valid mapping meanings. |
| Prediction micros | Variable State Tracker where state is the objective; Play observation for output | No distinct multi-step tracking yet; value entry differs from selection | One/two free numeric fields plus optional real Inspect | No, value entry; still quiz-style | **Redesign/merge** final-value variants into appropriate observation/state presentations. Do not rename final-value Prediction to Step Prediction. |
| Sequence micro renderer | Step Prediction for action choice; Arrange & Indent when actual code is supplied | Yes: ordering text cards | Up/Down textual reasoning cards, no Python indentation | No | **Redesign** next-action demand or code presentation. Current whole-plan ordering is not the complete frozen Step Prediction form. |
| Code Arrange Lab, three profiles | Arrange & Indent | Yes | Real supplied rectangular Python, Up/Down/Indent/Outdent, visible horizontal lanes, wrong arrangements executable | No | **Keep/rename** presentation; all required cards are supplied, so this is not Builder. Order-only profile is an appropriate simple subset. |
| No candidate-tray program constructor | Code Builder | No implementation to assess | Absent | Not applicable | **Implement** inclusion/exclusion of required pieces and safe distractors after approval; no new topic. |
| Lab Play / workspace Step Through / micro Inspect | Play & Visualize | Yes: actual execution observation | Real worker capture; Lab/workspace replay; micro recorded story and optional raw events | No | **Keep/integrate** shared current-source execution across related tasks. Story/Inspect is partial compared with full interactive replay. |
| No intermediate-state input table | Variable State Tracker | No implementation of the full form | Two-value accumulator prediction is partial supporting content | Value entry only currently | **Implement/redesign** successive intermediate cells with actual capture comparison; not more final-answer fields. |
| Manipulation micros | Manipulate & Observe | Yes when the bounded parameter changes submitted Python | Actual fixture-token change, required real inspection; answer fields remain select/input | No: parameter → real run → observation | **Keep/redesign** clearer single-change comparison tied to current source; retain runtime gates. |
| Bug Hunt micros | Bug Hunt + Repair | No distinct defect-location control yet; real error inspection exists | Actual NameError/IndexError fixture, detached line/bound/correction fields | Response mostly selection; one has numeric entry | **Redesign** actual code-location selection and correction → Play. Choosing a correction currently does not rerun repaired source. |
| Workspace prompt/logic/code links | Keyword → Code Mapping | Yes | Authored forward/reverse keyboard-accessible mappings in the existing workspace | No | **Keep/reuse** mapping principles in micros; do not claim every micro already has them. |
| Problem Workspace | Mini Coding / Problem Workspace | Yes | Real editable Monaco, structure, immutable Hint, atomic Next Step/undo, worker Run/Stop/replay, dual results | No | **Keep** exactly one substantial item; preserve source/evidence policies. |
| Rematch/Transfer recommendation and workspace destination | Context role of one of the ten forms | Not a separate action form | Existing eligible distinct-context workspace recommendation/later route | No for full workspace | **Keep** transfer relationships; resolve Task 13 delivery rather than disguising a second full workspace. |

Actual `planSession("first-session-v1")` read-only inspection produced this unchanged current order: assignment recognition → output mapping → output prediction → assignment Code Arrange → reassignment prediction → given-input selection → NameError selection → checkout mapping → checkout text Sequence → `shopping_subtotal` workspace → update prediction → arithmetic manipulation → stored-result selection. It contains 13 tasks, with the workspace at **Task 10**, not the proposed Task 12. Current cap accounting uses legacy forms; this checkpoint does not alter it.

## 10. Frozen 20-micro audit

Inventory sources: [12 Foundations/Variables items](../content/interactions/foundations-variables.ts) and [8 Loops items](../content/interactions/loops.ts). IDs, versions, primary skills, contexts, fixtures, answers and existing dimensions remain unchanged. Intention below is future design emphasis: **S** = syntax-recall; **L** = logic-construction, including state/execution reasoning supporting construction. S/L is not a new evidence verdict. “No” means the current control is a repeated quiz mechanism, not that its knowledge is redundant. Targets are recommended future presentations, not implemented renames or permission to rewrite inventory.

| Exact ID | Current form | Frozen target | Knowledge point / intention | Current learner action | Genuinely distinct? | Recommended future mapping |
|---|---|---|---|---|---|---|
| `micro_py_assignment_role` | Quick Select | Quick Select | Assignment notation; S | Select receiving name in `score = 7` | Yes, base concise selection | Keep syntax recognition; no logic/implementation inference. |
| `micro_py_print_value` | Prediction | Play & Visualize | Output reading; L, existing execution dimension | Enter final printed 7; optional Inspect | No, repeated final-value input | Link real output to assignment/print visits; output prediction alone is not Step Prediction. |
| `micro_py_statement_order` | Sequence | Arrange & Indent | Define before use; L | Inspector: reorder two text cards; session: supplied Python Lab with Play | Yes, real ordering; Lab has code | Keep Lab presentation, simple depth-zero case; distinguish inspector from session delivery. |
| `micro_py_two_assignments` | Prediction | Variable State Tracker | Reassignment; L | Enter final score 9 | No, repeated final-value input | Extend to successive captured 7 then 9 cells; current one field is partial only. |
| `micro_py_output_mapping` | Keyword Mapping | Keyword → Code Mapping | Store versus display; S primary, role meaning also relevant | Two assignment/output dropdown matches | No distinct physical linking | Connect the phrases to actual assignment/print code and roles; declare mixed limits. |
| `micro_var_stored_information` | Quick Select | Keyword → Code Mapping | Given inputs versus calculated subtotal; L | Three given/calculated selections | No, multi-field selection | Map prompt values to input/result roles; currently not one concise Quick Select. |
| `micro_var_calculation_mapping` | Keyword Mapping | Keyword → Code Mapping | Inputs, multiply, store; L | Four role dropdowns | No distinct physical linking | Authored phrase ↔ operation ↔ Python connections for the same checkout example. |
| `micro_var_input_process_output` | Sequence | Step Prediction | Input/dependency/store/output order; L | Reorder four text reasoning cards | Yes ordering, but not one next action | Use a partial plan and choose/place the next eligible action; preserve alternative input order. |
| `micro_var_reassigned_value` | Prediction | Variable State Tracker | Update reads old state before replacement; L | Enter final count 5 | No, repeated final-value input | Intermediate old/right-side/new state cells, with real capture comparison. |
| `micro_var_direct_print_storage` | Quick Select | Quick Select | Printing versus keeping calculated result; L | Choose direct/stored and type result name | No, reused selection plus input | Reduce future recognition presentation to one concise contrast; separate name demand needs versioned review. Not Builder and not source-writing proof. |
| `micro_var_arithmetic_state` | Manipulation | Manipulate & Observe | Stored result is not a live formula; L | Change final x from 4 to 8, real Inspect, enter total 5 | Yes: causal parameter change and run | Keep single-value change and display actual unchanged total; do not infer recomputation. |
| `micro_var_assignment_before_use` | Bug Hunt | Bug Hunt + Repair | Name created before use; L | Real NameError, select blocking line/correction | No distinct localization; real inspection is useful | Select actual line; rearrange/choose correction and Play repaired source. |
| `micro_loop_repetition_mapping` | Keyword Mapping | Keyword → Code Mapping | Every/collection/body roles; L | Three role dropdowns | No distinct physical linking | Connect “every mark” to loop header and marks/body targets, with authored reverse access. |
| `micro_loop_collection_choice` | Quick Select | Quick Select | Visit each item versus print whole list; L | Select item iteration | Yes, concise base selection; same mechanics as other selects | Keep low-pressure recognition, then construct/observe that pattern. |
| `micro_loop_range_progression` | Quick Select | Variable State Tracker | Start, excluded stop, progression and indices; L primary; supplied syntax recognition secondary | Four dropdown fields | No, repeated multi-select quiz | Track successive indices and exclusive stop with actual loop capture; do not award loop-form recall from supplied `range`. |
| `micro_loop_iteration_state` | Prediction | Variable State Tracker | Current loop item and output; L | Enter second item/output 21 in two fields | No full successive-state interface | Table of successive visits, current item and corresponding actual output. |
| `micro_loop_accumulator_trace` | Prediction | Variable State Tracker | Previous total plus current item; L | Enter before-second 12 and after-second 27 | Partial intermediate-state demand, but same numeric controls | Strongest Tracker seed: successive mark/total rows with pre-line/post-effect distinction. |
| `micro_loop_reasoning_order` | Sequence | Step Prediction | Initialize once, update inside, print after; L | Order five text actions | Yes ordering, not one next-action prediction | Partial plan next-action choices; pair with existing marks Lab for real arrangement/indentation, not a new curriculum identity. |
| `micro_loop_boundary_defect` | Bug Hunt | Bug Hunt + Repair | Extra invalid index from bound; L | Actual IndexError, select bad bound, enter invalid 3/last valid 2 | No distinct localization; error reasoning differs | Select offending actual loop line, choose bounded correction and Play; no unsupported generalized diagnosis. |
| `micro_loop_bound_consequence` | Manipulation | Manipulate & Observe | Omission versus overrun; L | Choose stop 2/3/4, real Inspect, select consequences | Yes: parameter changes execution | Compare one changed stop per capture; retain fixed pages `[40,60,50]` and freshness gates. |

The future intention choices do not turn every execution question into proof of constructing a program. Existing execution dimensions remain execution. There is no frozen micro whose current mechanics implement the candidate-tray Code Builder. Several recommended mappings require new versioned presentations rather than a label replacement; changing response shape/answers/evidence requires separate authorization.

## 11. Highest-priority gaps and next proposed batch

| Priority | Gap | Required future demonstration, after approval |
|---|---|---|
| P0 | No complete Code Builder or true first/next-action Step Prediction | Choose necessary pieces, omit a distractor safely, place one next action based on dependencies; do not supply a full answer through Next Step. |
| P0 | Mapping micros are mostly detached role selections | Inspectable phrase → logic → code connections with keyboard and appropriate reverse mapping. |
| P0 | No same-pattern construction-to-observation Tasks 2–7 contract | Preserve the learner's constructed arrangement/source into real Play and intermediate-state tracking. |
| P0 | No full Variable State Tracker | Fill values at several steps, then inspect genuine captured transitions; accumulator reset becomes observable. |
| P0 | Bug Hunt responses do not select/repair actual program locations | Code-line/structure identification followed by explicit targeted correction and fresh Play. |
| P0 | New default cannot yet satisfy inventory/transfer delivery | Resolve Task 13 and versioned presentation eligibility/counting before changing planner or claiming 13-task conformance. |

Forms currently too similar: Quick Select multi-field variants, Keyword Mapping dropdowns and Bug Hunt detached choices; final-output/reassignment Prediction variants share numeric input; text Sequence variants share Up/Down controls. These can measure different content but are not ten distinct delivered affordances. Manipulation's actual source change, Code Arrange's two-dimensional structure, replay and Monaco are genuine existing distinctions worth preserving.

**Proposed next batch, requiring approval:** a bounded existing-pattern construction-to-execution pilot, not M4. First resolve Task 13 delivery and the versioned presentation/assistance-evidence boundary. Then use an existing oriented marks-accumulation example to connect mapping → one next-action prediction → candidate-tray Builder → existing Arrange & Indent → current real Play; add the intermediate-state Tracker only within an explicitly approved scope. Demonstrate initialization outside/inside and final-print indentation using the current worker. Do not rewrite all 20 micros or change the default planner as incidental work. No new topics, skills, transfer pairs, cloud/data changes, runtime policy changes or LLM calls.

Proposed verification for that later batch: pure construction/dependency/atomicity and source preservation tests; authored presentation references and support classifications; keyboard-only inclusion/movement/indentation/state entry; actual Python valid/invalid/exploratory runs, stale capture rejection and Stop; productive-failure paths; same-source continuity; unchanged complete regressions and production build. Separate future planner approval should cover safe order, same-pattern continuity, meaningful diversity within the cap, exactly one workspace, transfer eligibility and orientation before reduced-scaffold writing.

## 12. Scope, validation and repository state

This checkpoint adds this document and one reference in the curriculum planning map. Production code, schemas, planner, frozen 20 micros, canonical skills, evidence/assistance policies, cloud architecture, learner records, runtime and dependency pins are unchanged by this task. Existing uncommitted pedagogical UX cleanup is preserved.

Documentation verification: inventory IDs and current actions checked against actual content/renderers; current default sequence obtained by calling the existing pure planner read-only; transfer pairs checked against registries; relative links, form/task counts, whitespace and pre-existing-file preservation checked. This is not browser or learning-outcome verification. No application test/build rerun is claimed for this documentation-only task.

Prior cleanup verification remains as recorded in [its review](pedagogical-ux-cleanup-review.md): 1,408 unit/integration tests passed; full production browser suite 312 passed / 1 failed. The unresolved unchanged M3 device-deletion redirect assertion is not fixed or waived here. Future implementation/release must account for that separate known issue; taxonomy approval cannot turn the previous suite green.

At this checkpoint `main` tracks `origin/main`; local HEAD is `e7b3646e3bcd6f2e110d2ec6a4df5bdddbfe1443`. The pre-existing working tree had 15 modified tracked files and 8 untracked files. This design adds one modified planning document and one untracked design document: 16 modified tracked files and 9 untracked files total, nothing staged. No commit/push, production behavior change or M4 work. Stop for product-owner review.
