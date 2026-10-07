# Approved decision: Practice Timer and first M2 priority

Date: 7 October 2026 (Australia/Brisbane). Product decisions approved by the product owner in the M1.2 approval/M1.3 instruction. Implementation remains subject to the M1.3 review gate.

Authority: [canonical specification](../../Product_Specification_v1.0.md), especially P10, Sections 4.2, 7.2/7.4/7.6, 22.5 and AC-06. This record supplements [initial policy](0001-v01-implementation-policy.md); its assistance, fixed non-empty dataset, one-workspace, runtime and zero-LLM rules remain binding.

## Practice Timer supersedes countdown Timed Pulse

Practice Timer starts at **00:00** and counts up. It is optional on eligible short interactions after untimed orientation/practice. There is no countdown, deadline, automatic timeout or time-triggered submission. **Finish task** is learner-controlled and freezes elapsed time. Do not name this control Stop: Python execution Stop retains its existing termination meaning.

Elapsed time does not change correctness, mastery, attempt classification or assistance policy. No speed ranking, public comparison, leaderboard or slow-completion shame is allowed. The main workspace stays free of artificial time pressure. Runtime initialization/execution, output/trace and storage/analysis safety limits remain intact; they are engineering boundaries, not learner deadlines.

No timer UI or runtime migration is implemented in M1.3. The existing internal fields `timedPulseEligible` and `pulseRequiresPriorUntimedPractice` now mean optional **Practice Timer eligibility** and **prior untimed practice required**, respectively. They do not authorize old timeout behaviour. Seven frozen items retain their existing flags; no eligibility is broadened. Historical review reports retain their original language as checkpoint evidence. The frozen curriculum documents have a supersession note; their IDs and metadata tables are unchanged.

M2.1 must introduce a versioned compatibility reader and a validated count-up timing contract before consuming these fields. Map each old eligibility flag explicitly, preserve old content/attempt interpretation and reject conflicting dual fields. Do not rename persisted IDs or mutate old records merely for terminology. No countdown mode may be emitted by the adapter. See the [M2.1 plan](../m2-1-implementation-plan.md).

## Syntax Recall is separate from Logic Construction

Syntax Recall asks whether a learner recognises/recalls Python syntax. Logic Construction asks whether the learner can order steps, position a loop body, choose meaningful indentation and understand state changes. Early training may supply all required code lines. Successful arrangement of supplied lines must not be described as unaided syntax recall or independent workspace authorship.

This explicitly permits supplied-line Code Arrange within the Lab; it does not authorize a full-answer reveal through workspace Hint/Next Step or a replacement of learner source. Record the supplied scaffold distinctly in future interaction evidence, without fabricating applied Next Step events. Future skill policy must respect the demonstrated dimension and assistance; no mastery policy is implemented here.

## M2.1 highest priority: Interactive Syntax & Logic Lab

Freeze priority in this order:

1. Code Arrange: scrambled rectangular line cards, vertical execution order and horizontal indentation.
2. Play: actual Python execution and a beginner presentation of the existing bounded trace replay.
3. Practice Timer: count up and learner-controlled Finish task on eligible short interactions.
4. Integration with existing interaction contracts/renderers and bounded evidence.

Code Arrange is a Sequence extension, not Scratch-style jigsaw decoration. Explicit Move up/down and Indent/Outdent controls must permit keyboard completion without dragging. Incorrect order/indentation remains possible: attempt, inspect, revise. No correct-answer snapping or immediate full solution after an error.

Play assembles exact source from the current cards and uses the existing dedicated worker. Highlight the corresponding card/source line and actual relevant variables/stdout across recorded events, including repeated loop visits. Preserve pre-line trace semantics. Show genuine Python syntax/indentation errors and safely mapped locations; run executable logical mistakes and show their real consequences. Do not fabricate trace or output transitions.

Replay may expose Play, Pause, Previous, Next and Restart replay. No live breakpoints, step over/into, call-stack UI, watches or second fake debugger. Existing Stop/runtime safety and stale-event guards remain required.

Initial examples reuse frozen Foundations order, `temperature_iteration` and `student_marks_total`; no new topic, workspace or micro definition is added by this decision. Mascots, birds, cartoons, video or characters are not dependencies. Focus Mode and other optional workspace refinements are lower priority. Other required forms remain in V0.1.

M1.3 is the final M1 batch; there is no M1.4. M2.1 is planned, not implemented. M1.3 changes remain uncommitted until review approval.
