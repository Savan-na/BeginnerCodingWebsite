# Approved decision: a livelier Quick Practice and a redesigned homepage

Status: approved by the product owner on 2026-12-05 (PROMPTS 39–40); §3 revised by the owner the same day (PROMPTS 42–48). Specification sections 5.1, 5.2 and 7.5 are amended to match. §2 (the task screens) is superseded by [decision 0013](0013-quick-practice-rhythm.md) (2026-12-06): a Warm-up, one interaction per task shape, and the coding task moved to the finish page.

## Context

The owner asked for a homepage redesign and a complete rework of **Start Quick Practice**: more fun, and a fresh start on every click (PROMPTS 39). The review found four problems:

- **Start does not start fresh.** The button opened an intro page, and **Start practice** then reopened the last unfinished practice. A first practice always used the same tasks.
- **The practice page was hard to use.** It had low-contrast grey text and no page margins. Answers were chosen from dropdowns, and the feedback was plain.
- **The homepage was out of date.** It was light while every practice page is dark. It showed neither the three Practice path tiers nor the topics. A large account and data panel repeated the footer.
- **The task pool is small.** It holds 20 short tasks, all about variables and loops.

## 1. Start means a new practice (owner decision)

- **Start Quick Practice** opens the first task of a new practice in one click; there is no intro page.
  - The very first practice on a device keeps the safe authored order (§7.5).
  - Every later start gets a new random mix (a new seed).
- **An unfinished practice is kept.** The homepage and the practice page offer "Continue your last practice (task 5 of 13)".
- **A New practice button** in the practice page's top bar asks for confirmation first, because the current practice will no longer be the one that Continue opens.
- **Adjust** (inside Quick Practice, under **New practice ▾**, since PROMPTS 44):
  - **Length:** 10, 13 (default) or 15 tasks.
  - **Scope:** Mixed (default), Variables, or Loops.
  - **What the authored pool allows** (§7.3: no repeats and at most three of one form):
    - Variables: 10 or 13 tasks;
    - Mixed: 10, 13 or 15;
    - Loops: only once the learner has finished a practice, because loop tasks need that earlier orientation.
  - Options the pool cannot fill are shown disabled, with the reason.

## 2. More fun, without points (owner decision)

None of the following is a score. There are no points, stars, streaks, percentages or rankings (P9).

- **Deal the cards.** A new practice opens by dealing its task cards face down, then turning them over (a short 3D flip). This shows the mix of task types before the first one opens.
- **A stepping-stone trail.** The progress line becomes a row of stones, one per task, each with its task-type icon (drawn flat since PROMPTS 44):
  - finished stones light up and the current one rises;
  - any stone can be opened again;
  - it shows only where the learner is ("Task 5 of 13").
- **One big task card.**
  - A plain-words title, for example "What will Python print?", "Put the lines in order" or "Find the line with the bug".
  - Answers are large choice buttons instead of dropdowns, and they work from the keyboard.
- **An "aha" reveal.**
  - A right answer briefly lifts the card and shows why.
  - A wrong answer says "Not quite", shows the right reasoning and lets the learner try again: no penalty and no automatic move on.
- **The finish.** "What you can do now" capability cards (§5.4), the trail with what each stone practised, and two buttons: **Shuffle a new practice** and the recommended next step.
- **Motion is short and optional.** Every animation is off when the system asks for reduced motion.
- **The look matches.** The practice page uses the same dark style as the problem pages.

## 3. Homepage (owner decision, revised in PROMPTS 42, 44 and 46–48)

**History.**
- The first homepage built for this decision had a demo, four practice cards, a help section and a topic grid. The owner rejected it (PROMPTS 42): too much text, an advertising tone, a generic template look, little motion and no clear main idea.
- A second version had a five-step loop card and a tilted learning road. The owner rejected that too (PROMPTS 44):
  - the Adjust menu overlapped the page;
  - tilted shapes looked odd anywhere on the site;
  - Adjust belongs inside Quick Practice;
  - the page lacked fun, interaction and polish;
  - the loop was too thin to show how the method helps beginners and advanced students.
- A third version had a playable mini workspace and a three-stage scroll explanation. The owner kept the idea of the three stages but asked for (PROMPTS 46–48):
  - no mini workspace;
  - a Quick Start box and a staged-training carousel of the real pages at the top;
  - short demos of each stage's features, with a pretend mouse pointer, while the stage name stays at the top.
  The owner chose "two boxes + feature demos + road", and demos that play once, in English.

**The homepage now has:**

The owner later asked for fewer borders and dividing lines on the homepage, then reported that nested coloured frames still looked like borders. The feature demos have no enclosing frame or shadow. The two required entry boxes use soft gradients without outlines or heavy shadows. Focus outlines, status wording and the learning road remain visible.

The owner then asked for the three feature-stage titles to stand out more, but later found their tinted backgrounds too abrupt and asked to restore the original treatment. The sticky Basics, Combined and Advanced headings now share the page background and familiar sans-serif type. Their titles remain a little larger than the original, with readable subtitles on narrow screens.

The owner also asked for the short feature explanations to state their point clearly. Each of the nine scripted demos now leads with one bold, concrete learning takeaway, followed by a brief explanation of what the demo shows.

The owner then asked for animated transitions between the homepage's functional parts. Quick Start, staged training, the three feature stages and the learning road reveal once when scrolled into view. This is a short visual transition within the existing freely scrollable page; it does not add a wizard, force a sequence or change the links. Sections remain readable without JavaScript and with reduced motion.

The owner approved making Quick Start the homepage's main visual. Its heading and real Quick Practice preview are larger, and the preview is recaptured from the current Warm-up with a tight crop around one readable question. Staged training takes less space below it. The two entry routes and their behaviour remain the same.

