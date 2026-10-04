# Phase 1 review

Review date: 5 October 2026 (Australia/Brisbane). Scope: Infrastructure Foundation only. The [root specification](../Product_Specification_v1.0.md) and [approved policy](decisions/0001-v01-implementation-policy.md) remain unchanged and authoritative. This report does not authorise Phase 2 or claim full V0.1 acceptance.

## Files created or materially changed

Relative to preparation commit `bd6cafc`, `.gitignore` was modified to ignore reproducible browser assets. The following files were created:

| Area | Files |
|---|---|
| Application | `app/layout.tsx`, `app/page.tsx`, `app/globals.css` |
| Editor and preview | `features/code-editor/monaco-entry.ts`, `features/code-editor/python-editor.tsx`, `features/infrastructure/workspace.tsx` |
| Runtime | `features/runtime/limits.ts`, `features/runtime/worker-client.ts`, `workers/python.worker.ts`, `workers/execute.py` |
| Shared contracts and parser | `lib/contracts/runtime.ts`, `lib/contracts/analysis.ts`, `lib/contracts/learning.ts`, `lib/parser/python-parser.ts` |
| Content foundation | `content/schema/problem.ts`, `content/fixtures/infrastructure.ts`, `scripts/validate-content.ts` |
| Asset preparation | `scripts/prepare-assets.mjs`, `types/assets.d.ts` |
| Tests | `tests/unit/content.test.ts`, `tests/unit/worker-client.test.ts`, `tests/e2e/infrastructure.spec.ts` |
| Toolchain | `package.json`, `package-lock.json`, `.npmrc`, `.nvmrc`, `tsconfig.json`, `next.config.ts`, `postcss.config.mjs`, `eslint.config.mjs`, `vitest.config.ts`, `playwright.config.ts`, `.github/workflows/ci.yml` |
| Documentation | `README.md`, `docs/architecture/phase-1.md`, `docs/phase-1-review.md` |

Generated dependencies, `.next`, browser assets under `public/vendor` and `public/workers`, and test reports are ignored. They are reproducible outputs, not authored source. No preparation/planning document was rewritten. In this final verification continuation, only the browser test and this review document changed; application behaviour was preserved. The actual CI file was inspected and left unchanged.

## Exact dependency pins

Node is pinned in `.nvmrc` to **24.20.0**; npm is **11.19.0**. The lockfile records transitive dependencies.

| Package | Version |
|---|---|
| next | 16.3.8 |
| react, react-dom | 19.3.0 |
| monaco-editor | 0.57.0 |
| web-tree-sitter | 0.27.0 |
| tree-sitter-python | 0.25.0 |
| pyodide | 314.0.7 |
| zod | 4.6.5 |
| typescript | 5.9.3 |
| tailwindcss, @tailwindcss/postcss | 4.3.3 |
| @playwright/test | 1.63.0 |
| vitest | 5.0.3 |
| esbuild | 0.28.2 |
| tsx | 4.23.15 |
| eslint | 10.12.0 |
| @eslint/js | 10.0.1 |
| typescript-eslint | 8.71.0 |
| eslint-plugin-react-hooks | 7.1.1 |
| @types/node | 24.19.1 |
| @types/react, @types/react-dom | 19.3.0 |
| dompurify (transitive override) | 3.4.16 |

## Final architecture

The sole Next.js App Router page renders an infrastructure preview. React/Tailwind provide the shell; a client workspace composes independent Monaco, syntax-parser and worker-client adapters. esbuild prepares same-origin browser bundles and Wasm assets from locked packages. Python runs exclusively in a dedicated module worker through Pyodide; no server execution or LLM calls exist.

The worker client owns request/run IDs, source snapshots, generation guards, loading/execution deadlines, termination and retry. Stop terminates the active worker immediately. The next Run creates a fresh worker; successful and failed runs also release their workers, preventing Python state leakage between runs.

Shared TypeScript contracts cover worker messages/results, syntax/semantic evidence, atomic edit plans, assistance evidence and separate functional/concept assessment results. These learning contracts are foundations, not implemented assessment or assistance engines. Versioned Zod content schema and pure cross-reference/graph validation live outside UI components. Only a synthetic schema fixture exists; no Phase 2 curriculum is published.

Limits are 60 seconds for initialization, 5 seconds for execution, 50 KiB source, 64 KiB combined output, 10,000 trace events and value display depth 2. Trace data comes from actual Python execution. The preview shows a bounded inspection of captured events; no live debugger or learner replay controls were built. See [architecture decisions](architecture/phase-1.md).

## Completed verification

| Check | Result |
|---|---|
| `npm run typecheck` | Passed |
| `npm run lint` | Passed, zero warnings |
| `npm run validate:content` | Passed: one synthetic fixture, zero published problems |
| `npm test` | Passed: 23 tests across two files |
| `npm run build` | Passed: production webpack build, static `/` and `/_not-found` |
| `npm audit` | Passed: zero reported vulnerabilities |
| `npm audit --omit=dev` | Passed: zero reported vulnerabilities |
| `npm run test:e2e` | Passed: all 13 production Chromium tests, 1.8 minutes |

