# V0.1 release readiness

The [root product specification](../Product_Specification_v1.0.md), Section 25, defines the release decision. This is a short working gate list, not a second specification. Status reflects the current working tree; uncommitted work is not a published release candidate.

## Interim portfolio demo

The product owner has chosen a [guest-only Vercel portfolio demo](decisions/0005-portfolio-demo-scope.md) before the full public V0.1 release. Its [deployment check](demo-deployment.md) covers the private-repository preview, guest learning and real browser execution. Supabase hosted sync, the Australian privacy/legal review and the novice study are deferred for this interim demo; that does not satisfy or remove the public V0.1 gates below. The Vercel project/access has not yet been confirmed.

| Stage | Exit evidence | Status |
|---|---|---|
| 1. Baseline and collaboration | Current scope documented; existing changes reviewed; typecheck, lint, content, unit, production build and browser regression pass in CI | Local checks pass; new remote CI pending |
| 2. Learner behaviour and privacy | Required scaffold behaviour and Focus Mode resolved; retention and deletion actually operate; export and ownership tested | Local implementation passes; hosted proof pending |
| 3. Release quality | Target browser and assistive technology checks; first Run performance measured; privacy notice and Australian privacy/legal review completed | Local browser smoke passes; manual/deployed checks pending |
| 4. Hosted verification | Supabase migrations/Auth/email/guest upgrade and two-user API isolation verified; deployed Monaco, parser Wasm and Pyodide Run/Stop smoke pass | Pending |
| 5. Learner trial and release | Average-marks to average-temperatures novice observation recorded; AC-01–29 evidence or approved exceptions reviewed; production release decision recorded | Pending |

## Current local evidence

On 4 December 2026, the working tree passed typecheck, lint, content validation, 1,414 unit tests, a production build, 314 Chromium production-build browser tests, a client/source/worker secret scan and a complete `npm audit` with zero known findings after pinning compatible security updates. A production-build smoke of Monaco, parser-backed Next Step, real Python Run, infinite-loop Stop and trace replay passed on local Chromium, installed Chrome, installed Edge, Firefox and WebKit (5/5) after the upgrade. In this local headless run, editor readiness took 459–1,134 ms and first Python Run took 1,358–2,046 ms; these are not deployed-network or representative-device measurements. These checks do not establish hosted ownership, retention scheduling, assistive-technology usability, novice understanding or public-release readiness.

The prior remote CI run failed when its cross-tab test opened a second page before the first page reported its session saved. The test now waits for the visible save confirmation. A new branch run must verify the fix on Linux; local timing alone is insufficient.

## Release decisions still required

- Obtain hosted Supabase and deployment access for Stage 4. Never put private keys in Git or chat.
- Provide the operator identity/contact and hosting regions to the privacy reviewer; use the [engineering packet](privacy-review-packet.md) to prepare a public notice.
- Arrange a real novice observation and Australian privacy/legal review before public release.
