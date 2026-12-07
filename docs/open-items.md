# Open items: work not yet done

As of 7 December 2026. The homepage shows a short version of this list at the bottom ([decision 0016](decisions/0016-open-items-on-homepage.md)). That version comes from `lib/presentation/open-items.ts`: change both together.

The release gates are in [release readiness](release-readiness.md) and [acceptance evidence](acceptance-evidence.md).

## Next phase

| Item | What is still needed | Who acts | Gate |
|---|---|---|---|
| Full screen-reader test | The owner did a first check and found no major problems (PROMPTS 74). A full test of every page with NVDA or Narrator, recorded, is still needed. | Owner, or a screen-reader user | AC-27, §25 |
| Hosted cloud saving | The owner reported successful execution of the v2, v3 and v4 Quick Practice migrations. Guest saving reached the cloud in a deployed five-browser smoke, but rapid anonymous sign-ups from one test IP later returned Supabase Auth HTTP 429; the site kept work locally and reported cloud unavailability. Verify rate-limit settings before group testing, plus sign-in email, guest-to-account upgrade, recovery across devices, two-account row-level isolation, deletion and retention. | Owner and Codex | AC-25, AC-26, readiness stage 4 |
| Beginner learner trial | Observe real beginners with the [observation kit](novice-observation-kit.md). Check whether beginners understand the twelve Quick Practice scenes (decision 0017), including the optional timers in scenes 1 and 2. | Owner | AC-30, §25 item 6 |
| Speed on real devices | The deployed five-browser smoke measured editor start-up and first Python Run. Repeat on typical learners' laptops and networks. | Owner and Codex, with ordinary devices | Readiness stage 3 |
| Remote CI on the latest work | After the next push, confirm that the GitHub CI run passes on Linux. | Claude | Readiness stage 1 |
| Legal and privacy review | The [privacy notice draft](privacy-notice-draft.md) still needs an Australian privacy and legal review. Confirm operator details, hosting region and provider retention with the [review packet](privacy-review-packet.md) before broad public promotion. | Owner, with a reviewer | §25, public launch |

## Later

| Item | What is still needed | Who acts | Gate |
|---|---|---|---|
| Full public V0.1 release | Decide on full sign-off after the items above and record the §25 decision. The site is currently open as a public beta for testing and feedback ([decision 0020](decisions/0020-public-beta-testing.md)); this is not V0.1 completion. | Owner | §25 |
