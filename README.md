# Beginner Coding Website

Phase 1 infrastructure foundation for the beginner Python learning platform.

Read the complete [canonical product specification](Product_Specification_v1.0.md), [repository instructions](AGENTS.md), and [approved V0.1 policy](docs/decisions/0001-v01-implementation-policy.md) before product or architectural work. The [implementation plan](V0.1_IMPLEMENTATION_PLAN.md) describes later phases; Phase 2 is not yet authorised.

## Run locally

Use Node **24.20.0** and npm **11.19.0**. All direct dependency versions are exact in `package.json`; commit `package-lock.json` for reproducible installs.

```sh
npm ci
npm run dev
```

Open `http://localhost:3000`. The sole route is an infrastructure preview: ordinary editable Python in Monaco, Tree-sitter syntax inspection, Run, Stop, bounded output/errors, and a small actual-trace inspection panel. It is not the finished learning workspace. Reload clears editor changes; there is no persistence or account flow.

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

Content validation currently checks a synthetic infrastructure fixture. There are no published learning problems or session pools. Step Engine, dual assessment, assistance classification, actual first-slice curriculum, and persistence remain for separately approved phases.

See [Phase 1 architecture](docs/architecture/phase-1.md) for contracts, lifecycle, limits, and scope; see [Phase 1 review](docs/phase-1-review.md) for the verified results and complete file inventory.
