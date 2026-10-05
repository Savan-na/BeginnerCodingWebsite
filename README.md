# Beginner Coding Website

Beginner Python learning platform: verified Phase 1 foundation, authored reasoning workspace, deterministic semantic recognition, pure planning and guarded Monaco edit/undo boundaries.

Read the complete [canonical product specification](Product_Specification_v1.0.md), [repository instructions](AGENTS.md), and [approved V0.1 policy](docs/decisions/0001-v01-implementation-policy.md) before product or architectural work. Subsequent product-owner approvals authorised [Unit 1](docs/phase-2-unit-1-review.md), [Unit 2](docs/phase-2-unit-2-review.md), [Unit 3 read-only selection](docs/phase-2-unit-3-review.md), [Unit 4 pure planning](docs/phase-2-unit-4-review.md), and Unit 5 guarded application/undo. The [implementation plan](V0.1_IMPLEMENTATION_PLAN.md) describes later work; final learner-facing Next Step interaction remains unapproved.

## Run locally

Use Node **24.20.0** and npm **11.19.0**. All direct dependency versions are exact in `package.json`; commit `package-lock.json` for reproducible installs.

```sh
npm ci
npm run dev
```

Open `http://localhost:3000/problem/add-two-numbers` for the authored problem, connected phrase/logic/pseudocode mappings, Problem Anatomy, execution contract and five-category Hint. The root route remains the Phase 1 infrastructure preview. Both share ordinary editable Python in Monaco, Tree-sitter syntax inspection, Run, Stop, bounded output/errors and actual-trace inspection. Reload clears editor changes and Hint history; there is no persistence or account flow. Automatic Next Step and concept assessment are not implemented.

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

Content validation checks one authored problem, its versioned one-action planning profile, two assessment expectation fixtures, and the synthetic infrastructure fixture. The authored fixture pair distinguishes correct output from the required stored-result objective; it is not an assessment engine. Hint reveals record category, strength, band and code-revealing status in memory. Final Next Step interaction, completion classification, session pools and persistence remain deferred.

Unit 2 adds pure semantic recognition under `lib/step-engine/`, with real Tree-sitter tests and a browser adapter bundled at `/vendor/analysis/semantic.js`. The adapter is verified directly by browser tests; it does not introduce learner-facing assessment or code edits. It reports completed/incomplete/uncertain/absent actions with source evidence, and treats unsupported forms conservatively. Consumers must reject stale results using `isRecognitionCurrent` before using their ranges. See the Unit 2 review for supported forms and limitations.

Unit 3 adds `selectNextAction` and the browser adapter `/vendor/analysis/next-action.js`. Proposals contain one action/recovery reason, authored Hint metadata, or structural completion; they contain no generated Python or edit ranges. Consumers must check `isProposalCurrent` against the current source/content and latest runtime evidence. These adapters have no learner-facing controls or source-editing capability.

Unit 4 adds `planSafeEdit` and `/vendor/analysis/planner.js`. One correlated proposal can produce one insertion or an acceptance-required constrained syntax repair, validated by real reparse and semantic recognition on an in-memory string copy. Planning never changes Monaco. Consumers must check `isPlanCurrent` against source, versions, selection and latest runtime evidence. Ambiguous placement/provenance/repairs return authored Hint metadata. There is no Apply button or Next Step control. See the [Unit 4 review](docs/phase-2-unit-4-review.md) for the supported subset and verification evidence.

Unit 5 adds the narrow Monaco transaction adapter and an editor-independent application controller, composed at `/vendor/analysis/application.js`. Browser tests exercise exact one-operation application, explicit repair consent, fresh reanalysis, rollback, native undo and typed in-memory assistance events. No production UI calls this boundary yet. The controller revalidates through Unit 4 before mutation; the adapter temporarily makes the editor read-only during bounded post-edit verification. Other programmatic writers must respect this transaction. See the [Unit 5 review](docs/phase-2-unit-5-review.md) for EOL handling, race guards, rollback and undo limits. Final Next Step UX remains deferred.

See [Phase 1 architecture](docs/architecture/phase-1.md) for contracts, lifecycle, limits, and scope; see [Phase 1 review](docs/phase-1-review.md) for the verified results and complete file inventory.
