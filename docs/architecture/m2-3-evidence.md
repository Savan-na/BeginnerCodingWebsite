# M2.3 local evidence architecture

Authority: the root [product specification](../../Product_Specification_v1.0.md), especially Sections 11.4, 14–17, 21–22 and 25, and the product owner's M2.3 approval/resume instructions. This document describes implementation; it does not replace product requirements.

## Boundaries

`workspace-findings.ts` is a read-only bridge. It clones existing Functional, Concept and attempt-classification findings exactly. It can pass an `off_by_one_boundary` observation only through the existing `diagnoseBoundary` validator using matching source, content, runtime and parse evidence. It does not grade, classify assistance, execute code or edit Monaco. The workspace reader rejects a source/run/classification change during asynchronous boundary parsing. Session return additionally checks the current attempt, source revision and both assistance histories before capture.

The existing `historicalFinding` policy validates the closing attempt against authoritative findings and assistance history. Evidence extraction consumes that result. No alternative completion classifier was introduced. Historical evidence cannot act as a live Run result after reload.

`learning-observations.ts` converts finished authored responses and actual closing workspace findings. `learning-state.ts` derives skill × dimension states and the scaffold-policy boundary. `recommend-experience.ts` produces one feasible seeded next session, using the existing planner. `session-summary.ts` builds learner-facing summary inputs. React renders these outputs; it contains no assessment, exposure threshold or promotion rules.

## Observation contracts

Schema 1 / `bounded-learning-evidence-v1` records identity, canonical skill/dimension, task/version, pattern/context, outcome, assistance, role, functional/concept outcomes, original attempt completion, reveal count, run/source revision, time and optional validated misconception provenance. Transfer records point to their earlier source observation. A rematch flag can coexist with the transfer role. No source text, full trace, timer ticks, key history or pointer coordinates are stored here.

Micro evidence is restricted to authored skills with a compatible authored dimension. The response is checked again against the existing answer rule; a conflicting stored `correct` flag is not credited. Reviewed instruction may supply planner orientation regardless of correctness; orientation is explicitly different from successful evidence.

Code Arrange stores separate order and indentation facets in Decomposition. Depth-zero activity A has no indentation objective. B/C have both facets. The frozen accumulator skill has no Decomposition dimension: its activity findings remain in session history, but formal credit goes only to compatible declared skills (for C, `construct_loop`). Supplied syntax never emits Implementation or syntax-recall evidence. Simply playing its real program is not proof of learner prediction. Duration has no grading or policy effect.

Workspace construction/objective evidence uses Concept and/or Implementation only where canonical declarations support them, plus the boundary skill's Debugging/Transfer dimension. It does not infer decomposition reasoning, trace interpretation or prediction from pressing Run. Historical compatibility aliases are not translated into canonical credit. Functional PASS with Concept FAIL is retained as a split result, not generic success. Concept PASS with Functional FAIL can support a Concept finding while construction remains partial. Unsupported interpretation remains partial/uncertain. Missing or stale findings are not invented.

Assistance takes the strongest actual existing band: none, reference, reasoning, strong scaffold or code revealing. Reveal counts come from the existing classifier, including canceled previews, Undo and rollback; redo of a request remains deduplicated there. Step Through and time do not create exposure.

## Exact bounded policy

An observation group is one micro response, one finished arrangement (both facets together), or one attempt/run for a workspace. Different numbers, Runs or retries of the same authored content ID are not distinct tasks. An arrangement group succeeds only when all its credited facets pass; correct order cannot erase wrong indentation.

Closing identity also includes the actual assistance band and revealing-request count. Returning to unchanged source after additional help therefore cannot reuse an obsolete exposure record. At most the first and latest disclosure snapshots are retained inside the same Run group; they are not distinct tasks. A later recorded reveal prevents using an older snapshot of that same attempt as a no-reveal transfer witness. The authoritative assessment/classification and full attempt assistance history remain unchanged.

For each skill/dimension retain twelve most recent meaningful groups plus at most three successful witness groups. Witnesses retain distinct successful tasks and, when present, an authored transfer together with its source. At most fifteen groups are retained per pair. Two facets per group and at most seventeen skills × five dimensions impose a conservative schema cap of 2,550 rows. Storage is bounded rather than an unlimited historical score. Meaningful observations may be pruned; the full immutable assistance history remains in the existing attempt store.

Derivation evaluates bounded twelve-group prefixes of the retained evidence. It preserves the highest justified earned state, with the actual retained witnesses available for reproduction. No unexplained cached mastery label is stored.

