# Decision: visual code zones inside the editor

Status: approved on 2026-12-06. The product owner delegated the choice ("请你帮我选一个相对专业的方法", PROMPTS 68). This decision implements [specification](../../Product_Specification_v1.0.md) §8.7 and AC-10 within their existing wording; it changes no requirement.

## Context

§8.7 asks for zone labels drawn from the problem's reasoning graph, as "editor decorations or adjacent UI". Until now the only zones were the plan's step chain above the editor (Input → Process → Store → Output, decision 0006). The chain showed *which* steps were done, but not *where* each step is in the learner's own code. The acceptance evidence marked AC-10 "Owner review" for this reason.

## Decision

Labels appear at the end of each recognised line, in the style of the inline hints that VS Code and JetBrains IDEs show:

```
a = 5               ◂ Input
b = 10              ◂ Input
total = a + b       ◂ Process + Store
print(total)        ◂ Output · Print the result
```

- **Not in the source.** The labels are Monaco injected-text decorations. They are never saved, copied, run or exported, and the cursor skips over them.
- **Where the code really is.** Lines are found from the recognised step's evidence, so another valid layout (other names, another order, comments, blank lines) is labelled where each step actually is.
- **Doubt shows nothing (§8.7, §10).** No labels while the code has a syntax error, or while the recogniser reports unsupported or ambiguous code. Only completed steps with high confidence and an authored mapping to a plan item are labelled.
- **No guessed names.** When one authored mapping covers several plan items (for example "Define two numbers" covers both inputs), the line gets only its role ("Input"), never a guessed item name. A line doing two jobs shows both roles ("Process + Store").
- **Up to date.** Any edit removes the labels at once; they return about a quarter of a second later, once recognition matches the new source.
- **Fading (§8.7).** Labels show at the Guided and Supported levels and disappear at Independent and Transfer. "I need more structure" brings them back, because it moves the workspace to Guided.
- **Colour is not the only signal.** Each role has a colour, but the role is also written as a word.
- **The step chain stays** beside the editor, so screen-reader users keep the same information as text and buttons. The editor labels are visual only.

## Scope

Implemented in the problem workspace (`/problem/...`), which has the scaffold levels. The Practice path pages keep their current plan display; adding labels there would be a separate change.

## Evidence

- `lib/presentation/code-zones.ts` (pure function) and `unit/code-zones.test.ts`: canonical and alternative layouts, empty, stale and broken code, fading by level, source untouched.
- `e2e/code-zones.spec.ts`: labels appear in the real editor, are absent from the source, clear on edit and return after undoing it; broken syntax shows none.
