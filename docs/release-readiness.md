# V0.1 release readiness

The [root product specification](../Product_Specification_v1.0.md), Section 25, defines the release decision. This is a short working gate list, not a second specification. Status reflects the current working tree; uncommitted work is not a published release candidate.

## Interim portfolio demo

The product owner has chosen a [guest-only Vercel portfolio demo](decisions/0005-portfolio-demo-scope.md) before the full public V0.1 release. Its [deployment check](demo-deployment.md) covers the private-repository preview, guest learning and real browser execution. Supabase hosted sync, the Australian privacy/legal review and the novice study remain separate public V0.1 gates; this interim demo does not satisfy or remove them. The Vercel project and production domain are active.

| Stage | Exit evidence | Status |
|---|---|---|
| 1. Baseline and collaboration | Current scope documented; existing changes reviewed; typecheck, lint, content, unit, production build and browser regression pass in CI | Local checks pass; new remote CI pending |
| 2. Learner behaviour and privacy | Required scaffold behaviour and Focus Mode resolved; retention and deletion actually operate; export and ownership tested | Local implementation passes; hosted proof pending |
| 3. Release quality | Target browser and assistive technology checks; first Run performance measured; privacy notice and Australian privacy/legal review completed | Five-browser deployed smoke passed; ordinary-device, full screen-reader and privacy review pending |
| 4. Hosted verification | Supabase migrations/Auth/email/guest upgrade and two-user API isolation verified; deployed Monaco, parser Wasm and Pyodide Run/Stop smoke pass | Guest cloud-save smoke passed; account, ownership, deletion and retention checks pending |
| 5. Learner trial and release | Average-marks to average-temperatures novice observation recorded; AC-01–29 evidence or approved exceptions reviewed; production release decision recorded | Pending |

### Portfolio demo preview evidence (5 December 2026)

- **Deployment.** The owner imported the private repository into a Vercel Hobby project. The preview of `release/v0.1-readiness` at commit `d13f7b1` is at `https://beginner-coding-website-git-release-v01-readiness-savannah15.vercel.app`.
  - It is behind Vercel Authentication. The automated checks use a Protection Bypass for Automation secret kept only in the git-ignored `.env.smoke.local`.
  - No Supabase variables are set.
  - The production domain `beginner-coding-website.vercel.app` still serves the older `main` commit `e7b3646` and is publicly reachable. It should not be shared until the owner decides what production should serve.
- **Deployed smoke** (`npm run test:smoke`, `tests/smoke/release.spec.ts`) passed against the preview in Chromium, Chrome, Edge, Firefox and WebKit. It covers Monaco, Next Step, real Python Run printing 15, infinite-loop Stop, and Debug replay.

  | Browser | Editor ready | First Run |
  |---|---|---|
  | Chromium | 1.8 s | 2.9 s |
  | Chrome | 0.9 s | 2.4 s |
  | Edge | 0.8 s | 1.9 s |
  | Firefox | 4.0 s | 2.4 s |
  | WebKit | 1.2 s | 2.0 s |

- **Guest path and data statements on the preview** (fresh Chromium profile):
  - Start Quick Practice opened task 1 with no registration, showed "Saved on this device." and restored it after reload. The homepage then offered Continue.
  - The footer, Quick Practice and `/data` all say that learning stays on this device and cloud saving is unavailable, which is true with Supabase unset.
  - `/data` states what is saved and what is not (no keystroke history, no raw execution traces).
  - The export reported `cloud: "not-configured"` and contained no `trace` key and no token, password or secret.
  - Deleting learning data removed the record: the homepage Continue disappeared, and the notice says cloud deletion was not confirmed because there was no cloud identity.
  - The pages made no failed requests and our code contacted no outside origin.
- **Open points from the preview check:**
  - Vercel's preview toolbar tries to load `https://vercel.live/_next-live/feedback/feedback.js`. The site's Content Security Policy blocks it, which logs console errors. Turning off the toolbar for pre-production deployments in the Vercel project removes this; it does not affect production.
  - In the export file, records queued locally for a future cloud upload are listed under `cloudRecords`, and the test export reported 2 version conflicts, although no cloud is configured. The scope field states `not-configured`, so no visible claim is wrong. The naming and the local conflicts should be reviewed before public V0.1.
  - Manual keyboard and screen-reader passes on the preview are not yet recorded.
- **Production (6 December 2026).**
  - The owner turned off the Vercel toolbar for pre-production and production deployments.
  - The owner approved merging `release/v0.1-readiness` into `main` (PROMPTS 60). The public production domain now serves the new version as the guest-only portfolio demo.
  - On commit `21a9fb6` the deployed smoke passed on `https://beginner-coding-website.vercel.app` in all five browsers:

    | Browser | Editor ready | First Run |
    |---|---|---|
    | Chromium | 2.7 s | 3.4 s |
    | Chrome | 0.7 s | 1.9 s |
    | Edge | 0.8 s | 1.8 s |
    | Firefox | 0.9 s | 1.9 s |
    | WebKit | 1.2 s | 2.0 s |

  - The homepage, Quick Practice, the practice path and `/data` logged no console errors and contacted no outside origin. The toolbar CSP errors are gone.
