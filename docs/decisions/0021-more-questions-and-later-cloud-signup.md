# 0021 · More Quick Practice questions, and guest cloud sign-up after the first answer

**Date:** 7 December 2026
**Status:** approved by the product owner on 7 December 2026 (PROMPTS 78)

## Owner input (PROMPTS 78)

- **Beginner feedback:** every time a learner reopened Quick Practice, the questions were exactly the same. They asked for more questions.
- **Cloud saving:** the owner asked what is needed so that more people, such as a class on one network, can save to the cloud.
- **Owner answers:**
  - **More questions:** four authored contexts per method, 48 questions in all. Every answer is checked in real Python, and the same device does not repeat the previous round's questions. Recorded answer: "每种 4 道，共 48 道 (推荐)".
  - **Cloud saving:** create the guest cloud identity only after the first learning action. Recorded answer: "改成答题后才注册 (推荐)".

## Decision 1 · Four question packs (scene revision 4)

- **Same round shape.** A Quick Practice round still has 12 questions, each method once, in the same prerequisite order (decision 0017). The pace choice, "Pass!", hint after 3 wrong answers and skip after 5 are unchanged (decision 0018).
- **Four contexts per method.** Each method now has four authored contexts, called packs:
  - **Pack 0:** the existing questions (score, temperature 18, the library loans).
  - **Pack 1:** shopping (price, delivery, coins, a shop's daily sales).
  - **Pack 2:** weather (temperature rise, rain totals, warm days, students' scores).
  - **Pack 3:** reading (pages, books, copies, film lengths).
- **The contexts differ in more than names.** Examples:
  - the bug to find: a slice, a total that is replaced, a reversed comparison, a count that starts at 1;
  - the operation to predict: +, −, + and ×2;
  - the branch taken: true or false;
  - the loop bound: 3→5, 2→4, 4→6, 3→6;
  - the nesting: the update inside an if, a warning after a running total, a note for one book.
- **Replay levels.** Basic, Intermediate and Hard still change the numbers in the arithmetic questions.
- **Rotation.** The first round on a device is pack 0. Each later round on that device uses the next pack (0 → 1 → 2 → 3 → 0), so two rounds in a row never share questions. The seed names its pack, for example `basic:r2:<id>`; a recommended next round (`next:r<k>:<id>`) follows the same rule.
- **Real Python.**
  - Every new program was run in real Python before it was authored: CPython 3.14 with a line tracer that records the same "value after each line" as the worker.
  - The tracing questions (execution route and value tree) record their real line route, output and traced values on the scene. They open only when the Pyodide trace in the learner's browser agrees, as before.
  - Browser tests run every pack's prediction, changed bound and both trees in Pyodide.
- **Saved rounds do not change.**
  - New rounds pin `contentVersion: 4`. Rounds already saved under revision 3 still render the original questions, whatever their seed.
  - The Supabase session check validates the policy version, not the task content version, so no database migration is needed.
- **No inferred answers.** The renderer reads the authored names, numbers and feedback from each scene: bound change, loop values, tree start label, printed name, order feedback and the line-task prompt. Nothing is generated from a learner's answer, and no LLM is involved.

### Small fix found while doing this

Question 6 (change the loop bound) saved the changed bound as a draft that the session validator rejected, so local saving could fail after "Change range(…)". The validator now accepts exactly the authored new bound as a draft field, and nothing else.

## Decision 2 · Guest cloud sign-up after the first learning action

- **When the identity is created.** Opening the site no longer creates an anonymous Supabase account. The guest identity is created on the first learning action:
  - answering or finishing a question;
  - running code;
  - linking a workspace attempt;
  - using help;
  - saving learning evidence;
  - asking for a sign-in email.
- **What the learner sees before that:** "Saved on this device. Cloud saving starts after your first answer." Local saving works as before, and the status stays honest.
- **Why:** visitors who only look around no longer use the project's anonymous sign-up allowance (Supabase allows 30 anonymous sign-ins per hour per IP address by default).
- **Limits.** This does not raise the provider limit. A class that starts together on one network can still exceed it. The site then keeps work on each device and says so.

## What the owner still needs to do for group use

These are Supabase dashboard settings. They are not code changes.

1. **Rate limits.** In Authentication → Rate Limits, raise "anonymous sign-ins" above the class size per hour.
2. **Email.** For account sign-in email, set up custom SMTP. The built-in sender allows only a few emails per hour.
3. **Plan.** On the Free plan, the project pauses after a week without activity. For regular classroom use, the Pro plan (from US$25 a month) avoids pausing and raises the quotas.

## Specification and evidence

- The specification's Quick Practice presentation section records the four packs and the rotation.
- AC-03 evidence cites the new unit, content and browser tests.
