# Repository instructions

## Product authority and current stage

- Read the complete root-level `Product_Specification_v1.0.md` before making architectural or product-level changes. Re-read the relevant behaviour, contracts, and acceptance criteria before each implementation task.
- Treat that specification as the authoritative product specification and single source of truth. This file and implementation plans are operating guidance, not replacement specifications.
- Follow the specification's Section 0 decision priority. Preserve the distinction between required behaviour, proposed defaults, optional behaviour, and deferred features. Use proposed defaults unless testing reveals a concrete problem; document a change before substituting different behaviour.
- Never simplify, reinterpret, or silently change product behaviour merely because a simpler implementation is easier. Surface conflicts and unresolved product decisions explicitly. Changes affecting learner-visible behaviour, assistance evidence, or completion require a specification update or an explicit product decision, not an undocumented engineering shortcut.
- Read the approved clarifications in `docs/decisions/0001-v01-implementation-policy.md` alongside the specification. They preserve the specification and record the product owner's initial assistance/completion, session, content, and runtime policies.
- The initial Phase 1 checkpoint and later milestone approvals are historical. The product owner authorised bounded release-readiness work in `docs/decisions/0004-release-readiness-authorisation.md`, then chose a narrower guest-only portfolio demo as the next deployment in `docs/decisions/0005-portfolio-demo-scope.md`. Track the full public V0.1 gates in `docs/release-readiness.md`. The root specification and approved product clarifications still control learner behaviour and exclusions. Do not add a Dashboard, gamification, generic AI tutor, or other excluded features.
- Keep `Product_Specification_v1.0.md` at the root as the canonical document. Link to it from future documentation rather than creating a divergent copy at the alternative path mentioned in Section 27.1.

## Learning and workspace invariants

- Preserve flow-based and step-based beginner learning: varied micro-interactions follow authored prerequisites, and each programming step is a meaningful unit of reasoning or action. Random presentation must not replace structured learning.
- Preserve the connected, inspectable mapping: natural language / problem meaning <-> programming logic <-> pseudocode <-> ordinary Python code <-> actual execution. Support authored reverse mappings and keyboard access; omit uncertain mappings rather than presenting incorrect links.
- Preserve first-exposure scaffolding. Show problem structure or an explicit first reasoning prompt before an unexplained blank editor becomes the main demand. Independent and Transfer presentation is appropriate only after prior orientation to the pattern. Keep structure available on request at every level.
- Keep Problem Anatomy, the simple Logic Canvas, pseudocode, code, help, and runtime connected in the workspace. The learning flow is not a compulsory wizard.
- Visual code zones and mappings are overlays. They must not alter saved source, impose mandatory comment lines or slots, or invalidate alternative Python layouts.
- Preserve the distinct controls and assistance evidence for `Hint` and `Next Step`.
- `Hint` teaches reasoning and never modifies student code. Provide the five authored categories in Section 9 through one Hint entry; record category and strength. Missing authored content must not produce invented generic hints.
- `Next Step` reveals or applies at most one atomic programming action: one semantic step node, one step ID, and one explanation. It must analyse current source and the authored step graph, not copy successive lines of a reference answer or reveal a complete solution.
- Follow Section 10 analysis priority: incomplete syntax first, a known runtime blocker only if its source still matches, completed semantic steps, then the earliest unmet prerequisite-compatible step. Respect variable-name alternatives and harmless reordering, spacing, and comments.
- Preserve learner code. Targeted repairs need the learner's explicit acceptance; edits must be safely scoped and undoable to the exact prior source. Low-confidence or ambiguous analysis must fall back to relevant help without destructive editing or declaring unfamiliar valid code wrong.
- Keep functional correctness and learning-objective assessment separate. Completion requires both required results; correct output alone does not prove the concept was practised.
- Keep attempt completion, per-skill/per-dimension evidence, and scaffold level distinct. Code-revealing assistance prevents an Independent attempt. Independent skill evidence additionally requires successful transfer to a genuinely different context, not merely different numbers.
- Help remains available and non-punitive. Do not permanently downgrade scaffolding after one failure or turn support use into a penalty. Keep "I need more structure" available.
- Apply the approved attempt thresholds in an isolated pure policy module when that learning policy is implemented: one applied Next Step permits at most Guided Independent; two or more mean Supported; Independent requires functional/concept success without code-revealing help. Preserve event history and the distinction between revealed and applied help.
- Defer Reflection Gate until the later session/policy phase; do not implement it in the first vertical slice. Its future default considers the third consecutive Next Step request only when no meaningful manual edit or Run intervenes.

