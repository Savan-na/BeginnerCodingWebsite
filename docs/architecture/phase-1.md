# Phase 1 infrastructure architecture

Requirement references: specification Sections 12-13, 19-22; early proofs for AC-15, AC-16, AC-17, AC-28, AC-29. These proofs do not constitute full V0.1 acceptance.

## Boundaries

```text
Next.js App Router server page: static orientation and shell
  -> client infrastructure workspace
     -> Monaco adapter: one ordinary Python model; source-free decoration
     -> browser Tree-sitter adapter: recoverable syntax tree and diagnostics
     -> worker client: lifecycle, source snapshot, run ID, deadlines, Stop
        -> dedicated module Worker
           -> locally hosted Pyodide / CPython / Wasm
           -> bounded stdout, stderr, exception and actual trace capture

content/schema -> serialisable versioned schema + pure reference/graph validator
lib/contracts  -> runtime messages, syntax/semantic evidence, atomic edit plan,
                  assistance evidence and separate assessment result types
```

UI modules do not implement curriculum, Step Engine, concept recognisers, completion policy, or persistence. The current user instruction explicitly defers Phase 2 learning content: the content fixture is synthetic and not published. The approved first problem remains the next slice; it has not been replaced by the runtime probe.

## Decisions

1. **Browser-only, zero LLM:** no Python execution endpoint, backend connection, LLM SDK, token, or runtime package installer. Assets are copied/bundled from locked npm packages and served by this application. Pyodide's JavaScript API is loaded only in its worker. This follows the [official worker architecture](https://pyodide.org/en/stable/usage/webworker.html).
2. **Separate browser bundles:** esbuild produces the small integration entry points and Monaco worker; Next.js handles the App Router/UI. Dynamic browser imports prevent Monaco/Tree-sitter/Pyodide from entering server execution. Monaco 0.57's exported Python registration path is `languages/definitions/python/register.js`. `npm run assets` is part of dev/build, making production file paths reproducible.
3. **Fresh interpreter for each run:** terminate the old worker on completion, error, Stop, timeout, or unmount; create one new worker when Run is next requested. This prevents Python globals, builtins, imports, and runtime mutation leaking between runs while keeping at most one loaded runtime. The tradeoff is startup latency on every Run. Stop does not eagerly load a replacement while idle; the next Run recreates it.
4. **Correlation and cancellation:** versioned messages use request/run IDs. A worker generation also guards captured callbacks. Stop works during load and execution; stale responses cannot replace current state. Runs use immutable source strings; UI labels results as an older snapshot after edits.
5. **Limits:** execution gets 5 seconds, combined stdout/stderr 64 KiB, source 50 KiB, trace 10,000 events, displayed value depth 2. Initial loading has a separate 60-second deadline. Main-thread timers terminate tight Python loops. Output is collected in the worker and returned on completion; partial output is not streamed and is unavailable after forced termination.
6. **Real errors and trace:** Python `compile` preserves source indentation and exception location. Catch ordinary runtime failures and `BaseException` subclasses as structured results, retaining the original class/message and bounded traceback. Trace events come from `sys.settrace` on `<student>` frames; line-event locals are **before** that line executes. Missing variables are absent keys, while `None` has an explicit value. The preview displays the first 40 events and reports collection truncation; learner replay controls are deferred. No breakpoints, stepping controls, or watches are implemented.
7. **Syntax is not correctness:** Tree-sitter reports empty, parseable, or incomplete/invalid source with available tree/diagnostics. It does not award functional or concept success. Semantic recognisers and safe Next Step edits have contracts only.
8. **Content foundation:** Zod enforces shape; pure validation checks IDs/references, required objective/tests, five hint categories, phrase anchors, explanations, and acyclic step/logic graphs. Fixed-script contracts are the initial supported subset. Provided globals, stdin fixtures, transfer links, and session-pool validation must be added with their later authored content; no incomplete inventory is published.
9. **CSP:** scripts/assets/workers are same-origin, with Wasm compilation allowed; framing and plugins are disabled. Next's static inline bootstrap and Monaco's inline styling require inline script/style allowances in this preview. Nonce/hash hardening remains a deployment review item. A worker is a responsiveness boundary, not adversarial isolation; there is no hard browser memory quota.
10. **Toolchain:** use supported ESLint 10, TypeScript ESLint, and React Hooks rules directly. The Next lint preset brought an unpatched `braces` dependency and plugins incompatible with ESLint 10. DOMPurify is overridden to its patched 3.4.16 release. This changes tooling, not product behaviour.

## Scope and follow-up

Monaco keyboard entry, native undo, grammar loading, actual Python results, cancellation/recovery, limits, fresh state, failures, and basic trace accuracy are exercised by browser and unit tests. Only tested browser/hosting combinations may be claimed as supported. Full keyboard-only learning flows and screen-reader usability need later manual learner review.

The production preview is local infrastructure evidence. A Vercel deployment, additional desktop browsers, complete curriculum, Hint/Next Step, assessment, offline caching, and persistence remain separate work. Nothing in this document authorises Phase 2.
