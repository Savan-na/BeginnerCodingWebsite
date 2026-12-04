# V0.1 implementation policy

Status: approved by the product owner on 4 October 2026.

This decision record clarifies [Product_Specification_v1.0.md](../../Product_Specification_v1.0.md); it does not replace or weaken that specification. The root specification remains the single canonical source. Do not create a divergent copy under `/docs`.

## First vertical slice

Use: "Define two numbers, add them, store the result in a new variable, and print the result."

Prove the connected experience: problem text -> clickable natural-language mapping -> Problem Anatomy / programming logic -> Hint -> structured code workspace -> Next Step -> real Python Run / Stop -> output/error feedback -> separate functional and concept results. Preserve linked pseudocode and the specification's other mapping invariants.

## Assistance classification

| Assistance | Initial classification |
|---|---|
| Python tools | Non-code-revealing reference help |
| Variables | Non-code-revealing reasoning help |
| Programming logic | Non-code-revealing reasoning help |
| Pseudocode | Strong reasoning scaffold, not automatically code-revealing |
| Code structure | Strong scaffold |
| Next Step | Always code-revealing |

Classify authored hint content explicitly. A category is not permission to disguise answer code as reasoning: a concrete answer skeleton still disqualifies Independent under specification Section 15.4. Hints never change learner source. Record category, strength, and actual code-revealing status separately from applied Next Step counts.

## Attempt classification

- Required functional and concept results must both succeed for completion; otherwise the attempt remains Incomplete.
- Functional plus concept success with no code-revealing assistance may qualify as Independent.
- Exactly one applied Next Step results in at most Guided Independent.
- Two or more applied Next Steps result in Supported.
- Keep classification in a pure, versioned policy module; later learner research may change thresholds without changing UI or rewriting event history.
- Revealed and applied assistance remain distinct evidence. Undo/reset does not erase assistance history. A revealed but unapplied code-revealing action must not accidentally qualify an attempt as Independent merely because the applied count is zero.
- These attempt rules do not replace the separate skill-evidence and transfer requirements. Remaining classification cases involving other code-revealing help must preserve the specification's independence invariant and be explicitly documented when implemented.

## Reflection Gate

Do not implement Reflection Gate in the first vertical slice. Reserve it for the later session/policy phase. The intended future default is to consider it only on the third consecutive Next Step request when there has been no meaningful manual edit or Run between requests. Define meaningful-edit semantics in that later phase. The Section 22.2 Reflection Gate fixture is deferred with this feature, not silently removed from the eventual test strategy.

## Session and rematch policy

A standard session contains exactly one substantial Problem Workspace item. After code-revealing support, normally recommend a full same-pattern/new-context workspace rematch after the summary or in a later session. Do not insert a second substantial workspace into that standard session or evade the rule by renaming its interaction form.

## Content objectives and execution contracts

- Builtin average tasks and explicit-loop accumulation tasks are separate learning objectives. Success on a `sum()` / `len()` task is not evidence for explicit loop construction.
- First average-style content uses an explicitly non-empty fixed dataset. Test empty-input behaviour only when the learner-visible execution contract explicitly introduces that constraint.

## Runtime and scope invariants

- V0.1 has zero LLM calls or dependencies; learner code is not sent to an LLM.
- Debug means bounded replay of actual execution trace data. Do not implement live breakpoints, step-over/step-into controls, watches, or a VS Code-style debugger.
- Real Python runs in a dedicated worker. Stop terminates/recreates that worker. Functional and concept results remain separate.

## Original Phase 1 implementation authorisation

This section records the 4 October 2026 starting boundary. Subsequent approvals and the 4 December 2026 [release-readiness authorisation](0004-release-readiness-authorisation.md) supersede its stage limit, without changing the learning policies above.

Preparation is approved. Before generating application code, confirm `https://github.com/Savan-na/BeginnerCodingWebsite.git`, commit the preparation documents and this decision record, and push the checkpoint successfully.

Only Phase 1 Infrastructure Foundation is currently authorised after that checkpoint: pinned Next.js/React/TypeScript/Tailwind, clean feature boundaries, Monaco, browser Tree-sitter Python, dedicated-worker Pyodide Run/Stop, shared contracts, content-schema validation, Vitest, and Playwright. Work toward the first slice without implementing Phase 2 behaviour prematurely.

Do not build Dashboard, authentication, Supabase persistence, session recommendations, large navigation, gamification, or later-phase features. After Phase 1, run type checking, linting, content validation, unit/integration tests, browser smoke tests, and production build; report evidence and limitations, then stop. Phase 2 needs separate product-owner approval.
