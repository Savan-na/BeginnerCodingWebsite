# Unit 12: deterministic authored teaching-error explanations

Authority: [canonical specification](../../Product_Specification_v1.0.md), Sections 8.9, 9–10, 12.6, 19.4–19.5, 20.3, 21 and 22.3; AC-15–18, AC-27–29 within the first workspace. The explicit Unit 12 approval limits this work to technical explanations. It does not authorise misconception diagnosis, automatic repair, persistent error histories or later curriculum.

## Boundaries and content

Real normal Run → existing structured Python error → pure `explainTeachingError` lookup → transient `TeachingErrorSession` → thin React presentation and independent Monaco decoration. The worker has no teaching policy; assessment, assistance, replay and persistence policies remain independent.

`content/python/teaching-errors.ts` contains schema 1 registry `python_foundations_teaching_errors`, content version 1. The five stable explanation IDs are `python_error_name`, `python_error_syntax`, `python_error_type`, `python_error_zero_division` and `python_error_index`. Strict validation rejects incomplete/duplicate inventories, invalid IDs, extra fields, non-paragraph explanations, code-revealing entries and a SyntaxError Debug promise. Runtime interpretation uses separate policy `authored-python-error-v1`.

Explanations describe an error class in one short authored paragraph. They do not interpolate a guessed variable, missing token or conceptual diagnosis. Lookup uses the actual structured exception class, not a console-text regex. NameError can refer to existing variables help; SyntaxError and TypeError can refer to tools help. The current problem's tools Hint concerns assignment, addition and output, so division/index entries offer no misleading Hint reference. Existing Debug remains available for those executable failures.

## Result and freshness

The result contains status explained/unsupported/unavailable/stale, policy version, exact source and source revision, workspace/attempt/problem/content identity, evidence snapshot, latest run ID/runtime epoch, execution mode/status, copied raw error/message, registry and explanation IDs/versions, validated source location, safe action references and literal `codeRevealing: false`. It contains no generated Python or edit operation.

Every model change increments the transient revision, including identical text events, Next Step, Undo and Reset. Matching source text alone cannot revive old authority. New/restored attempts instantiate a new coordinator and workspace identity. A Run snapshot is captured before the worker publishes loading; only that run can provide its terminal result. Runtime epochs advance with new run/result identity. Old, duplicate and terminal callbacks cannot supersede the accepted run. `isTeachingResultCurrent` and a fresh policy evaluation are checked again at action time against the actual Monaco model.

Only a matching failed normal Run with usable structured error fields can explain current code. Debug clears normal teaching authority and remains Unit 11 inspection. Success, Stop, limits and initialization failures cannot manufacture Python teaching evidence. After an edit, only an actual earlier normal-Run Python failure produces a stale notice; an earlier success or loading state does not create an imaginary stale error.

Structured message/traceback bounds use Unicode code points, matching Python's existing 2,048/8,192-character slices. Missing/malformed fields produce unavailable help. Unknown structured exception classes retain exact raw evidence and a deterministic unsupported notice. No diagnosis is derived from stdout or stderr, even when it looks like an error.

## Original evidence and location

The original exception class, message and traceback remain readable beside the teaching paragraph. Stale raw evidence is labelled as an earlier Run. `raw-error-report.tsx` renders usable string fields exactly and explicit unavailable text for malformed fields, avoiding unsafe React children. A named raw-report region replaces the learner route's repeated full-trace alert; a short polite teaching announcement identifies the new error. The infrastructure route retains its existing alert behavior.

Locations must be positive safe integers, within the exact source, on a non-blank line. Unsupported locations receive a readable notice without a highlight. A separate decoration collection checks the current model/source and clears synchronously on every content change. It never writes text, selection, comments or undo state.

A genuine existing runtime defect was corrected: arbitrary exception `lineno` could identify another file. The harness now trusts compiler SyntaxError line data only for `<student>` and otherwise uses the final actual `<student>` traceback frame. Original messages/tracebacks, worker protocol, tracing and all quotas remain unchanged. A real manually raised foreign-file SyntaxError test verifies this provenance rule. The browser worker remains a responsiveness boundary, not a hardened adversarial sandbox.

## Learner actions and independence

Native details expose the paragraph and reliable line information. Debug and Hint actions are optional, explicit and keyboard accessible. SyntaxError does not offer Debug because compilation may yield no useful replay. Inspect with Debug calls the existing trace execution; it does not implement another debugger. Open relevant Hint calls the existing authored reveal callback and records its existing ID/category/strength/band/attempt metadata. The explanation itself records no code exposure and reveals no Hint automatically.

Unit 7 independently computes functional/concept findings. Unit 8 independently derives attempt assistance. A technical explanation cannot infer a misconception, apply a repair, replace either policy or turn zero help into Guided Independent. Next Step still uses Unit 2→5 selection/planning/application and explicit targeted-repair acceptance. Debug retains its existing assessment boundary: a fresh normal Run is required for current functional completion afterward.

## Lifecycle, privacy and verification

Reset, Next Step and Undo invalidate through model changes. New attempt, confirmed deletion, reload and conflict recovery remount fresh transient state, including when restored source is identical. Current explanations, raw errors and decorations are not stored in IndexedDB or local export. No persistence schema, assistance policy, dependency, runtime quota or existing test changed.

Tests combine strict authored validation, pure policy/coordinator cases and real production-browser Monaco/Pyodide errors. They cover all five classes, unknown/malformed evidence, source/run freshness, safe lines, source immutability, actions, assessment/help separation, lifecycle, export, keyboard access and Stop. The [Unit 12 review](../phase-2-unit-12-review.md) records final executed results and remaining release limitations.
