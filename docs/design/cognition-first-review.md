# Cognition-first design review

## Review target

**Make the invisible visible, the unfamiliar familiar, the abstract understandable,
and the understanding transferable.** Follow the [product specification](../../Product_Specification_v1.0.md)
and the [workspace presentation decision](../decisions/0022-cognition-first-workspace-presentation.md).

The first review fixture is Total student marks. The intended beginner reads a short
English prompt and can add integers; the Combined task builds on variables, lists
and basic output. Do not assume they know what a frame is, whether a loop resets
the total, or whether saving a variable also prints it. They need to connect a
single mark, the previous sum and the updated sum, then predict where execution
goes next. In the review, ask them to explain a change, predict what moving
`print(total)` into the loop will do, and solve the same pattern with different
meaningful input in a new context without replay. Do not add these observations
to the product's scoring or treat successful navigation as learning evidence.

## Reuse rules

- Use plain action names. The most useful next action gets primary styling; support
  remains discoverable and is never a penalty. Guest entry remains direct.
- Use the same dark palette and blue primary actions as Home and Quick Practice.
  Pair replay colour with a line number and event wording so colour alone never
  determines meaning.
- Keep code and the closest useful explanation together. Put longer explanations behind
  an existing disclosure. Remove cues that obscure the content they are labelling.
- Present code, output and the observed value at the same time point. A previous recorded
  value is not necessarily an assignment: adjacent events may be from different calls.
  Do not show a current line highlight for non-line events.
- Keep switching and resizing orthogonal to learning behavior. Do not remount Monaco,
  rerun Python, lose the selected replay step, or log help when changing layout.
- Reuse existing authored prediction, mapping and transfer tasks rather than creating a
  compulsory instructional wizard or showing the target solution.

These rules apply Mayer's [coherence, signalling and contiguity guidance](https://www.cambridge.org/core/books/abs/cambridge-handbook-of-multimedia-learning/principles-for-reducing-extraneous-processing-in-multimedia-learning/F29A19FCD34C542806F736E0661C05F5),
Paas and van Merrienboer's [working-memory design guidance](https://doi.org/10.1177/0963721420922183),
Sorva's [notional machines review](https://eric.ed.gov/?id=EJ1042409), and
[PRIMM](https://doi.org/10.1080/08993408.2019.1608781). These are design rationales,
not evidence of outcomes for this site.

## Local verification

Scope: specification sections 3, 5.1-5.5, 8, 12.7 and 20.3; AC-07, AC-09,
AC-10, AC-15, AC-17, AC-18 and AC-27. Presentation files are the shared
layout picker and stylesheet, the three workspace entry views, the replay panel
and editor decoration wiring, and learner-facing landing, pace and data copy.
No curriculum definitions, help rules, tests used to assess learner programs,
session policies, persistence, runtime protocols or deployment settings change.
The summary's recommendation now requires both a recorded assisted success and
a matching authored transfer relation before labelling a path an assisted rematch.
This restores the existing Section 17 intent; the eligibility and evidence
thresholds are unchanged.

In a wide window, verify first entry through Practice path, hover then selection,
remembered choice, keyboard selection,
and a recorded run where the previous total is 12 and the current total is 27.
Switch layouts without changing source or replay position. In narrower windows
check wrapping, focus, access to results and the saved status. Review home,
pacing, practice and data entry points as part of the same guest journey.
Automated behavior is covered by the browser layout and replay tests; this is
not a novice study. Observe genuine beginners to learn whether the picker
distracts at first open and whether the snapshot comparison supports transfer.

### Local review evidence

- Checked rendered views at 1440, 1024 and 390 CSS pixels. Fixed the narrow
  title/save overlap and made guided cues reserve space so a click does not
  move its own target before activation.
- Production build, type check, lint and content validation passed. The final
  unit run passed 1,758 tests. The final targeted browser run passed 27 tests
  covering the layouts, Practice path, Quick Practice and summary.
- In the browser review, verified that a real recorded total changes from 12 to
  27 while the next highlighted line is the loop header, not the update line.
  Swapping layout keeps the same run, frame and source. The layout picker does
  not record learner evidence.
- This is a local build review, not deployment approval or a novice learning study.
