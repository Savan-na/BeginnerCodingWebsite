# 单知识点练习题：每个编程规则一题

状态：**内容草案，等待产品负责人决定是否加入网站**。目前只写在文档里，没有放进网站。
对应网站工作台 Help 中「Python rules」的 13 条规则（[content/python/syntax-rules.ts](../../content/python/syntax-rules.ts)），一条规则配一道题。

## 设计原则

- **一题只练一个知识点。** 题目都给出起始代码（starter），学生只需要写或改一行，其余部分已经写好。比如练「存储一个值」时，`print` 已经写好，学生不需要同时学两件事。
- **题目情境和 Python rules 里的例子不同，也和现有的 9 道工作台题不同。** 这样不会泄露任何现有题目的答案。
- **每题的参考答案、期望输出和起始代码的错误表现，都已用真实 Python 3 运行验证。**
- 学生看到的界面文字用英文（与网站一致）；下表中的「检查什么」「常见错误」供作者和老师参考。

## 13 道题

| # | 规则 | 学生看到的题目 | 起始代码 | 期望输出 | 检查什么 | 常见错误 |
|---|---|---|---|---|---|---|
| 1 | Store a value | Make the program print 1 by storing 1 under the name `level`. | `# your line here`<br>`print(level)` | `1` | 用 `=` 把值存进名字 | `int level = 1;`、`level == 1`、`1 = level` |
| 2 | Change a stored value | The player finds 5 more coins. Add one line that increases `coins` by 5 using its current value. Do not type 25. | `coins = 20`<br>`# your line here`<br>`print(coins)` | `25` | 右边用到旧值：`coins = coins + 5` | `coins + 5`（没有存回去）、直接写 `coins = 25` |
| 3 | Choose a valid name | Fix the name so the program runs and prints 90. Keep the words *best* and *score*. | `best score = 90`<br>`print(best score)` | `90` | 名字不能有空格，用 `_` 连接 | 只改一处，两处名字不一致（NameError） |
| 4 | Do arithmetic | Store the number of apples in all the boxes under the name `apples`. | `boxes = 6`<br>`apples_per_box = 4`<br>`# your line here`<br>`print(apples)` | `24` | 用 `*` 做乘法 | `boxes x apples_per_box`、`boxes * 4`（写死数字） |
| 5 | Order of calculation | Add brackets so the program prints 3.0. Do not change any numbers. | `print(10 - 4 / 2)`（现在输出 `8.0`） | `3.0` | 括号先算；`/` 的结果是小数 | 括号加在 `4 / 2` 外面（仍是 8.0） |
| 6 | Show a value | Change the print line so it shows the value stored in `city`, not the word *city*. | `city = "Brisbane"`<br>`print("city")`（现在输出 `city`） | `Brisbane` | 有引号是文字本身，没引号是变量里的值 | `print(Brisbane)`（NameError） |
| 7 | Write text | Fix the first line so the program prints Lions. | `team = Lions`<br>`print(team)`（现在 NameError） | `Lions` | 文字要放在引号里 | `print("Lions")`（绕过了变量，没练到目标） |
| 8 | Keep several values together | Store the three numbers 3, 5 and 2, in that order, in a list called `days`. | `# your line here`<br>`print(days)` | `[3, 5, 2]` | 方括号 + 逗号 | `days = 3, 5, 2`（输出 `(3, 5, 2)`）、`{3, 5, 2}` |
| 9 | Pick an item | Change the number in the square brackets so the program prints red. | `colours = ["red", "green", "blue"]`<br>`print(colours[1])`（现在输出 `green`） | `red` | 位置从 0 开始数 | `colours[1]` 以为是第一个 |
| 10 | Repeat for each item | Write a loop that prints Hello once for each name in `["Ana", "Ben", "Cy", "Dee"]`. | （空白） | `Hello` ×4，每行一个 | `for … in …:` 和冒号 | 漏掉冒号、写成 `for (i = 0; …)`、复制粘贴 4 次 `print` |
| 11 | Indent the repeated lines | Fix the indentation so the program prints tick three times and done once. | `for n in [1, 2, 3]:`<br>`print("tick")`<br>`print("done")`（现在 IndentationError） | `tick` ×3，然后 `done` | 缩进决定哪些行属于循环 | 把 `print("done")` 也缩进（done 出现 3 次） |
| 12 | Count with range( ) | Change only the number inside `range( )` so the program prints 0 to 6, one number per line. | `for i in range(5):`<br>`    print(i)`（现在输出 0–4） | `0` 到 `6` | `range(n)` 到 n−1 为止 | `range(6)`（只到 5） |
| 13 | Write a note | Turn one line into a comment so the program prints only Ready and Go. | `print("Ready")`<br>`print("Set")`<br>`print("Go")` | `Ready`<br>`Go` | `#` 后面的内容 Python 不执行 | 删掉这一行（可以运行，但没有练到注释） |

参考答案（作者用，不给学生看）：
1 `level = 1` · 2 `coins = coins + 5` · 3 `best_score`（两处都改） · 4 `apples = boxes * apples_per_box` · 5 `print((10 - 4) / 2)` · 6 `print(city)` · 7 `team = "Lions"` · 8 `days = [3, 5, 2]` · 9 `colours[0]` · 10 `for name in [...]:` 加缩进的 `print("Hello")` · 11 缩进第二行 · 12 `range(7)` · 13 `# print("Set")`

## 关于「所有类别」

V0.1 规格只包含「变量与算术」和「循环」（规格 §4.3 把条件判断、函数等列为以后的主题）。上面 13 题覆盖了这个范围内的全部规则类别。

以后可以扩展的类别（目前**不在范围内**，未出题）：
- `if / else`
- 比较运算 `== != < >`
- `while` 循环
- `input()`
- 字符串操作
- 字典
- 函数 `def`

如果你决定扩展课程范围，需要先修改规格，然后我可以按同样的格式为每一类出题。

## 如果要放进网站，需要你决定

1. **形式**：
   - 做成新的会话微练习：一行代码，Run，看输出。（推荐）
   - 或者做成「Python rules」规则卡片下面的「试一试」。
2. **是否计入学习证据**：这些是语法练习，按规格 §7.6 不等于独立写代码的证据。我建议只记录完成情况，不影响技能等级。
3. **规格影响**：规格冻结了当前的内容清单（20 个微练习、9 个工作台），加入新题需要更新内容清单和验证规则。
