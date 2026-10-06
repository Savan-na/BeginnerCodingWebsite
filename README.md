# Beginner Coding Website

Beginner Python learning platform: verified Phase 1 foundation, authored reasoning workspace, deterministic semantic recognition, atomic Next Step with guarded Monaco edits and exact undo, separate functional/concept checks, and current-attempt classification for the first problem.

Read the complete [canonical product specification](Product_Specification_v1.0.md), [repository instructions](AGENTS.md), and [approved V0.1 policy](docs/decisions/0001-v01-implementation-policy.md) before product or architectural work. Subsequent product-owner approvals authorised [Unit 1](docs/phase-2-unit-1-review.md), [Unit 2](docs/phase-2-unit-2-review.md), [Unit 3 read-only selection](docs/phase-2-unit-3-review.md), [Unit 4 pure planning](docs/phase-2-unit-4-review.md), [Unit 5 guarded application/undo](docs/phase-2-unit-5-review.md), [Unit 6 learner-facing Next Step](docs/phase-2-unit-6-review.md), [Unit 7 assessment](docs/phase-2-unit-7-review.md), [Unit 8 classification](docs/phase-2-unit-8-review.md) and [Unit 9 local continuity](docs/phase-2-unit-9-review.md). Unit 9 is approved at `baf2401`. Unit 10 local lifecycle/export/delete/conflict recovery is authorised for review. The [implementation plan](V0.1_IMPLEMENTATION_PLAN.md) describes later work; Unit 11 requires approval.

## Run locally

Use Node **24.20.0** and npm **11.19.0**. All direct dependency versions are exact in `package.json`; commit `package-lock.json` for reproducible installs.

```sh
npm ci
npm run dev
```

Open `http://localhost:3000/problem/add-two-numbers` for the authored problem, connected phrase/logic/pseudocode mappings, Problem Anatomy, execution contract, five-category Hint and separate Next Step. Next Step analyses current source each time and applies at most one verified action. Targeted repairs require explicit acceptance; uncertain source opens authored help. Undo Next Step restores the exact preceding source without erasing code-exposure history. The root route remains the Phase 1 infrastructure preview in memory. Both share ordinary editable Python in Monaco, Tree-sitter syntax inspection, Run, Stop, bounded output/errors and actual-trace inspection. The problem route shows separate functional/concept findings, a current-attempt label and honest local-save status. A compatible saved attempt restores exact source and assistance history on reload in this browser. Assessment, plans, repair consent and native/targeted undo capabilities start fresh; Run again before claiming current functional success. Wait for Saved locally before closing; storage failure or abrupt shutdown can lose unsaved work. There is no cloud backup, account flow, mastery or transfer policy.

The dev/build commands prepare local Monaco, parser/Wasm, and Pyodide assets from installed packages. Generated `public/vendor/` and `public/workers/` are ignored by Git. Do not use a remote CDN or manually edit these generated files.

## Verify