- **Open points resolved (6 December 2026, PROMPTS 61):**
  - **The export's 2 "version conflicts" were real false conflicts, now fixed.**
    - The cause: Quick Practice queued a session for a future cloud upload *before* its local save raised the revision. So two different versions of a session shared one revision, and the queue blocked the record.
    - Sessions are now queued only after the local save, with the saved revision. A visit-only session gives each meaningful change its own revision. A blocked queue item keeps one copy of each later version.
    - Covered by `tests/unit/session-cloud-capture.test.ts`. A dev-server repeat of the preview check now exports with 0 conflicts.
  - **`cloudRecords` keeps its name.** It is the versioned export format's collection of cloud-format records, and it already includes records still queued on this device (`docs/architecture/m3-2-sync-and-controls.md`). Renaming it would need a new export version. `scope.cloud` says whether a cloud was included.
  - **Automated keyboard pass on production** over the homepage, practice path, Advanced, Quick Practice, a workspace and `/data`:
    - every page has one `h1`, `lang="en"`, named landmarks, no unnamed controls and no images without `alt`;
    - every Tab stop showed a focus ring.
  - **Three keyboard fixes:**
    - The code editor kept Tab for indentation with no visible way out. Esc then Tab or Shift+Tab now leaves it, and a hint shows while the editor has focus; the editor's accessible name says the same.
    - The homepage carousel's scroller was an unnamed Tab stop.
    - Quick Practice now has its own page title.
    - **A typing bug the pass uncovered on the practice pages (Basics, Combined, Advanced).** These pages gave the editor the live code as its starting text, so every keystroke rebuilt the editor. Focus dropped after each letter, and a learner typing quickly lost the next keystrokes. The editor now gets its starting text only when the code is replaced or a file tab changes.
    - Covered by `tests/e2e/keyboard-access.spec.ts`.
  - **Still open:** a human screen-reader pass (NVDA on Windows or VoiceOver on macOS). It cannot be automated, so the owner's checklist is in the LOG.

### Quick Practice and homepage update (7 December 2026)

- The owner reported that both `202612060002_quick_practice_v3.sql` and `202612060003_quick_practice_v4.sql` returned `Success. No rows returned` in the website's Supabase project. This confirms the SQL Editor executions as reported, not a separate hosted ownership or RLS audit.
- The release branch contains the twelve-scene Quick Practice update, the student-trial interaction changes, current homepage captures and rotating previews, and the copy/layout refinement recorded in [decision 0019](decisions/0019-homepage-demo-copy-and-current-screenshots.md).
- Local verification passed: TypeScript, ESLint, content validation, 1,747 unit tests, production build, and all 413 Chromium browser tests against the production build. The preview deployment of the application code at `9419a3e` also passed the real Python Run/Stop/replay smoke in Chromium. The later commits through `0f4d645` only align browser regression tests with the v4 route and hosted metadata.
- `main` was fast-forwarded to `0f4d645` after those checks. Vercel reported a successful production deployment. Unauthenticated requests to `/` and `/session?new=1` returned 200.
- On the public production domain, one ten-case deployed smoke run passed in Chromium, Chrome, Edge, Firefox and WebKit: current homepage preview rotation, Quick Practice first answer and guest cloud-save status, plus real Python Run/Stop/replay. Production tests no longer send the Vercel bypass header; it is reserved for the protected preview. Repeated rapid anonymous registrations from one test IP later returned Supabase Auth HTTP 429. The app kept the completed practice locally and displayed cloud unavailability; individual later retries synced. A passing single run does not establish that many learners on one shared network can register at once. The revised smoke checks the honest local fallback on a confirmed 429 and passed 10/10 across the five browsers in another run.
- The owner directed a [public beta testing phase](decisions/0020-public-beta-testing.md), not V0.1 completion. The Feedback form is reachable. The draft privacy notice still needs review before broad promotion, and hosted two-account isolation, account linking, deletion and retention remain open. The GitHub Linux CI run for `0f4d645` failed on one test that asserted the cloud-configured copy in an unconfigured CI build; the test has been corrected locally and a new CI run is required.

## Current local evidence

On 4 December 2026, the working tree passed typecheck, lint, content validation, 1,414 unit tests, a production build, 314 Chromium production-build browser tests, a client/source/worker secret scan and a complete `npm audit` with zero known findings after pinning compatible security updates. A production-build smoke of Monaco, parser-backed Next Step, real Python Run, infinite-loop Stop and trace replay passed on local Chromium, installed Chrome, installed Edge, Firefox and WebKit (5/5) after the upgrade. In this local headless run, editor readiness took 459–1,134 ms and first Python Run took 1,358–2,046 ms; these are not deployed-network or representative-device measurements. These checks do not establish hosted ownership, retention scheduling, assistive-technology usability, novice understanding or public-release readiness.

The prior remote CI run failed when its cross-tab test opened a second page before the first page reported its session saved. The test now waits for the visible save confirmation. A new branch run must verify the fix on Linux; local timing alone is insufficient.

## Release decisions still required

**Prepared 6 December 2026 (PROMPTS 65):**
- [acceptance evidence](acceptance-evidence.md): AC-01 to AC-32 with their tests and what is still pending;
- [privacy notice draft](privacy-notice-draft.md), for review;
- [Supabase owner guide](supabase-setup-owner-guide.md), if cloud saving is wanted;
- [novice observation kit](novice-observation-kit.md), for AC-30.


- Obtain hosted Supabase and deployment access for Stage 4. Never put private keys in Git or chat.
- Provide the operator identity/contact and hosting regions to the privacy reviewer; use the [engineering packet](privacy-review-packet.md) to prepare a public notice.
- Arrange a real novice observation and Australian privacy/legal review before public release.