- No Evidence: no valid observation.
- Exploring: meaningful partial/error/attempt evidence.
- Developing: wrong/partial-to-success progress across observations, or an appropriate successful Supported workspace completion.
- Reliable: two successful distinct authored tasks, including required Concept success for workspace evidence, without repeated unresolved misconception in the promotion window.
- Independent: Reliable plus a successful no-code-reveal workspace attempt and a successful declared same-pattern/new-context transfer with Functional and Concept PASS. One Independent attempt alone is insufficient.

A single contrary observation sets review status without erasing capability. At least two contrary groups among the last three, or a repeated unresolved misconception in the recent window, recommends temporary structure. A subsequent successful attempt at the affected authored task resolves that misconception for promotion purposes. Prior earned capability remains retained; uncertainty and repeated difficulty do not produce punitive labels.

The audit contains contributing observation/task/context IDs, assistance bands, validated misconception IDs, transfer witnesses, recent-window IDs and the exact rule. It is internal, not a learner diagnostics dashboard.

## Scaffold and recommendation policies

`evidence-scaffold-v1` is a separate typed presentation domain. Guided is the conservative unseen/insufficient pattern default. Supported requires two successful distinct attempts, the authored independent Input/Process/Output response witness and the most recent success without code reveal. Independent requires successful distinct problems and different contexts including no-code-reveal success. A successful Independent source attempt can offer an available authored Transfer. Repeated contrary evidence additionally flags temporary support. “I need more structure” requests Guided help without erasing observations. The existing workspace retains its available logic/pseudocode/Hint presentation; this work does not introduce Focus Mode or hide help.

`authored-next-experience-v1` focuses the latest workspace's declared primary skill and construction dimension where supported; otherwise it focuses the latest micro dimension. Candidate ordering is lexicographic: weakness in that focus, recent unresolved validated misconception, assisted-success relationship, different context, less recently used form, stable authored ID. There is no opaque score or speed input. Every candidate must obtain a valid 13-task plan with one workspace from the existing planner before becoming the one recommended action. A closest valid path includes an internal limitation; unavailable content is never generated.

The planner now accepts optional `preferredTaskKeys` as explicit reproducible eligibility inputs. Existing stored plans without this additive field retain their seed/tasks and restore unchanged. Preferred content cannot bypass prerequisites, orientation, uniqueness, the form cap, length or the single-workspace rule. For the frozen boundary pattern only, its authored Bug Hunt is valid prior orientation: previously the planner required an unavailable mapping-style orientation for that pattern. No curriculum or prior test was rewritten.

Supported shopping → travel, marks accumulation → café sales, and builtin marks average → temperature average use only the frozen registry relationships. A subsequent rematch is a new standard session, never a second substantial workspace inserted into the completed session. Earlier Supported findings remain unchanged.

## Local persistence and Summary

The versioned evidence ledger uses `learning:evidence:v1` in the existing IndexedDB database/store. Read/modify/write occurs in one bounded transaction; concurrent appends read the latest ledger rather than overwrite a stale cached label. The writer requires the referenced session to exist and validate, preventing recreation after deletion. Unsupported schema, policy or references abort without replacement. States, Summary and recommendation inputs are recomputed from validated rows on load.

Workspace return captures only current real findings. Summary also extracts finished micro/Lab history. M2.2 records can contribute their actual recorded micro/Lab observations, but missing historical workspace results cannot be backfilled from current source or an assumed successful Run.

Failed writes retain at most eight sessions' bounded closing observations in visit memory. This does not block the existing session return. When storage cannot even open, Summary states that findings are visit-only and will be lost on refresh. It does not expose a saved adaptive-next-session action that a full reload could not restore. An opened but incompatible ledger is kept and no recommendation is fabricated. Normal saved Summary supplies one keyboard-accessible next-session action and keeps the thirteen factual review controls.

Capability/dimension states are text, not colour-only or percentages. Assistance disclosure is neutral. Internal policy/evidence/misconception IDs are not rendered. Practice Timer contributes neither outcomes nor priority. Legacy Workspace export still does not unify session/Lab/evidence data; that remains M3 work, explicitly outside this batch.

## Validation boundaries

Unit tests exercise the bridge with actual Tree-sitter Python grammar and unchanged assessment/classification policies, extraction, state/transfer witnesses, preservation, policy versions and bounded visit memory. Production-browser tests use editable Monaco, actual worker execution and actual response/arrangement controls. Local Chromium validation does not establish deployed-browser, cross-browser, cloud/privacy/RLS or complete V0.1 release approval.