## V0.1 scope and technical boundaries

- Implement only Python Foundations needed for Variables/Arithmetic, Loops and Selection (if/else and comparisons, added by `docs/decisions/0007-practice-path-and-selection.md`), plus the broader topics approved in `docs/decisions/0008-broader-curriculum-and-advanced-redesign.md` (while, nested loops, string methods, functions, dictionaries/tuples/sets, try/except, classes, modules), the principal product surfaces including the Practice path, and the required V0.1 learning/data capabilities in the specification. Preserve the validated content inventory, 10-15 task session contract, and maximum three uses of any interaction form.
- Prefer deterministic authored content, structural analysis, runtime tests, and explicit policy rules before introducing any LLM dependency. V0.1 requires zero LLM calls and must not send learner code to an LLM. Any future fallback is a separate product/research decision after deterministic behaviour is reliable and measurable.
- Do not add XP, streaks, loot boxes, public leaderboards, social comparison, synthetic overall percentages, generic AI chatbots, LLM problem generation, or open-ended AI grading.
- Do not implement other Section 4.3 exclusions or V0.2 candidates: additional programming languages, `input()` as a curriculum topic, multiplayer/friends, large skill trees, university-course synchronisation, teacher dashboards, full mobile optimisation, live breakpoints, long-horizon ML recommendations, content-management UI, or unrestricted Python package installation. Do not expose excluded features as placeholders.
- Follow the Section 19 stack: Next.js App Router, React, TypeScript, Tailwind, Monaco, Tree-sitter Python, Pyodide in a dedicated Web Worker, Supabase, Vitest, and Playwright; Vercel is the initial deployment target. Verify and pin compatible versions during approved implementation.
- Run and Debug use real Python in the browser worker, never a server-side student-code runner. Stop terminates the worker, invalidates stale run responses, and allows a clean subsequent Run. Enforce bounded time, source, output, trace, and value serialisation.
- Debug is bounded replay of actual execution, not fabricated trace data or a live breakpoint debugger. A worker is a responsiveness boundary, not a hardened security sandbox.
- Preserve guest entry with no registration wall, optional account persistence, local continuity when practical, and honest saved/pending/local-only status.
- Keep secrets out of the client, worker, and content. Enforce learner ownership through grants and RLS. Record meaningful events and selected snapshots, never per-keystroke histories; keep private source out of operational telemetry. Implement specified retention, export, and deletion requirements before their release gates.

## Maintainability and verification

- Keep modules maintainable and testable. Follow Section 21 boundaries: declarative versioned content, pure policy/analysis modules, UI adapters, a worker client/runtime boundary, and a persistence boundary.
- Do not embed curriculum, Step Engine, assessment, evidence, or scaffold policy in page components. The Step Engine must not import React or Monaco. Keep shared worker and content contracts in one location.
- Use stable content/skill/pattern IDs, versioned schemas and policies, validated cross-references, and pinned attempt content versions. Separate content, interaction records, and derived learner evidence.
- Each implementation work unit should name its specification section / acceptance criteria, files, content changes, tests, demonstration scenario, and unresolved risks. Record architectural decisions when they affect product invariants.
- Add automated tests for learning logic, session constraints, evidence and scaffold policy; code analysis and alternative solutions; Next Step priority, atomicity, preservation, undo, and safe uncertainty; runtime Run/Stop/limits/trace; and major learner flows including guest/account persistence and accessibility.
- Cover the essential fixtures in Sections 22.2-22.5, including Hint source immutability, direct-print functional-pass/concept-fail, inability to claim Independent after code reveal, infinite-loop Stop and recovery, and supported-to-transfer progression.
- Run relevant tests after implementation changes. Follow Section 22.6: type checking, linting, content validation, unit tests, relevant integration tests, and browser E2E before merge/release as the environment permits. Report failures or checks that could not run honestly.
- Release requires a production build, deployed-browser worker/Wasm/Monaco smoke test, verified privacy/ownership and accessibility, and the Section 25 acceptance gates. A UI-only demo or canonical-answer-only success is not V0.1 completion.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
