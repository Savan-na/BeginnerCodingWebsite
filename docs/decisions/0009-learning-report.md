# Approved decision: tidier export controls and a learning report

Date: 5 December 2026 (Australia/Brisbane). Requested by the product owner in PROMPTS 26. The owner approved the plan in PROMPTS 32. It adds to the [canonical specification](../../Product_Specification_v1.0.md) Section 16 (export) and changes no learning, evidence or completion rule.

## 1. Export controls

- Clicking export used to write a long status sentence into the one-line footer, which crowded it.
- The footer now has one **Report & data ▾** button. It opens a small panel with two choices:
  - **Download learning report**, for review;
  - **Download raw data (JSON)**: the unchanged learner export required by Section 16.
- Status messages appear inside that panel. Escape and clicking outside close it.

## 2. What the report contains

The report is one self-contained HTML file. It runs no scripts and loads nothing from outside, and it can be printed or saved as a PDF. It is short and visual, for review rather than reading:

1. **Where my mistakes come from.** One bar per cause, longest first. A cause is the Python rule a mistake belongs to, "Steps or values", or an error type.
2. **Mistakes and how I fixed them.** Each mistake shows:
   - Python's own message, or "right output, but the practised idea is missing", or the expected and printed lines;
   - one sentence on why it happened;
   - the code that ran beside the learner's working version, as a line diff: removed lines in red, added lines in green, and the line where Python stopped marked.
3. **Rules to revisit.** The rule in one sentence, its symbol form, a correct Python example and the wrong form that tripped the learner.
4. **My working solutions.** The pseudocode beside the learner's own code.

It shows counts only. There are no scores, percentages, ratings, rankings or mastery claims, so it is not a dashboard (Section 4.3). Reference answers never appear in it; only the learner's own code does.

## 3. How a mistake's cause is found

Deterministic, with no LLM (`lib/report/diagnose.ts`):
- A Python error is matched against the "Not Python" forms of the problem's own rules by Python's exact message, ignoring names in quotes.
- When several forms share the message, the practised rule's form is used, then the form closest to the failed line.
- When the cause is still unclear, nothing specific is claimed. The error type's general meaning is shown instead (`content/report/error-meanings.ts`).
- "Right output, idea missing" uses the problem's authored reason.
- Python's original message is always shown.

## 4. New local record

- **What it holds.** A review record, `practice:review:v1`, in the existing local store. For each problem it keeps:
  - the last three distinct mistakes, each with the code that ran and a repeat count;
  - the learner's latest working solution, meaning code that passed both the output and the idea checks.
- **Limits.** 200 problems; 6,000 characters per file; 5 files.
- **When a run is recorded.** Running the untouched starter is not recorded as the learner's mistake.
- **What it never holds:**
  - no timestamps or timing;
  - no per-keystroke history;
  - nothing sent to a server or an LLM.
- **Privacy and evidence.** The learner export includes it, and local deletion removes it. It is not evidence: it never changes completion, skill state or scaffold level. Decision 0007's "Basics completion records no source" still holds for the completion record itself. The learner's code is kept only in this separate review record, so the report can show their own fix.

## 5. Implementation notes

- **Which runs are recorded.** A run is recorded once its page's own checks have settled. `lib/report/run-outcome.ts` takes the first unmet check, in this order:
  1. a Python error;
  2. the main output;
  3. a test case (Advanced);
  4. the practised idea.
- **What is not recorded.** A run whose checks could not decide (unavailable, uncertain, still running) adds nothing, and so does the untouched starter. On Combined only Run is recorded, not Step Through.
- **Working solutions.** Passing every check stores the code as the working solution.
- **Where it is stored.** `features/practice/review-log.ts` saves the result in the same local store as completion, in one read-modify-write transaction. If local storage is unavailable, nothing is saved and the page carries on.
- **How the report is made.** It is built on the device when the learner asks for it. The validated content it reads (titles, rules, pseudocode) is loaded only then, from `features/practice/report-content.ts`.
