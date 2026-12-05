# 提案：练习路径、条件判断（selection）与综合题五步法

状态：**已批准（2026 年 12 月 5 日）**。第 5 节四个问题均采用建议：学生自己勾选；只替换 Given data 行；19 题一次上线；界面用英文。正式记录见 [decision 0007](../decisions/0007-practice-path-and-selection.md)。
日期：2026 年 12 月 5 日
依据：
- 产品负责人第 4 轮需求：练习路径、老师的三个思想、五步法；
- 四个已选答案：
  - 加入 selection，先改规格；
  - 新建「Practice path」；
  - 五步法中 ①②③ 由我们提供完整内容、学生排序；
  - 全程只用 Python。

批准后，我会把本文第 6 节的规格改动写进 `Product_Specification_v1.0.md`，并记录为 `docs/decisions/0007`，然后才开始实现。

---

## 1. 老师的三个思想如何落到产品里

老师的原话：编程的核心是 **sequence（顺序）、selection（选择）、iteration（重复）**，编程是解决问题的工具，要把复杂问题拆成更小的层次，一步一步解决。

| 思想 | 学生要明白的一句话 | 产品里怎么体现 |
|---|---|---|
| **Sequence 顺序** | 代码从上到下，一行一行执行。 | Step Through 逐行高亮（已有）。新增单知识点题「调换两行顺序」。 |
| **Selection 选择** | 遇到条件，只做符合的那一支；做完后**回到主线**，继续往下执行。 | 新增 if / else 规则和题目。Step Through 跳过不执行的那一支时，界面会标出「这一支没有执行」。其中一道题专门练「if 之后的行总是会执行」。 |
| **Iteration 重复** | 循环里的代码一遍遍执行，每一遍都在更新变量。 | 已有循环内容。综合题第 ⑤ 步的「变量追踪表」一圈一行，学生能看到每一圈变量怎么变化。 |
| **拆解（decomposition）** | 大问题拆成小步骤，一步一步解决。 | 综合题的五步法：先手算，再列要记住的值，再写步骤，最后翻译成代码并检查。 |

**从简单到复杂：** 练习路径默认先做单知识点题，顺序是：顺序 → 变量 → 运算 → 输出 → 列表 → 循环 → 选择。之后才进入综合题。

---

## 2. 练习路径（Practice path）

### 2.1 学生看到什么

- 网站新增一个入口「Practice path」。原有的 10 分钟会话（13 题）**保持不变**。
- 进入后，**默认从第一道单知识点题开始**，学生不需要先做选择。
- 题目顶部有一个两段开关：**Basics｜Combined**（单知识点｜综合题）。
- 开关旁边是「**Choose problem ▾**」按钮。点开后弹出题目列表，选好一题就自动关上，平时不占空间。
  - 列表按知识点分组。
  - 每题显示一个状态：未开始 / 已完成。不显示百分比、星星、连胜或排名，因为规格禁止游戏化。
  - 综合题旁边标出它用到的知识点，比如「Loop + Selection」。
- 每题做完后显示「Next problem →」。学生也可以随时跳到列表里的任何一题，**不锁题**。

### 2.2 界面草图

```
┌ Practice path ─────────────────────────────── [Basics | Combined]  [Choose problem ▾] ┐
│                                                                                        │
│  （单知识点题：一行题目 + 起始代码 + Run + 期望输出）                                 │
│                                                                                        │
└────────────────────────────────────────────────────────────── [Next problem →] ────────┘

点开 Choose problem ▾ 之后：
┌──────────────────────────────┐
│ Sequence                     │
│   ✓ Put the lines in order   │
│ Variables                    │
│   ✓ Store a value            │
│   ○ Change a stored value    │
│ …                            │
│ Selection                    │
│   ○ Compare two values       │
│   ○ Run a line only if …     │
└──────────────────────────────┘
```

### 2.3 是否计入学习证据（建议）

