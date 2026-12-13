# Portfolio entry: Beginner Python

Live site: https://beginner-coding-website.vercel.app

Screenshots of the live site are in this folder at 1440 × 900. Retake them with `node scripts/capture-portfolio-shots.mjs`.

| File | Shows |
|---|---|
| `1-homepage.png` | The homepage: Quick Start and the staged training |
| `2-quick-practice.png` | Quick Practice, question 2 of 12: put a small program in order |
| `3-basics-run.png` | A Basics problem after a real Python run, with both checks passed |
| `4-combined-hint.png` | A Combined problem: problem words linked to the plan, and a Hint that teaches without touching the code |
| `5-advanced.png` | An Advanced problem: put the reasoning in order before the plan opens |

The figures below are true as of 7 December 2026 (commit `957ef1a`).

---

## English

### Try the design decision

Open [Add two numbers](https://beginner-coding-website.vercel.app/problem/add-two-numbers). The task asks you to store 5 and 10, calculate their sum, and print the stored result. Try `print(15)`: Python prints the expected number, but the concept check still asks for the calculation. Now assign the two inputs to names, store their sum in a third variable, and print that variable. The output stays the same; the evidence of learning changes. This distinction is why the app runs Python and analyses its structure separately.

### One line

A browser-based Python course for complete beginners that teaches them to think in steps: every problem links its words, the plan, the Python code and the real run.

### Short version (about 80 words)

Beginner Python is a free web app that teaches programming the way a patient tutor would: one idea at a time. Learners link a problem's words to a plan, then to real Python that runs in the browser. A Hint explains the reasoning without touching their code; Next Step offers at most one programming action and lets the learner decide whether to apply it. Correct output alone is not enough: each problem also checks that the intended idea was used. No sign-up, no ads, no AI chatbot. Progress stays on the learner's device.

### Longer version

**What it is.** A beginner Python learning site with three stages:
- **Basics:** 34 problems, one rule each.
- **Combined:** 17 problems that join several rules.
- **Advanced:** 6 problems with functions, classes and several files.
- **Quick Practice:** rounds of 12 questions, each using a different way of thinking about code; 48 questions in all, rotating between rounds.

**What makes it different.**
- **Every step is connected.** The problem's words, a plan in plain pseudocode, the Python code and the actual run are linked, so a learner can see why each line exists.
- **Two kinds of help, kept apart.** *Hint* teaches the reasoning and never edits code. *Next Step* adds one atomic action by reading the learner's own code, never by copying a model answer.
- **Two checks, not one.** A program can print the right answer the wrong way. Each problem checks the output and that the intended concept was practised.
- **Real Python, safely.** Code runs in the browser with Python compiled to WebAssembly, inside a background worker. Stop always works, even on an infinite loop, and a run can be replayed step by step.
- **Respectful by design.** No sign-up wall, no points or streaks, no rankings and no AI grading. Learning data stays on the device and can be exported or deleted.

**Built with.** Next.js, React and TypeScript, the Monaco editor, Pyodide (Python in WebAssembly) in a Web Worker, and Tree-sitter for code analysis. It is deployed on Vercel. 1,757 unit tests (Vitest) and 420 browser tests (Playwright) run before each release, and a smoke test covers Chrome, Edge, Firefox and Safari's engine.

**My role.** I defined the product: I wrote the specification, designed the learning approach and made every product decision. I reviewed each stage in the browser. The code was written with Claude Code, an AI coding assistant, working under my direction.

---

## 中文

### 一句话

一个面向零基础学习者的网页版 Python 课程，教人“分步骤思考”：每道题都把题目文字、解题计划、Python 代码和真实运行结果连在一起。

### 简短版（约 150 字）

Beginner Python 是一个免费的 Python 入门学习网站，像一位耐心的老师那样，一次只教一个概念。学习者先把题目里的文字对应到解题计划，再对应到能在浏览器里真实运行的 Python 代码。“提示”只讲思路、绝不改动代码；“下一步”每次只帮你补一行。答案输出正确还不够，系统还会检查你是否真的用到了要练的概念。无需注册，没有广告，也没有 AI 聊天机器人，学习记录只保存在你自己的设备上。

### 详细版

**它是什么。** 一个分阶段的 Python 入门网站：
- **基础：** 34 题，每题一个规则。
- **综合：** 17 题，把几个规则合起来用。
- **进阶：** 6 题，涉及函数、类和多文件。
- **快速练习：** 每轮 12 道题，每道用一种不同的思考方式；共 48 道，每轮轮换。

**特色。**
- **每一步都连起来。** 题目文字、伪代码计划、Python 代码和实际运行结果互相对应，学习者能看到每一行代码为什么存在。
- **两种帮助，分得清楚。** “提示”讲推理，从不改代码。“下一步”读取学习者自己写的代码，只补一个最小步骤，不照抄标准答案。
- **两道检查。** 输出对了，写法也可能不对。每道题既检查运行结果，也检查是否练到了目标概念。
- **真实的 Python。** 代码在浏览器里通过 WebAssembly 运行，放在后台线程里。即使写出死循环也能随时停止，还能逐步回放运行过程。
- **尊重学习者。** 不强制注册，没有积分、连续打卡和排行榜，也不用 AI 打分。学习数据只保存在本机，可以导出或删除。

**技术。** Next.js、React、TypeScript、Monaco 编辑器、Pyodide（运行在 Web Worker 里的 WebAssembly 版 Python）、Tree-sitter 代码分析，部署在 Vercel 上。每次发布前都会跑 1757 个单元测试（Vitest）和 420 个浏览器测试（Playwright），并在 Chrome、Edge、Firefox 和 Safari 内核上做冒烟测试。

**我的角色。** 我负责产品本身：写产品规格，设计教学方法，做所有产品决策，并在浏览器里逐个阶段验收。代码是在我的指导下，由 AI 编程助手 Claude Code 编写的。
