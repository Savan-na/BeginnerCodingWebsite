# M2.2: Full Learning Session Orchestration

Authority: [canonical specification](../../Product_Specification_v1.0.md), especially Sections 5?7, 14, 20?22 and AC-01?06/25/27, the approved V0.1 decisions, and the explicit M2.1 approval/M2.2 instruction. This foundation does not establish V0.1 release completion or M2.3 learner evidence policy.

## Boundaries

`lib/contracts/session.ts` defines strict, bounded schema-1 plans, latest task snapshots and meaningful events. `lib/session/planner.ts` selects frozen content without React, editor or runtime dependencies. `lib/session/state.ts` owns explicit progression and restoration validation. `lib/persistence/session-store.ts` owns native IndexedDB and revision compare-and-swap. `features/session/continuity.ts` handles debounced latest drafts, immediate meaningful saves, failure feedback and same-visit continuity. React surfaces compose these boundaries with existing micro, Lab and full workspace components.

Welcome is `/`; active and completed/review sessions share `/session?id=<UUID>`. The unchanged infrastructure preview moved to `/inspect/infrastructure`. Monaco CSS now loads with its editor component, so the first short task does not fetch editor or Python Wasm assets.

## Plan and orientation

Plans pin `v01-m1.3-m2.1`, `session-orchestration-v1`, content/presentation version 1, seed and effective eligibility. A validated plan contains 10?15 distinct content IDs, no more than three of a form, one substantial workspace and a Prediction or execution-oriented Lab. Code Arrange uses the existing Sequence form. A workspace requires a prior same-pattern recognition/sequence/mapping primer, declared skill prerequisites and Foundations output/prediction orientation.

The first 13-task plan implements witness A in the approved M1.3 audit; its statement-order item uses the full M2.1 Lab A presentation. Recognition and decomposition precede the shopping subtotal workspace. Reviewed task instruction grants *orientation*, never successful construction, mastery or independent transfer evidence. `orientationFor` records this distinction explicitly: each micro's primary skill supplies supported orientation; `micro_var_input_process_output` also orients output as recorded by M1.3. Lab B/C do not establish loop construction. Progression requires explicit reviewed/finished actions; merely opening a task does not grant prior-task orientation to the active path.

Normal seeds use stable hash ordering with deterministic bounded backtracking. Same effective eligibility, registry and seed reproduce the plan. Explicit caller-supplied transfer source IDs permit structural eligibility only; there is no derived learner qualification. Insufficient pools return a typed visible/plannable failure instead of cloning. The UI opens the fixed cold first-session scope; broader scopes and 10/15 lengths are pure planner/validation capabilities, not an adaptive topic selector.

## Progress and reuse

The generic micro renderer receives latest fields/order and submission callbacks; its authored checks and real-worker inspection remain unchanged. Incorrect answers do not advance. Editing invalidates current feedback; meaningful retries remain in bounded events. Continue records explicit review and advances one task. Finished answers remain reviewable.

The full Code Arrange component receives a session storage scope and a Finish callback. Real Play, actual trace/variables/stdout, keyboard order/indent controls, productive failure and the count-up timer remain intact. Session Lab records use `sessionLab:<session>:<content>:presentation1`; standalone Lab records retain their original keys. Explicit Finish supplies separate order/indentation findings and elapsed time, never syntax recall or mastery. Reload restores arrangement/time/finish but never trace authority.

Workspace entry flushes the session before navigation. The existing problem route receives only a session query parameter and an optional handoff banner. Actual local attempt identity is linked; source, hints and Next Step history stay in the existing attempt boundary. Return flushes workspace continuity and finishes the session task without claiming functional/concept success. Browser Back returns to the same ID/plan/position. Starting another attempt remains an existing explicit workspace action; reviewing an already finished workspace still allows returning to its session.

## Persistence, failure and privacy

Session records and the active-session pointer use prefixed keys in the existing product database/store. No migration, server, account or cloud data was added. Schema, content/bundle/policy versions, field/card references, predecessor finish state and plan constraints are validated before restoration/write. Incompatible data remains untouched. Positive-revision compare-and-swap cannot recreate a deleted record or overwrite a competing tab. Failure pauses saving with honest visit-only/conflict feedback. An in-memory coordinator supports same-tab SPA continuity; it cannot survive a full reload when storage is unavailable.

Only latest fields/order are persisted, with a 350 ms debounce. Events describe session start, interaction start, submission, finish, actual workspace link and session completion. There is no keystroke, movement, timer-tick or replay-frame log. Responses are bounded, events cap at 256 and saturation is explicitly recorded. Practice duration never changes correctness, progression eligibility or future scheduling.

Product-wide deletion uses the existing shared-store clearing boundary. Legacy workspace export omits unsupported Session/Lab records and reports the omission count; complete export remains M3. Session task completion is factual, not skill/attempt success. No historical assessment snapshot or session-level classification is introduced here: workspace identity links existing source/assistance records; current Run/trace authority remains transient. M2.3 must obtain fresh evidence or valid existing historical findings, never invent results for a completed task.

## Deferred and release limits

There is no mastery aggregation, adaptive scaffold/recommendation, evidence-triggered rematch, summary policy, Focus Mode, account/Supabase, new curriculum, remote analytics or LLM. The final surface lists completed tasks/forms and review controls only. Browser verification is local production Chromium; screen-reader/novice studies, cross-browser/deployed smoke tests and comprehensive export/retention release gates remain outstanding. Bounded search cannot guarantee every eligible pool or arbitrarily many novel sessions.
