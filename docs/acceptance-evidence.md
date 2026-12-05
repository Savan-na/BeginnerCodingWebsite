# V0.1 acceptance evidence (AC-01 to AC-32)

This is the evidence for [specification](../Product_Specification_v1.0.md) §23, as of 6 December 2026 (branch `release/v0.1-readiness`). §25 item 1 requires AC-01 to AC-29 to pass, or to have a documented low-impact exception that the product owner accepts.

**Status values:**
- **Met:** a reproducible automated test passes.
- **Met locally; hosted pending:** tested against real local components, but the hosted Supabase or deployment check is still to do.
- **Manual pending:** needs a person.
- **Owner review:** the evidence exists, but the owner should confirm it satisfies the wording.

Test references are file names under `tests/`. Unit tests are `unit/*.test.ts`; browser tests are `e2e/*.spec.ts` and run against a production build.

| ID | Status | Evidence |
|---|---|---|
| AC-01 No registration wall | Met | `e2e/session.spec.ts` (Welcome to a task without an account); `e2e/cloud-local.spec.ts` (guest entry by keyboard, cloud unconfigured) |
| AC-02 First structure | Met | `e2e/authored-problem.spec.ts` ("visible contract and first structure precede the empty editor"); `e2e/practice-clarity.spec.ts`; `unit/session.test.ts` (cold first session) |
| AC-03 Session length and seed | Met | `unit/session.test.ts` ("generates exactly %i tasks"); `unit/quick-options.test.ts` (10/13/15); `e2e/session.spec.ts` (seed restored after reload) |
| AC-04 Form variety | Met | `unit/session.test.ts` (no form over three uses; "narrow pool reports shortage instead of cloning"); `unit/quick-options.test.ts` |
| AC-05 Structured randomness | Met | `unit/session.test.ts` (prerequisites and one workspace over many seeds); `unit/broader-topic-micros.test.ts` (300 seeds); `unit/learning-evidence.test.ts` (rematch and transfer) |
| AC-06 Practice Timer | Met | `unit/code-arrange.test.ts` (counts up from zero, no deadline, only Finish freezes); `e2e/code-arrange.spec.ts` |
| AC-07 Mapping | Met | `e2e/authored-problem.spec.ts` (keyboard phrases map forward; reverse mappings); `e2e/learner-ux.spec.ts` |
| AC-08 Anatomy and annotation | Met | `e2e/m1-workspaces.spec.ts` ("shopping annotations…"); `e2e/practice-path.spec.ts` (Combined anatomy) |
| AC-09 Logic and plan | Met | `e2e/authored-problem.spec.ts` (phrases → logic → pseudocode); `e2e/advanced-practice.spec.ts` |
| AC-10 Visual zones | Owner review | Zones appear as the plan's step chain beside the editor (Input → Process → Store → Output, decision 0006), not as labels inside the editor. §8.7 allows "editor decorations or adjacent UI". They never enter the source: `unit/plan-progress.test.ts` ("recognises the canonical and an alternative layout"), `e2e/learner-next-step.spec.ts` ("exact overlays"). |
| AC-11 Hint | Met | `e2e/authored-problem.spec.ts` ("every Hint preserves exact learner source and logs…"); `e2e/assessment.spec.ts`; `unit/attempt-classification.test.ts` |
| AC-12 Next Step atomicity and undo | Met | `e2e/learner-next-step.spec.ts` (one action per press, with Why); `e2e/edit-application.spec.ts` ("exactly undoes every required example") |
| AC-13 Next Step priority | Met | `unit/next-action.test.ts` (runtime blocker and stale recognition priority); `e2e/assessment.spec.ts` (incomplete syntax) |
| AC-14 Safe uncertainty | Met | `unit/assessment.test.ts` ("keeps unsupported or ambiguous code uncertain"); `e2e/assessment.spec.ts`; `e2e/edit-planner.spec.ts` |
| AC-15 Python Run | Met | `e2e/infrastructure.spec.ts`; `unit/worker-client.test.ts`; `unit/assessment.test.ts` (stdout and stderr) |
| AC-16 Stop | Met | `e2e/infrastructure.spec.ts` ("infinite loop leaves Monaco responsive; Stop terminates and next Run is clean"); deployed smoke in 5 browsers |
| AC-17 Debug replay | Met | `e2e/trace-replay.spec.ts`; `unit/trace-replay.test.ts`; deployed smoke |
| AC-18 Dual assessment | Met | `e2e/assessment.spec.ts` ("direct print passes functionally and explains the missing storage objective") |
| AC-19 Completion label | Met | `e2e/attempt-classification.spec.ts` (Independent, Guided Independent, Supported, Incomplete); `unit/attempt-classification.test.ts` |
| AC-20 Skill evidence | Met | `unit/learning-evidence.test.ts` ("authored new-context no-reveal transfer qualifies Independent"; per skill and dimension) |
| AC-21 Temporary support | Met | `unit/learning-evidence.test.ts` ("repeated recent contrary evidence recommends temporary support"); `e2e/attempt-classification.spec.ts` (no downgrade) |
| AC-22 "I need more structure" | Met | Policy at every level: `unit/learning-evidence.test.ts` (from the transfer level to guided). Page: `e2e/keyboard-access.spec.ts` (keyboard, code untouched); `e2e/learning-summary.spec.ts` (in a rematch, still Independent afterwards). The browser tests were added on 6 December 2026. |
| AC-23 Rematch | Met | `e2e/learning-summary.spec.ts` ("real Supported session → … independent new-context rematch") |
| AC-24 Summary | Met | `unit/learning-evidence.test.ts` ("Summary is evidence-backed, separates support, and contains one action"; no percentage); `unit/learning-report.test.ts` (no percentage in the report); `e2e/learning-summary.spec.ts`. The product has no XP, streak or leaderboard code at all. |
| AC-25 Persistence | Met (local); hosted pending | `e2e/cloud-local.spec.ts`; `e2e/cloud-sync.spec.ts`; `e2e/session.spec.ts` (reload); `unit/session-cloud-capture.test.ts`. Cloud sync needs the hosted project. |
| AC-26 Privacy | Met locally; hosted pending | `unit/cloud-rls.test.ts` runs real PostgreSQL row-level security with two users (PGlite). `scripts/audit-client-secrets.mjs` finds no secrets in client or worker. Snapshots are bounded, with no key-by-key log. **Pending: two-user test on the hosted Supabase project.** |
| AC-27 Accessibility | Met (automated); manual pending | `e2e/keyboard-access.spec.ts`; keyboard flows across the e2e suite; automated production keyboard pass (`docs/release-readiness.md`). **Pending: human screen-reader pass (NVDA).** |
| AC-28 Content quality | Met | `npm run validate:content`; `unit/m12-content.test.ts`; `unit/content.test.ts`; `e2e/broader-topic-micros.spec.ts` (fixtures run in real Python) |
| AC-29 Stack integration | Met | Deployed smoke (`tests/smoke/release.spec.ts`) on production in Chromium, Chrome, Edge, Firefox and WebKit, 6 December 2026 |
| AC-30 Hypothesis trial | Manual pending | Kit ready: [novice-observation-kit.md](novice-observation-kit.md). §25 item 6 requires it to be scheduled or performed. |
| AC-31 Practice path | Met | `e2e/practice-path.spec.ts` |
| AC-32 Advanced page | Met | `e2e/advanced-practice.spec.ts` |

## What still stands between this and §25 "ready for a limited learner trial"

1. **AC-10:** the owner confirms that the step chain beside the editor satisfies "visual code zones", or asks for in-editor labels.
2. **AC-26 and AC-25, hosted:** only if cloud saving is switched on ([owner guide](supabase-setup-owner-guide.md)). If V0.1 stays guest-only, record that as a decision instead.
3. **AC-27:** the human screen-reader pass.
4. **AC-30:** schedule or run the novice observation.

Public launch (§25, last paragraph) also needs the privacy review: see the [notice draft](privacy-notice-draft.md) and the [packet](privacy-review-packet.md).