- **The shared dark style** and a slim top bar that stays on screen: the site name, Continue links (only when there is saved work) and **Practice path**.
- **① Quick Start.** A wide box with "Learn Python by thinking in steps", "13 short tasks, one idea at a time. About ten minutes." and **Start Quick Practice**. On the right is a smaller picture of the real Quick Practice page. Clicking anywhere in the box starts a new Quick Practice. There is no Adjust here: length and topics are chosen inside Quick Practice under **New practice ▾**.
- **② Staged training.** A box laid out like Quick Start (owner request, PROMPTS 49–50).
  - On the left are the stage buttons **Basics / Combined / Advanced**, one line about the stage shown, and a main button **Open Basics** (or Combined, or Advanced) that follows the picture.
  - On the right are pictures of the real pages, one at a time. Swipe or scroll sideways, or use the arrows, the stage buttons, or ← and →. The picture also opens its page.
  - The pictures are screenshots of the real pages taken by `scripts/capture-home-shots.mjs`. They are retaken when those pages change.
- **③ What each stage offers.** The stage name (**Basics**, then **Combined**, then **Advanced**) stays at the top while its three features pass by. Then the next stage's name pushes it away.
  - Each feature row has a short demo on the left and a title with one or two sentences on the right. On phones the demo comes first and the text below it.
  - A pretend mouse pointer moves and clicks, and the demo responds.
  - A demo plays once when it scrolls into view and stays on its last picture. It pauses while off screen and has **Replay**.
  - With reduced motion it shows the last picture with ①②③ step markers and no pointer.
  - The demos are pictures only: nothing is typed, run or recorded. Their text comes from the real content where it exists.
  - **Basics:**
    - **Python rules.** Choosing "Order of calculation" opens its card: in symbols, how Python reads it, and one more example.
    - **The wrong forms.** "Store a value" with `int score = 0;` and `0 = score`, each with its reason and Python's real message.
    - **Two checks.** `print(9)` passes the output check but not the rule check; storing 3 in `side` passes both.
  - **Combined:**
    - **Linked words.** A dotted phrase shows "Click"; choosing it lights its plan step and its code line.
    - **Hint and Next Step.** Hint teaches and shows "code unchanged"; Next Step adds one line, a `for` header with a `pass` body, and says why.
    - **Run and replay.** Run, then the recorded steps: `reading` becomes 18, 21 and 19 and the output grows.
  - **Advanced:**
    - **Think it through.** The pointer drags the steps into order and chooses Check order. The locked pseudocode plan then opens.
    - **Several files.** `main.py` and `cart.py`, joined by an import, printing 8.
    - **Test cases and the reference answer.** Three test cases tick in turn. **Show reference answer** appears only after the first run.
- **④ Every topic, in order.** The flat road: Quick Practice, the Basics topics (13 when built), then Combined and Advanced.
  - Finished topics glow and the next topic is ringed. There are no percentages.
  - To make it livelier (owner request, PROMPTS 51):
    - each topic's stone shows a small piece of Python (`x =`, `for`, `if`, `def` …) with its number in a corner;
    - on wide screens the road draws itself as the page scrolls, and a glowing traveller follows the drawn end;
    - each stop pops up when the traveller reaches it; stops not reached yet are small and faded;
    - the road is complete by the end of the page.
  - Hovering or focusing a stop shows its name and size, one example line of Python and its first problems.
  - Practical information (owner request, PROMPTS 52). It uses only facts the site already has, and only plain counts:
    - above the road, the counts of Basics topics, Basics problems, Combined problems and Advanced problems;
    - a legend: finished on this device, next, and "Nothing is locked: start at any stop.";
    - a link to the next topic ("Next: Loops"), or "Start with Quick Practice" before any progress;
    - under each stop, its size ("3 problems"; Quick Practice "13 tasks · about 10 min"). After progress on this device it shows "1 of 3 done" or "✓ all 3 done" for Basics topics and Advanced. Combined shows only its size, because its completion is recorded in the workspace, not in the simple practice record.
  - With reduced motion, or on phones, the whole road is shown at once with no traveller. On phones it becomes a vertical list.
- **No tilted shapes anywhere.** The homepage and the Quick Practice trail are flat. The short card-flip of the deal remains.
- **Removed:**
  - the old Read → Arrange → Run → Understand demo, the four practice cards, the help section and the topic grid;
  - the five-step loop, the mini workspace and the earlier three-stage tour.
  The large account and data panel stays only on `/data`, and after a deletion the site opens `/data` so the confirmation is shown.

## 4. Order of work

1. The Start behaviour, Continue, New practice, Adjust, and the practice page's look.
2. The fun parts (deal, trail, reveal, finish).
3. The homepage.
4. Later, a separate stage: about twenty new short tasks for the eight new topics, so Quick Practice reaches them too.

**Update, 6 December 2026 (stage 4 done).** The owner asked for stage 4. It adds 20 short tasks, 2 or 3 for each of the eight decision 0008 topics, in `content/interactions/broader-topics.ts`, which brings the pool to 40. Details are in `docs/v0.1-content-inventory.md`.
- Every topic has one Quick Select, Sequence or Keyword Mapping task. After it, the topic's Combined problem can be the practice's one workspace.
- **Mixed** can now bring any of them.
- **Loops** adds while loops and nested loops.
- **Variables** leaves out the six new Foundations topics: text, functions, dictionaries, try/except, classes and modules.
- The very first practice on a device is unchanged.
- No task is timed. There are still no scores or percentages.

Each stage runs the type check, lint, content validation, unit tests and browser tests.