```sh
npm run typecheck
npm run lint
npm run validate:content
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

Playwright starts the **production build** on `127.0.0.1:3100`; that port must be free. It shuts down its server after the suite. On Linux CI, install browser system dependencies with `npx playwright install --with-deps chromium`. Failure traces and the HTML report are generated in ignored test-output directories.

Content validation checks one authored problem, its versioned planning and assessment profiles, two assessment expectation fixtures, and the synthetic infrastructure fixture. The fixture pair distinguishes correct output from the required stored-result objective. Hint reveals retain category, strength, band and code-revealing status. Next Step records requests, resolution, actual exposure/application, repair acceptance/cancellation, undo/redo and rejection separately. Classification derives a current-attempt result from that history. Unit 9 saves meaningful evidence and one current source record locally; session pools and cloud persistence remain deferred.

Unit 2 adds pure semantic recognition under `lib/step-engine/`, with real Tree-sitter tests and a browser adapter bundled at `/vendor/analysis/semantic.js`. The adapter is verified directly by browser tests; it does not introduce learner-facing assessment or code edits. It reports completed/incomplete/uncertain/absent actions with source evidence, and treats unsupported forms conservatively. Consumers must reject stale results using `isRecognitionCurrent` before using their ranges. See the Unit 2 review for supported forms and limitations.

Unit 3 adds `selectNextAction` and the browser adapter `/vendor/analysis/next-action.js`. Proposals contain one action/recovery reason, authored Hint metadata, or structural completion; they contain no generated Python or edit ranges. Consumers must check `isProposalCurrent` against the current source/content and latest runtime evidence. These adapters have no learner-facing controls or source-editing capability.

Unit 4 adds `planSafeEdit` and `/vendor/analysis/planner.js`. One correlated proposal can produce one insertion or an acceptance-required constrained syntax repair, validated by real reparse and semantic recognition on an in-memory string copy. Planning never changes Monaco. Consumers must check `isPlanCurrent` against source, versions, selection and latest runtime evidence. Ambiguous placement/provenance/repairs return authored Hint metadata. The planner has no editor controls. See the [Unit 4 review](docs/phase-2-unit-4-review.md) for the supported subset and verification evidence.

Unit 5 adds the narrow Monaco transaction adapter and an editor-independent application controller, composed at `/vendor/analysis/application.js`. Browser tests exercise exact one-operation application, explicit repair consent, fresh reanalysis, rollback, native undo and typed in-memory assistance events. The controller revalidates through Unit 4 before mutation; the adapter temporarily makes the editor read-only during bounded post-edit verification. Other programmatic writers must respect this transaction. See the [Unit 5 review](docs/phase-2-unit-5-review.md) for EOL handling, race guards, rollback and undo limits.

Unit 6 composes those boundaries at `/vendor/analysis/learner.js`. The React panel contains presentation and keyboard controls; an editor-independent flow owns request freshness and in-memory evidence. The learner editor port adds native undo-stack identity for sequential undo/redo without relaxing any edit-plan correlation. Each successful action shows the authored step explanation, relevant phrase/logic mapping and current high-confidence code ranges. Structural completion is only a no-edit status, never a correctness or mastery label.

Unit 7 adds pure assessment under `lib/assessment/` and an in-memory evidence coordinator under `features/assessment/`. Functional checks use only the latest correlated real Run and exact stdout `"15\n"`, without trimming or ignoring extra output. Trace capture is inspection; use Run for this check. Concept checks independently require a current coherent two-input/addition/distinct-storage/output evidence chain. Direct print and `print(15)` can pass functionally while leaving the concept incomplete. Unsupported syntax forms stay uncertain. Every source change, including Next Step, undo and redo, invalidates prior runtime evidence even when earlier text is restored; a fresh Run is required. Hint use does not change either verdict. Assessment does not edit code or calculate attempt independence.

Unit 8 adds the pure `attempt-assistance-v1` policy under `lib/evidence/` and append-only in-memory coordination under `features/attempt/`. Both current assessment results must pass before a completed label is possible. Distinct visible code-revealing requests determine Independent (zero), Guided Independent (one) or Supported (two or more). Preview, application and redo of the same Next Step request count once; Undo, cancellation and rollback retain exposure. Each authored code-revealing Hint reveal uses its stable event ID as a separate request, while non-code-revealing Hints preserve strength metadata without blocking Independent. Foreign attempt/problem/content evidence cannot affect the current label. Source changes return classification to Incomplete until fresh passing evidence exists. The rematch flag is only a typed signal for later policy. Classification never edits code, runs Python, opens help, or schedules a session.

Unit 9 adds native IndexedDB behind `lib/persistence/` and a continuity coordinator under `features/persistence/`. Schema 1 records stable attempt identity, pinned content/policy versions, exact source, revisions/timestamps and Hint/Next Step histories. Manual source saves debounce for 350 ms; assistance saves immediately. Compare-and-swap transactions reject competing tab revisions. Invalid/incompatible records remain untouched and learning continues in memory with a warning. Current analysis and Run are rebuilt after restoration; no executable plan, repair consent or undo stack is persisted. New browser Next Step requests use UUIDs. Editor code exposure is forwarded synchronously before pending post-edit verification, allowing already-displayed assistance to be saved while verification is pending. See [local continuity architecture](docs/architecture/unit-9-local-continuity.md) for limits and failure semantics. Reflection Gate, mastery/transfer, sessions, cloud persistence and all LLM functionality remain deferred.

See [Phase 1 architecture](docs/architecture/phase-1.md) for contracts, lifecycle, limits, and scope; see [Phase 1 review](docs/phase-1-review.md) for the verified results and complete file inventory.

Unit 10 adds confirmed **Reset source** within the same attempt (help stays, exact pre-reset source is retrievable), **Start new attempt** (archive the closing attempt, begin with starter code and a unique ID), **Export local learning data** and **Delete local learning data**. Conflict recovery explicitly reloads saved data after consent or preserves the current draft with saving paused; it does not merge tabs. Export is a versioned JSON download, with any unsaved memory draft labelled separately. Delete clears the authorised product store and creates a fresh attempt atomically; failure preserves prior data and reports an error. Historical findings are descriptive, never current Run authority. See [Unit 10 architecture](docs/architecture/unit-10-local-lifecycle.md) for storage/validation and failure boundaries. No import, cloud sync, account data, mastery, session or LLM feature is included.
