# Novice observation kit (AC-30)

This kit is for the product owner. It runs the first learner study that the [specification](../Product_Specification_v1.0.md) asks for: §1.5 "Initial success study", AC-30 and §25 item 6.

- **What it is:** a product learning study. One person at a time works through two problems while you watch and take notes.
- **What it is not:** an exam, and not formal research. If you plan to publish the results, for example in a thesis or paper, ask UQ about human-research ethics approval **before** you start.
- **The question it answers** (specification §1.2): can a beginner who does not know how to start understand and complete a real Python program with the product's help, and then solve a similar problem with less help?

## Who to ask

- **One to three people** who are new to programming, ideally first-year students who have not yet learned Python. One is enough to start; three show patterns.
- **Adults (18+) only.** Studying people under 18 needs extra care; ask the privacy reviewer first.
- **Not** someone who has watched you build the site, and not an experienced programmer.

## Before the session (10 minutes)

1. Use a laptop with Chrome or Edge. Open a **private / incognito window**, so the learner starts with no saved progress.
2. Check that the site loads: https://beginner-coding-website.vercel.app
3. Have the two problem links ready. Don't open them yet.
   - Problem 1, average of marks: https://beginner-coding-website.vercel.app/problem/average-marks-builtin
   - Problem 2, average of temperatures (the transfer problem): https://beginner-coding-website.vercel.app/problem/average-temperatures-builtin
4. Print or open the record sheet below. A phone timer helps.
5. Ask for consent in plain words: *"I'm testing my learning website, not you. I'll take notes on what you do and say, but not your name. You can stop at any time. Is that OK?"* If you want to keep their exported data or screen recording, ask separately.

## What to say (read out)

> "This is a website for learning Python. Please try this problem as if you were studying alone. Think aloud: say what you're looking at and what you're unsure about. I can't help you, but the website has help buttons you can use whenever you like. There's no time limit. Using help is completely fine; it's what I'm testing."

**During the session, do not help, hint or point.** If they are stuck for more than about 3 minutes and not using help, you may say once: *"What would you normally do now?"* Write down that you said it.

## The session (about 30–45 minutes)

1. **Problem 1: average of marks.** Open the link and let them work until both checks pass (output and concept) or they give up.
2. **Explain (5 minutes).** Point at each line of their code and ask: *"What does this line do? Why is it needed?"* Cover total, count, the division, why the average is stored, and print. Write their words down.
3. **Problem 2: average of temperatures.** Open the second link. Same rules. Watch especially whether they use **Next Step**: the specification asks whether the transfer is done without it.
4. **Short interview (5 minutes):**
   - "At the very start, did you know how to begin? What helped?"
   - "Which help was most useful? Was anything confusing or annoying?"
   - "Did the second problem feel easier? Why?"

## Record sheet (one per learner)

| Item | Problem 1: marks | Problem 2: temperatures |
|---|---|---|
| At the start: "I don't know how to start"? (yes / no, and what they said) | | |
| First thing they looked at or clicked | | |
| Hints opened (which categories) | | |
| Next Step used (how many times) | | |
| "I need more structure" used? | | |
| Did the program run? Output correct? | | |
| Concept check passed? | | |
| Completion label shown (Supported / Guided Independent / Independent / Incomplete) | | |
| Time taken (minutes) | | |
| Where they got stuck, and for how long | | |
| Moments of confusion (quote their words) | | |
| Did you have to prompt them? | | |

**Explanation (after Problem 1):** for each line, write whether they explained it **clearly**, **partly**, or **not at all**.

| Line | Their explanation | Clear / partly / not at all |
|---|---|---|
| total = sum(…) | | |
| count = len(…) | | |
| average = total / count | | |
| print(average) | | |

**Interview answers:**

## After the session

1. Within a day, write three to five sentences: what worked, what confused them, and the single biggest problem you saw.
2. Send me the record sheets. Leave out names. I'll turn them into a product decision note.
3. Close the private window; that removes their data from the laptop.

## How to read the result

- **The study still counts if a learner doesn't succeed.** If someone cannot start or cannot explain the result, the specification says to improve the product before adding more topics.
- What matters most is **where** people got stuck and **which** help got them moving, not a percentage.
- **The key signal** is that Problem 2 was done with less help than Problem 1, especially without Next Step, and that the learner could explain the lines in their own words.
