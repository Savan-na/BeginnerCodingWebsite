# Decision: list unfinished work at the bottom of the homepage

Status: approved by the product owner on 6 December 2026 (PROMPTS 74).

## Owner instructions (PROMPTS 74)

- **Screen reader.** The owner tried the site with a screen reader and found no major problems. A full screen-reader test is moved to the next phase.
- **Hosted testing.** Testing is set aside for now and moves to the next phase. This covers cloud saving on the Supabase test project, the newest migration, and the two-account privacy check.
- **Legal and privacy review.** It will be done later. Recorded here explicitly: the privacy notice is still a draft, and no legal review has taken place.
- **Unfinished work.** Record everything that is not done and show it at the very bottom of the homepage, in English.

## What changes

- The homepage ends with a short section, **"Not finished yet"**. Each item has a title, one plain sentence and its timing, either "Next phase" or "Later".
- The list lives in one place, `lib/presentation/open-items.ts`. [docs/open-items.md](../open-items.md) gives the detail and says who acts on each item.
- **No progress figures:** no percentages and no completion bars (P9, AGENTS.md).
- **No placeholders:** excluded features (§4.3) and V0.2 candidates do not appear in the list.
- An item is removed only after its check has been done and recorded.

## Effect on other documents

- AC-27 stays "manual pending". The owner's informal check is recorded, but it is not the formal pass that §25 requires.
- AC-25 and AC-26 stay "hosted pending".
- The Australian privacy and legal review is still required before any public launch (§25).