- **单知识点题**：只记录「完成了哪一题」，不改变技能等级，也不算独立写代码的证据。这与规格 §7.6 一致：语法练习不等于独立编程。
- **综合题**：沿用工作台现有的证据规则，功能检查和概念检查分开，Hint 和 Next Step 照常记录。①②③ 是排序题，属于逻辑构建证据，不算独立写代码（同 §7.6）。

---

## 3. 新增内容：Selection 与 Sequence

### 3.1 新增 Python 规则（放进左侧 Python rules）

| 规则 | 符号写法 | ✓ Python | ✗ 不是 Python |
|---|---|---|---|
| Compare two values | `> < >= <= == !=` | `print(7 > 3)` → `True` | `7 =< 3`、`7 ≠ 3` |
| `=` stores, `==` compares | `←` 和 `=?` | `if guess == 4:` | `if guess = 4:`（SyntaxError） |
| Run lines only if … | `if 条件: ▸ 只在条件成立时执行` | `if chance > 50:` 加缩进的 `print("Take an umbrella")` | `if (chance > 50) {`、漏掉冒号 |
| Otherwise … | `else: ▸ 条件不成立时执行` | `else:` 加缩进的 `print("No umbrella")` | `else if`（Python 写 `elif`）、`else` 后面加条件 |
| Back to the main line | `if … ▸ 分支 ▸ 回到主线` | if 之后不缩进的行总会执行 | — |

### 3.2 新增单知识点题（已用真实 Python 验证）

| # | 知识点 | 学生看到的题目 | 起始代码 | 期望输出 | 起始代码现在的结果 |
|---|---|---|---|---|---|
| S0 | 顺序 | Put the two lines in the right order so the program prints 8. | `print(stars)`<br>`stars = 8` | `8` | NameError（先用后存） |
| C1 | 比较 | Replace `?` with a comparison so the program prints True because 12 is greater than 10. | `points = 12`<br>`print(points ? 10)` | `True` | SyntaxError |
| C2 | `=` 与 `==` | Fix the comparison so the program prints Correct. | `guess = 4`<br>`if guess = 4:`<br>`    print("Correct")` | `Correct` | SyntaxError（Python 提示 Maybe you meant '=='） |
| C3 | if | Add the missing first line so the message prints only when `chance` is above 50. | `chance = 80`<br>`# your line here`<br>`    print("Take an umbrella")` | `Take an umbrella` | IndentationError |
| C4 | else | Add two lines so the program prints No umbrella when the chance is 50 or less. | `chance = 20`<br>`if chance > 50:`<br>`    print("Take an umbrella")` | `No umbrella` | 什么都不输出 |
| C5 | 回到主线 | Fix the indentation so Have a nice day always prints. | `chance = 20`<br>`if chance > 50:`<br>`    print("Take an umbrella")`<br>`    print("Have a nice day")` | `Have a nice day` | 什么都不输出 |

C5 对应老师说的「选择不打破顺序」：if 只管缩进在它下面的行，之后回到主线。

加上已有草案 [single-concept-practice.md](single-concept-practice.md) 中的 13 题，单知识点题一共 **19 题**。

---

## 4. 综合题：五步法工作台

### 4.1 适用范围

- 只用于综合题，也就是至少结合两个知识点的题目。
- 单知识点题保持简单：一行题目、起始代码、Run。
- 已有的 9 道工作台题仍用现有工作台。批准后可以逐题加上五步内容。

### 4.2 右侧区域的新结构

右侧顶部原本是 Plan 区域。综合题把它换成五个步骤标签，左侧题目栏不变：

```
┌ Problem ─────────┐┌ ① Solve by hand │ ② What I remember │ ③ Steps in words │ ④ Translate │ ⑤ Check ┐
│ 题目              ││                                                                                    │
│ Problem Anatomy   ││  （当前步骤的内容）                                                                 │
│ Python rules      │├────────────────────────────────────────────────────────────────────────────────────┤
│                   ││  Code  main.py   （④ ⑤ 时是主区域；①②③ 时代码区仍可见，但不是重点）                │
│                   │├────────────────────────────────────────────────────────────────────────────────────┤
│                   ││  Output │ Step Through │ Hints                                                       │
└───────────────────┘└────────────────────────────────────────────────────────────────────────────────────┘
```

