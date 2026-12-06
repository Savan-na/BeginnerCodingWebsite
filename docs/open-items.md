# Open items: work not yet done

As of 6 December 2026. The homepage shows a short version of this list at the bottom ([decision 0016](decisions/0016-open-items-on-homepage.md)). That version comes from `lib/presentation/open-items.ts`: change both together.

The release gates are in [release readiness](release-readiness.md) and [acceptance evidence](acceptance-evidence.md).

## Next phase

| Item | What is still needed | Who acts | Gate |
|---|---|---|---|
| Full screen-reader test | The owner did a first check and found no major problems (PROMPTS 74). A full test of every page with NVDA or Narrator, recorded, is still needed. | Owner, or a screen-reader user | AC-27, §25 |
| Hosted cloud saving | On the test project `beginner-python-test`: run migrations `202612060001_quick_practice_v2.sql`, `202612060002_quick_practice_v3.sql` and `202612060003_quick_practice_v4.sql`, in that order; test sign-in and email; test the guest-to-account upgrade; check privacy with two accounts (row-level security); check deletion and retention. Until then the site saves on the device only. | Owner runs the migrations; Codex runs the checks | AC-25, AC-26, readiness stage 4 |
| Beginner learner trial | Observe real beginners with the [observation kit](novice-observation-kit.md). Check whether beginners understand the twelve Quick Practice scenes (decision 0017), including the optional timers in scenes 1 and 2. | Owner | AC-30, §25 item 6 |
| Speed on real devices | First Python Run and editor start-up have been measured only on a development computer. Measure them on the deployed site with ordinary devices and networks. | Claude, with the owner's devices | Readiness stage 3 |
| Remote CI on the latest work | After the next push, confirm that the GitHub CI run passes on Linux. | Claude | Readiness stage 1 |

## Later

| Item | What is still needed | Who acts | Gate |
|---|---|---|---|
| Legal and privacy review | The owner will check legal matters later (PROMPTS 74). The [privacy notice draft](privacy-notice-draft.md) needs an Australian privacy and legal review. The operator details and hosting regions must be filled in. Use the [review packet](privacy-review-packet.md). | Owner, with a reviewer | §25, public launch |
| Public V0.1 release | Decide on release after the items above, and record the §25 decision. The site is a guest-only portfolio demo until then ([decision 0005](decisions/0005-portfolio-demo-scope.md)). | Owner | §25 |
