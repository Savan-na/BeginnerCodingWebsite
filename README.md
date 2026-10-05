# Beginner Coding Website

Beginner Python learning platform: verified Phase 1 foundation and Phase 2 Unit 1 authored problem and connected reasoning.

Read the complete [canonical product specification](Product_Specification_v1.0.md), [repository instructions](AGENTS.md), and [approved V0.1 policy](docs/decisions/0001-v01-implementation-policy.md) before product or architectural work. The product owner subsequently approved Phase 2 Unit 1 only; see its [review and scope record](docs/phase-2-unit-1-review.md). The [implementation plan](V0.1_IMPLEMENTATION_PLAN.md) describes later work; Unit 2 still requires approval.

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

Content validation checks one authored problem, its two assessment expectation fixtures, and the synthetic infrastructure fixture. The authored fixture pair distinguishes correct output from the required stored-result objective; it is not an assessment engine. Hint reveals record category, strength, band and code-revealing status in memory. Step Engine, completion classification, session pools and persistence remain deferred.

See [Phase 1 architecture](docs/architecture/phase-1.md) for contracts, lifecycle, limits, and scope; see [Phase 1 review](docs/phase-1-review.md) for the verified results and complete file inventory.