步骤标签只是引导，**不是强制向导**（规格 §5 明确说学习流程不是强制向导）。学生可以随时跳到 ④ 直接写代码，代码区始终可用。

### 4.3 每一步具体做什么（以老师的「最长连续递增段」为例）

题目（Python 版）：`numbers = [1, 2, 5, 3, 4, 6, 7, 2]`，打印最长的连续严格递增段有多长。答案是 4（3, 4, 6, 7）。

**① Solve by hand：我们提供完整的手算过程，学生把它排好顺序。**
- 卡片内容例如：「1→2 变大，当前长度 2」「5→3 变小，从 1 重新数」……
- 学生把卡片排成正确顺序。

**② What I remember：我们提供完整的变量卡片，学生排序。**
- 卡片例如：
  - `current_length`：当前这一段有多长，从 1 开始；
  - `best_length`：目前见过的最长段，从 1 开始。
- 排序依据是「先要知道什么」。

**③ Steps in words：我们提供完整的步骤句子，学生排序并选择缩进层级。**
- 句子例如：
  - Start both lengths at 1.
  - For each position from the second number:
    - If this number is bigger than the one before: add 1 to current length.
    - Otherwise: restart current length at 1.
    - If current length beats the best: update the best.
  - Print the best length.
- 缩进层级表示「属于循环」或「属于 if」，这一步让学生直接练 sequence、selection 和 iteration 的结构。

①②③ 共同的交互规则（沿用规格 §7.6 Code Arrange 的要求）：
- 可以拖拽，也可以用键盘的 Move up、Move down、Indent、Outdent；拖拽**不能**是唯一的操作方式。
- 允许排错，学生可以点「Check order」看反馈。不会自动吸附到正确位置，不会因为排错一次就公布答案。
- 反馈讲原因，比如「你还没检查方向，就先加长了 current length」，不只说对或错。

**④ Translate：把 ③ 的句子逐句翻译成 Python。**
- 左边是 ③ 排好的句子清单，右边是 Monaco 代码编辑器。
- 每写完一句，学生**自己勾选** ✓。这是老师强调的习惯：写完一句，勾掉一句。
- 「Sentence → code」小表：只显示**通用**写法，比如「对每个位置… → `for i in range(1, len(…)):`」。它来自 Python rules，不是这道题的答案。
- Hint 和 Next Step 照常可用，规则不变：Hint 不改代码；Next Step 一次一步，可以撤销。

**⑤ Check：变量追踪表 + 边界情况。**
- **追踪表**：基于 Step Through 的真实运行记录，按「一圈一行」显示每一圈的 i、numbers[i]、current_length、best_length。不会伪造数据。
- 老师的例子已用真实 Python 验证：
  - 如果漏写 `else: current_length = 1`，程序会打印 **6** 而不是 4；
  - 追踪表能直接看出「5→3 变小了，current_length 却没有重置」。
- **边界情况**：用作者预先写好的其他数据运行学生的代码，并显示每组数据的结果：

  | 数据 | 期望 | 说明 |
  |---|---|---|
  | `[5, 4, 3]` | 1 | 一直变小 |
  | `[7]` | 1 | 只有一个数 |
  | `[1, 2, 3, 4]` | 4 | 最长段在最后 |

**一个值得注意的发现（已验证）：** 漏掉 else 的错误代码在这三组边界数据上**全部能通过**，只有原题数据会暴露错误。所以第 ⑤ 步必须同时检查「原题数据的追踪表」和「边界数据」，只做其中一种不够。另一道综合题「找最大值」正好相反：如果最大值从 0 开始，原题数据能通过，全是负数的边界数据 `[-3, -8, -1]` 却会打印 0。

### 4.4 建议新增的综合题（循环 + 选择 + 变量）