The 23 unit tests cover content schema/reference/graph failures and worker lifecycle, cancellation, initialization/execution deadlines, source limits, duplicate Run prevention and stale/wrong-request responses. Production browser integration tests use Playwright Chromium and `next start` at `127.0.0.1:3100`, not a development server or mocked Python runner. The aborted-Wasm loading/retry test completed successfully in approximately one minute, exercising the actual 60-second outer deadline without fake timers. It verified that an abort occurred, the failed worker closed, a different worker returned normal Python output, and injected late ready/error callbacks could not overwrite that result.

Browser coverage includes:

- Real Monaco Python model, keyboard edits, source-preserving decorations and exact undo.
- Tree-sitter assignment structure for valid Python and a partial tree with `ERROR` information for incomplete `result = a +`.
- Direct dedicated-worker initialization and execution through the typed protocol: `print(2 + 3)` returns `5\n`.
- UI Run, Unicode/partial stdout and stderr, plus original `NameError`, `SyntaxError` and `IndentationError` results.
- Editing Monaco while an infinite loop runs; Stop closes that worker; a distinct worker subsequently prints `restarted`.
- Stale callback rejection, automatic execution timeout, fresh globals/builtins between runs, combined output cap and recovery.
- Actual pre-line trace values, absent variables versus `None`, call/return/exception events and the 10,000-event bound.
- Aborted Wasm initialization, visible bounded failure, closure of the failed worker, a distinct retry worker, successful normal output, and stale initialization callbacks after recovery.

Stale-event tests retain and deliberately invoke callbacks from real terminated workers to simulate queued races deterministically. They do not claim terminated workers naturally emit new messages. Multiline runtime fixtures are inserted through Monaco's edit API to preserve exact indentation; single-line source changes use keyboard input, including during the infinite loop. Every fixture is read back from Monaco before execution.

Earlier test failures were traced to rendered text intercepting a click, keyboard auto-indentation changing multiline fixtures, and a 30-second assertion conflicting with the 60-second initialization deadline. The final tests focus the editor, assert exact fixture source and allow the actual deadline. No runtime deadline or product requirement was weakened.

## Risks, limitations and deviations

- Verification is local Windows/Chromium production-browser evidence. Vercel deployment, remote GitHub CI, other browser engines and manual screen-reader review have not run. Those remain release gates; this is not complete V0.1 acceptance.
- A worker protects responsiveness, not against adversarial code or browser memory exhaustion. Resource limits are bounded operational controls, not a hardened sandbox.
- Pyodide initialization may remain pending after an aborted Wasm download. The client deadline must terminate it; retry requires restored access to local runtime assets. Startup latency recurs because each Run uses a fresh interpreter.
- Output is returned on completion, not streamed. Forced Stop/timeout discards partial worker output and trace. The editor is in-memory; reload loses source changes.
- The CSP retains inline script/style allowances required by the current Next/Monaco integration. Nonce/hash hardening and deployed asset behaviour need review before release.
- Tree-sitter syntax success is not concept success. Semantic analysis, Hint, Next Step, dual assessment, assistance classification and curriculum are not implemented. The schema currently supports fixed-script contracts only; later content requires further validation contracts.
- The latest user scope explicitly deferred Phase 2 learning content, so the earlier plan's Phase 1 content-authoring item was deferred and documented rather than implemented. The approved two-number first slice is unchanged.
- ESLint uses direct TypeScript/React Hooks configuration rather than the Next preset because its dependency/peer constraints conflicted with the chosen audited toolchain. DOMPurify is explicitly overridden to a patched version. Zero audit findings are a point-in-time result, not a security guarantee.
- Prior auto-review interruptions were inspected rather than assumed applied. No required local check remains blocked by those earlier interruptions. No deployment, commit or push was attempted in this continuation.

## Git state and approval boundary

`main` tracks `origin/main`; both remain at preparation commit `bd6cafc`. Origin is `https://github.com/Savan-na/BeginnerCodingWebsite.git`. The working tree intentionally contains modified `.gitignore` and 36 untracked Phase 1 files listed above. Nothing is staged, committed or pushed for Phase 1. The specification, AGENTS, approved implementation plan and policy record remain unchanged.

## Exact proposed next unit (requires approval)

Phase 2, unit 1: author and validate the approved fixed-script problem, **“Define two numbers, add them, store the result in a new variable, and print the result.”** Add its stable IDs, visible execution contract, phrase anchors, Problem Anatomy, logic/pseudocode links, atomic step graph, five authored Hint categories, functional fixtures and required stored-result objective. Connect keyboard-accessible forward/reverse reasoning mappings and source-immutable Hint to the existing workspace.

Proposed files: a versioned problem and registry under `content/`, mapping/Hint adapters under `features/`, and content/unit/browser fixtures. Relevant specification areas: Sections 8-10, 13, 21-22 and the approved policy. Demonstration: selecting a problem phrase exposes its linked reasoning; requesting any authored Hint preserves the exact Monaco source. Tests must validate graph/anchor references, keyboard access, category/strength evidence and Hint immutability. The fixture set must distinguish direct-print functional success from the required stored-result concept, ready for the subsequent assessment unit.

Subsequent Phase 2 units would add deterministic semantic recognition, safe atomic Next Step/undo and separate assessment to complete the connected first slice on the proven Run/Stop runtime. This proposal does not start any of that work. Remaining risks are ambiguous/alternative Python forms, uncertain mappings and safe source-correlated edits; these require explicit uncertainty handling rather than canonical-answer matching.
