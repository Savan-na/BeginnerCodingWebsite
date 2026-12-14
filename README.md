# Beginner Python

**Learn Python by thinking in steps.** A free, browser-based Python course for complete beginners. Every problem connects four things: the words of the problem, a plan in plain pseudocode, ordinary Python code, and what really happens when that code runs.

**Live site:** https://beginner-coding-website.vercel.app (no sign-up needed)
**Try the workspace:** [Add two numbers](https://beginner-coding-website.vercel.app/problem/add-two-numbers). Select a phrase in the problem, inspect its plan, then run your own Python. Compare the output check with the concept check.

**Source:** https://github.com/Savan-na/BeginnerCodingWebsite

> **Status: public beta.** The site is open for testing and feedback; there is a Feedback link in the footer. Some release checks are still open; the homepage lists them under "Not finished yet". See [Project status](#project-status).

![Homepage: Quick Start and the staged training](docs/portfolio/1-homepage.png)

---

## Contents

- [Why it exists](#why-it-exists)
- [Two ways to learn](#two-ways-to-learn)
  - [Quick Start: Quick Practice](#quick-start-quick-practice)
  - [Staged training: Basics, Combined, Advanced](#staged-training-basics-combined-advanced)
- [What makes it different](#what-makes-it-different)
- [Screenshots](#screenshots)
- [How it works](#how-it-works)
- [Run it locally](#run-it-locally)
- [Quality checks](#quality-checks)
- [Project status](#project-status)
- [Documentation](#documentation)
- [Credits](#credits)

---

## Why it exists

Beginners often meet a blank editor before they know how to break a problem down. They copy answers that "work" without knowing why. This site teaches the step **before** the code: what is given, what must be worked out, and what must be shown. It then links each step to the line of Python that does it.

It is deliberately calm:
- no points, streaks, rankings or progress percentages;
- no AI chatbot, and no AI grading;
- no registration wall.

Help is always available and is never a penalty.

## Two ways to learn

### Quick Start: Quick Practice

A short round of **12 questions**, each with a different way of thinking about code. The questions follow a fixed learning order, from storing a value to applying a pattern in a new setting.

| # | Method | What the learner does |
|---|---|---|
| 1 | Catch the bubble | Pick, from floating bubbles, the line that stores a value |
| 2 | Put code in order | Arrange scattered lines into a program that works (independent lines may swap) |
| 3 | Map the words | Sort phrases from a word problem into *Given*, *Work out* and *Show* |
| 4 | Predict the output | Type what Python will print, then check it against a real run |
| 5 | Find the bug | Click the faulty line in a short program |
| 6 | Change a value | Watch a loop run, change its bound, predict the new output, then run it |
| 7 | Walk an if / else | Follow the condition, choose the branch that runs, then the shared next line |
| 8 | Fill a loop table | Complete a running total one loop pass at a time |
| 9 | Place the indentation | Put each line in the main flow, the loop body or the if body |
| 10 | Grow the route | Choose which line runs next; the path is checked against Python's real trace |
| 11 | Grow the value | Predict a variable's value after each line, checked against the real trace |
| 12 | Use it somewhere new | Order the reasoning steps for a new situation and leave out a tempting wrong step |

- **Pace.** At the start, the learner chooses timed or untimed. Time never affects the learning record.
- **Feedback.**
  - A correct answer shows **Pass!** and moves on.
  - A wrong answer explains why and lets the learner try again.
  - After 3 wrong answers a hint appears; after 5, the learner may skip, and the skip is recorded honestly.
- **More than one round.** There are 48 questions: four authored contexts for each method (scores, shopping, weather, reading). Reopening Quick Practice on the same device moves on to the next set.
- **Replay levels.** Basic, Intermediate and Hard change the numbers.
- **Finish page.** It lists every question with its explanation and offers a real program to write.

### Staged training: Basics, Combined, Advanced

| Stage | Problems | Idea |
|---|---|---|
| **Basics** | 34 | One Python rule per problem: sequence, variables, numbers, text, lists, loops, choices, `while`, nested loops, string tools, functions, dictionaries, tuples, sets, `try`/`except`, classes, modules, comments. Each problem shows the rule as "How Python reads it", "In symbols" and "One more example". |
| **Combined** | 17 | Two or more rules in one realistic problem. The page links the problem's words (**Problem Anatomy**) to a **plan** and to the code. The learner can ask for a **Hint**, which teaches the reasoning without touching the code, or for **Next Step**, which reads the learner's own code and adds exactly one step. |
| **Advanced** | 6 | Programs built from functions, dictionaries, classes and **several files that import each other**. The learner first puts the human reasoning in order; this **unlocks the pseudocode plan**. They then write the code in file tabs and run it against several test cases, including edge cases. A reference answer is available after a Run, and viewing it is recorded honestly. |

## What makes it different

- **Everything is connected.** Problem words ↔ logic ↔ pseudocode ↔ Python ↔ the actual run. A learner can see *why* each line exists.
- **Two kinds of help, kept apart.**
  - **Hint** has five authored categories and never edits code.
  - **Next Step** adds one atomic action, chosen by analysing the learner's current code against an authored step graph. It never copies a model answer line by line, and Undo restores the exact previous code.
- **Two checks, not one.** A program can print the right number the wrong way. For example, `print(15)` instead of adding and storing two values. Each problem checks the output **and** whether the intended idea was actually used.
- **Real Python in the browser.** Code runs in Pyodide (CPython compiled to WebAssembly) inside a Web Worker.
  - **Stop** always works, even on an infinite loop.
  - **Step Through** replays the real execution line by line, with variable values.
- **Honest records.** Completion, the help used and the scaffold level are kept separate. A learner who saw code-revealing help is never labelled "Independent".
- **Private by default.** Progress is saved on the device first and can be exported or deleted. Optional cloud saving uses Supabase. A guest identity is created only after the first answer, and the site says honestly when work is saved only on this device.

## Screenshots

| | |
|---|---|
| ![Quick Practice](docs/portfolio/2-quick-practice.png) **Quick Practice:** one of the 12 question methods | ![Basics](docs/portfolio/3-basics-run.png) **Basics:** a real Python run with both checks |
| ![Combined](docs/portfolio/4-combined-hint.png) **Combined:** problem words linked to the plan, and a Hint that teaches without touching the code | ![Advanced](docs/portfolio/5-advanced.png) **Advanced:** put the reasoning in order to unlock the plan |

## How it works

| Layer | Technology |
|---|---|
| App | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4 |
| Editor | Monaco |
| Python runtime | Pyodide 314 (Python 3.14) in a dedicated Web Worker |
| Code analysis | Tree-sitter Python (WebAssembly) |
| Persistence | IndexedDB on the device; optional Supabase (anonymous or email account, row-level security) |
| Hosting | Vercel |
| Tests | Vitest (unit), Playwright (browser and cross-browser smoke tests) |

Design rules the code follows:

- **Content is data.** Problems, step graphs, hints and question packs are versioned, declarative content. Content validation checks every cross-reference, and every authored output was verified with real Python.
- **Pure logic, thin UI.** The Step Engine, assessment, evidence and scaffold policies are pure TypeScript modules. They have no React or editor imports and are unit-tested in isolation.
- **No LLM.** All help is deterministic and authored, and learner code is never sent to an AI service.

## Run it locally

Requirements: **Node 24** and **npm 11** (exact versions are pinned in `package.json`).

```sh
npm ci
npm run dev
```

Open http://localhost:3000. The build steps copy Monaco, the Tree-sitter parser and Pyodide from `node_modules` into `public/vendor/` and `public/workers/`, so no CDN is used.

Everything works without configuration; progress is then saved on the device only. To enable cloud saving, follow the [Supabase setup guide](docs/supabase-setup-owner-guide.md) and put only the project URL and publishable key in `.env.local`.

## Quality checks

```sh
npm run typecheck          # TypeScript
npm run lint               # ESLint, zero warnings
npm run validate:content   # every problem, step graph and question pack
npm test                   # unit tests (Vitest)
npm run build              # production build
npx playwright install chromium
npm run test:e2e           # browser tests against the production build on port 3100
npm run test:smoke         # Chromium, Chrome, Edge, Firefox and WebKit
```

Latest local run (7 December 2026):
- 1,757 unit tests passed;
- 419 of 420 browser tests passed. The remaining test is a known load-sensitive one: it passes when run on its own and is logged for a fix.

Every push to GitHub also runs the CI workflow on Linux.

> When `.env.local` holds Supabase settings, blank them for browser tests:
> `NEXT_PUBLIC_SUPABASE_URL= NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY= npm run build` (and likewise for `npx playwright test`).

## Project status

The site is a **public beta** ([decision 0020](docs/decisions/0020-public-beta-testing.md)). The full V0.1 release still needs:
- a full screen-reader test;
- hosted checks of account recovery, privacy between accounts, deletion and retention;
- a trial with beginner learners;
- speed checks on ordinary devices;
- an Australian privacy and legal review. The [privacy notice](docs/privacy-notice-draft.md) is still a draft.

The current list is in [open items](docs/open-items.md), and the gates are in [release readiness](docs/release-readiness.md).

## Documentation

- [Product specification](Product_Specification_v1.0.md): the single source of truth for learner behaviour
- [Decision records](docs/decisions/): every product decision, numbered and dated
- [Acceptance evidence](docs/acceptance-evidence.md): which test proves which acceptance criterion
- [Curriculum map](docs/v0.1-curriculum-map.md) and [content inventory](docs/v0.1-content-inventory.md)
- [Architecture notes](docs/architecture/): runtime, Step Engine, persistence, trace replay
- [Portfolio summary](docs/portfolio/README.md): short descriptions in English and Chinese
- [Repository instructions](AGENTS.md): rules for anyone changing the code
- `LOG.md` and `PROMPTS.md`: the full working log and the product owner's instructions

## Credits

The product owner defined the product: they wrote the specification, designed the learning approach, made every product decision and reviewed each stage in the browser. The code was written with AI coding assistants (Claude Code and Codex) working under the owner's direction.