| 题目 | 用到的知识点 | 期望输出（已验证） | 第 ⑤ 步的关键边界情况 |
|---|---|---|---|
| Count scores of 7 or more：`[4, 9, 7, 2, 8]` | 循环 + if + 计数 | `3` | 没有达标的分数 → 0；7 正好在边界上 |
| Find the tallest：`[152, 167, 149, 171, 160]` | 循环 + if + 更新 | `171` | 全是负数 → 起始值不能写 0 |
| Longest increasing run（老师的例题） | 循环 + if/else + 两个变量 | `4` | 原题数据暴露漏写 else 的错误 |

每一道都需要第二种情境的迁移题（规格 §6.4：换情境，不能只换数字），这会在内容阶段补齐。

---

## 5. 需要你决定的问题（我先给出建议）

1. **④ 的勾选**：由学生自己勾（建议，符合老师的习惯），还是由系统检测到代码后自动勾？
   - 建议：学生自己勾。系统只在学生点 Run 时轻提示「第 3 句还没勾」，不自动判定。
2. **边界数据怎么换进去（技术问题，影响题目写法）**：
   - 建议：综合题的数据放在题目给定的「Given data」行里，学生不改这一行。检查边界时，只替换这一行，然后在浏览器里重新运行。
   - 另一种方式是分析学生代码并替换数据，但容易出错，不建议。
3. **单知识点题数量**：先上线 19 题，还是先做一部分（比如 Sequence + Selection 的 6 题），测试后再补？
4. **英文还是中文界面**：网站现在全是英文。练习路径也用英文（建议，与 UQ 课程一致），还是增加中文说明？

---

## 6. 需要修改的规格条款（批准后执行，规格文字用英文）

| 条款 | 现在 | 改为 |
|---|---|---|
| §4.1 | Conditions and functions are future topics. | Add Topic 3: **Selection (if / else) with comparisons**, taught after loops. Functions remain a future topic. Add the guiding idea: sequence, selection, iteration and decomposition, simple → complex. |
| §4.2 | 四个产品界面 | Add a fifth surface, **Practice path**: an ordered list of single-concept problems, then combined problems; a Basics / Combined switch; a collapsible problem picker. No percentages, streaks or locks. |
| §4.5 | 最低内容清单 | Add: ≥ 19 single-concept problems (one per Python rule), ≥ 3 combined problems with selection, each with a different-context transfer counterpart. |
| §6.2 | 三个主题的技能 | Add a Selection topic. Proposed skill IDs: `compare_values`, `choose_branch`, `return_to_main_sequence`, `conditional_update_in_loop`. |
| §7.2 | 交互形式 | Add **Five-step combined workspace** as a presentation of Problem Workspace (not a new evidence form): ①②③ reuse Sequence / Code Arrange rules; ④ is the editor; ⑤ reuses trace replay and adds authored edge-case data. |
| §12.7 | 追踪回放 | Allow a per-iteration table view of the same real trace. The trace is still recorded from the actual run and never fabricated. |
| §12.8 / §13 | 只有 `fixed_script` 测试 | Add authored **edge-case datasets** that replace only the authored given-data line, and run in the same worker with the same limits. |
| §24 V0.2 | 列有 conditions | Remove conditions from the V0.2 candidates. Functions stay. |
| §22 | 测试 | Add fixtures: missing-else passes all edge cases but fails the main data; start-at-0 maximum fails all-negative data; Code Arrange keyboard path for ①②③. |

**不变的部分：**
- 原有 10 分钟会话；
- Hint 和 Next Step 的规则；
- 功能检查和概念检查分开；
- 不调用 LLM；
- 不做游戏化和仪表盘；
- 不做函数、while、字典等其他主题。

---

## 7. 实施顺序（批准后）

1. 更新规格并写 decision 0007。
2. 新增 5 条 selection 规则和 6 道题（S0、C1–C5）。
3. 实现练习路径：入口、默认第一题、Basics / Combined 开关、可收起的题目列表。
4. 加入单知识点题的内容和答案检查，并写测试。
5. 搭建五步法工作台：先做 ①②③ 排序，再做 ④ 勾选，最后做 ⑤ 追踪表和边界数据。
6. 加入 3 道综合题及其迁移题，并写浏览器测试。

每一步完成后都会运行类型检查、lint、内容验证、单元测试和浏览器测试。
