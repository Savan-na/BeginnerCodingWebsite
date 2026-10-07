# M2.1 Interactive Syntax & Logic Lab

Authority: the [root specification](../../Product_Specification_v1.0.md), Sections 7.6, 12–16, 20–22; the product owner's M1.3 approval/M2.1 instruction; and the [timing clarification](../decisions/0003-code-arrange-timing.md). This is a Lab foundation, not Session assembly or mastery policy.

## Content and pure model

`content/interactions/code-arrange.ts` defines exactly three version-1 presentations of existing frozen identities: `micro_py_statement_order`, `temperature_iteration`, and `student_marks_total`. No original content record is rewritten. Schema validation checks existing identity/version/skills, unique one-line cards, complete initial permutations, depth bounds, dependency references/cycles and existing fixed output contracts. Profiles declare supplied syntax, decomposition evidence, execution eligibility and count-up timing eligibility.

The pure arrangement core uses relative dependencies instead of a canonical permutation. Independent accumulator setup lines can exchange positions. Order and indentation return separate findings; syntax recall is explicitly not assessed. Moves retain card IDs and source text, allowing wrong arrangements. Source generation joins cards in current order, with four spaces per depth and one terminal newline. Its one-based line map uses UTF-16 source offsets, matching JavaScript slicing; stdout positions use Unicode code points, a different documented unit.

## Real execution and replay

`CodeArrangeSession` composes the existing `PythonWorkerClient` and `TraceReplayController`, with no React or Monaco import. First Play captures real trace-mode Python in the dedicated Pyodide worker. Later Play/Pause/Previous/Next/Restart read that capture. No second execution simulator or debugger exists. Normal motion automatically advances recorded events; reduced motion starts a new capture paused while retaining explicit manual Play.

Snapshots correlate content/presentation versions, exact card order/depth, generated source and revision. A pending snapshot must still match when a result arrives; source/run/mode/status must match too. Every rearrangement invalidates capture, terminates pending execution and advances revision, including movements that restore identical source. Existing worker generation/request/run guards reject stale callbacks. A trace/error line highlights a card only when the result source matches the current structural map. Line events retain the existing pre-line semantics. Absent variables show “Not created yet”; captured `None` remains `None`.

## Additive stdout contract

Trace results optionally declare `stdoutCaptureVersion: 1`. Each real event stores `stdoutCodePointEnd`, the code-point length of stdout actually retained by the existing bounded Python stream at that boundary. Final stdout is stored once. Replay validates monotonic integer offsets against the actual string before slicing its code points. Unicode, newlines and partial UTF-8 output limits are therefore handled without text-based output prediction. Stderr is separate and never treated as stdout progress.

Normal Run has no capture version or events; final stdout and the shared byte cap are unchanged. Existing trace order, pre-line locals, trace/value caps and worker protocol remain unchanged. Legacy or malformed progress metadata yields unavailable intermediate output rather than fabricated evidence. A truncated trace can show only its captured prefix; it cannot imply later output occurred at an earlier event.

## Timer, Finish and local continuity

All three activities have the explicitly approved Practice Timer. `practice-count-up-v1` computes elapsed time from a monotonic anchor, not interval counts. Rendering intervals only update the display. Replay Pause and Python Stop do not freeze the timer. Explicit Finish freezes it, disables further arrangement changes and retains an available result; incorrect or unexecuted arrangements can finish. No correctness, independence, mastery or speed policy reads elapsed time. Storage saturates at one year with a flag; this bound never submits or ends an active task.

Local records use `lab:<contentId>:presentation1` keys inside the existing `beginner-coding-local-v1` / `attempts` product store. This isolates Lab interpretation from workspace attempt keys while preserving the existing product-wide deletion guarantee. Native IndexedDB transactions use compare-and-swap revisions and five-second operation deadlines. Save feedback becomes pending immediately on a change and only confirms the captured current state. Competing tabs get a reload warning rather than silently overwriting.

One latest bounded snapshot contains cards, pinned identity/version, revision and elapsed/finished metadata. There is no raw trace, generated source, movement history or per-second event log. Unfinished restoration resumes saved elapsed time without adding time away; finished time remains frozen. Reload always requires fresh execution. The legacy workspace export reports these unrecognised Lab records as omitted; a Lab export/new-attempt UI is deferred. Storage failure retains the current visit in memory with an honest warning. Browser crash before a pending save may lose that pending state.

## Presentation and limits

`/lab` provides simple rectangular cards and indentation lanes, four explicit keyboard controls, independent Check feedback, real execution location/variables/output/errors, replay controls and Finish. Relevant raw Python errors retain the existing authored explanation; no answer is revealed or silently repaired. Native controls, visible focus, readable order/depth and textual highlights avoid a drag-only or colour-only workflow. The timer is outside live status announcements.

Only depth 0/1 and the three frozen examples are supported. No nested-loop generalisation, new curriculum, workspace source editing, Session planner, mastery aggregation, cloud/account persistence, Focus Mode, mascot, countdown, LLM or live breakpoint functionality is included. Local Chromium automation verifies the mechanic; deployment, cross-browser accessibility, screen-reader testing and novice learning research remain release work.
