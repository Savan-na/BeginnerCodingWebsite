import type { SyntaxRulesInput } from "../schema/syntax-rules";

/**
 * Python Foundations rules for absolute beginners (decision 0006 refinement R6).
 * Scope: what Variables/Arithmetic, Loops and Selection need (decision 0007 adds order and choices). Examples use their own neutral context
 * (game scores, names, apples) and never reproduce a workspace task's solution.
 */
export const pythonSyntaxRules = {
  schemaVersion: 1,
  id: "python_foundations_syntax_rules",
  contentVersion: 2,
  rules: [
    {
      id: "run_order", topic: "Order", title: "Lines run top to bottom",
      idea: "Python runs one line at a time, from the top down. A name must be given a value before a later line uses it.",
      symbol: "① → ② → ③",
      python: "lives = 3\nprint(lives)",
      output: "3\n",
      notPython: [{ code: "print(lives)\nlives = 3", why: "The first line uses lives before it has a value. Python reports NameError." }],
    },
    {
      id: "store_value", topic: "Variables", title: "Store a value",
      idea: "The = sign puts the value on the right into the name on the left. Python needs no type word and no semicolon.",
      symbol: "name ← value",
      python: "score = 0\nlevel = 3",
      notPython: [
        { code: "int score = 0;", why: "C and Java style. Python has no type word and no ; at the end." },
        { code: "score == 0", why: "== compares two values. It does not store anything." },
        { code: "0 = score", why: "The name must be on the left." },
      ],
    },
    {
      id: "change_value", topic: "Variables", title: "Change a stored value",
      idea: "Python works out the right side first, using the old value, then stores the answer back under the name.",
      symbol: "score ← score + 5",
      python: "score = 10\nscore = score + 5\nprint(score)",
      output: "15\n",
      notPython: [{ code: "score + 5 = score", why: "Only a name can be on the left of =." }],
    },
    {
      id: "names", topic: "Names", title: "Choose a valid name",
      idea: "Use letters, digits and _. No spaces, and do not start with a digit. Capitals matter: Score and score are different names.",
      symbol: "letters_digits_underscore",
      python: "player_name = \"Ana\"\nround2 = 7",
      notPython: [
        { code: "player name = \"Ana\"", why: "A name cannot contain a space. Use _ instead." },
        { code: "2nd_round = 7", why: "A name cannot start with a digit." },
      ],
    },
    {
      id: "arithmetic", topic: "Numbers", title: "Do arithmetic",
      idea: "+ adds, - subtracts, * multiplies, / divides. / always gives a decimal answer.",
      symbol: "+  −  ×→*  ÷→/",
      python: "print(7 + 2)\nprint(7 - 2)\nprint(7 * 2)\nprint(7 / 2)",
      output: "9\n5\n14\n3.5\n",
      notPython: [
        { code: "7 x 2", why: "Python multiplies with *, not x." },
        { code: "7 ÷ 2", why: "Python divides with /." },
      ],
    },
    {
      id: "order", topic: "Numbers", title: "Order of calculation",
      idea: "* and / happen before + and -. Brackets ( ) go first.",
      symbol: "( ) → * / → + -",
      python: "print(2 + 3 * 4)\nprint((2 + 3) * 4)",
      output: "14\n20\n",
    },
    {
      id: "print", topic: "Output", title: "Show a value",
      idea: "print( ) shows what is inside the brackets. Without quotes, Python shows the value stored in a name. With quotes, it shows the text exactly.",
      symbol: "print(▢) → screen",
      python: "lives = 3\nprint(lives)\nprint(\"lives\")",
      output: "3\nlives\n",
      notPython: [
        { code: "print lives", why: "Old Python 2 style. Python 3 needs brackets." },
        { code: "console.log(lives)", why: "JavaScript. Python uses print( )." },
        { code: "System.out.println(lives);", why: "Java. Python uses print( )." },
      ],
    },
    {
      id: "text", topic: "Text", title: "Write text",
      idea: "Text goes inside quotes, either \" \" or ' '. Without quotes, Python treats the word as a name.",
      symbol: "\"text\"",
      python: "greeting = \"Good morning\"\nprint(greeting)",
      output: "Good morning\n",
      notPython: [{ code: "greeting = Good morning", why: "Without quotes Python looks for names called Good and morning." }],
    },
    {
      id: "lists", topic: "Lists", title: "Keep several values together",
      idea: "A list keeps values in order inside square brackets, separated by commas.",
      symbol: "[a, b, c]",
      python: "apples = [4, 9, 2]\nprint(apples)",
      output: "[4, 9, 2]\n",
      notPython: [{ code: "int apples[] = {4, 9, 2};", why: "C and Java style. Python lists use [ ] and need no type word." }],
    },
    {
      id: "list_tools", topic: "Lists", title: "Count, add up and pick items",
      idea: "len( ) counts the items. sum( ) adds up numbers. [0] picks the first item, because positions start at 0.",
      symbol: "len(▢) = count · sum(▢) = total · ▢[0] = first",
      python: "apples = [4, 9, 2]\nprint(len(apples))\nprint(sum(apples))\nprint(apples[0])",
      output: "3\n15\n4\n",
      notPython: [{ code: "apples[3]", why: "There is no position 3 in a list of 3 items (positions are 0, 1, 2). Python reports IndexError." }],
    },
    {
      id: "for_loop", topic: "Loops", title: "Repeat for each item",
      idea: "for … in … : repeats the indented lines once for every item. Each time, the name before in holds the current item.",
      symbol: "for ▢ in [ … ]:  ⟲",
      python: "for player in [\"Ana\", \"Ben\", \"Cy\"]:\n    print(\"Next turn\")",
      output: "Next turn\nNext turn\nNext turn\n",
      notPython: [
        { code: "for (int i = 0; i < 3; i++) {", why: "C and Java style. Python loops have no ( ), no { } and no ;." },
        { code: "for player in players", why: "Missing the colon : at the end of the line." },
      ],
    },
    {
      id: "indentation", topic: "Loops", title: "Indent the repeated lines",
      idea: "Lines indented under the colon belong to the loop and repeat. The first line back at the left edge runs once, after the loop.",
      symbol: "for …:\n    ⟲ repeated\n▸ once, after",
      python: "for player in [\"Ana\", \"Ben\"]:\n    print(\"Turn\")\nprint(\"Game over\")",
      output: "Turn\nTurn\nGame over\n",
      notPython: [{ code: "for player in [\"Ana\", \"Ben\"]:\nprint(\"Turn\")", why: "Nothing is indented under the colon. Python reports IndentationError." }],
    },
    {
      id: "range", topic: "Loops", title: "Count with range( )",
      idea: "range(n) gives 0, 1, 2 … up to n − 1. It stops before n.",
      symbol: "range(3) → 0, 1, 2",
      python: "for step in range(3):\n    print(step)",
      output: "0\n1\n2\n",
    },
    {
      id: "compare", topic: "Choices", title: "Compare two values",
      idea: "A comparison asks a question and answers True or False. > greater, < less, >= at least, <= at most, == equal, != not equal.",
      symbol: ">  <  ≥→>=  ≤→<=  =?→==  ≠→!=",
      python: "print(7 > 3)\nprint(7 == 3)\nprint(7 != 3)",
      output: "True\nFalse\nTrue\n",
      notPython: [
        { code: "7 ≠ 3", why: "Python writes not equal as !=." },
        { code: "7 =< 3", why: "Python writes at most as <=, with < first." },
      ],
    },
    {
      id: "equals_vs_assign", topic: "Choices", title: "= stores, == compares",
      idea: "One = puts a value into a name. Two == ask whether two values are equal.",
      symbol: "=  means ←      ==  means =?",
      python: "lives = 3\nprint(lives == 3)",
      output: "True\n",
      notPython: [{ code: "if lives = 3:", why: "A question needs ==. Python reports SyntaxError." }],
    },
    {
      id: "if_statement", topic: "Choices", title: "Run lines only if …",
      idea: "if checks a comparison. The indented lines under it run only when the answer is True.",
      symbol: "if ▢ ?\n    ✓ only when True",
      python: "lives = 0\nif lives < 1:\n    print(\"Try again\")",
      output: "Try again\n",
      notPython: [
        { code: "if (lives < 1) {", why: "C and Java style. Python needs no { } and ends the line with a colon." },
        { code: "if lives < 1", why: "Missing the colon : at the end of the line." },
      ],
    },
    {
      id: "else_clause", topic: "Choices", title: "Otherwise …",
      idea: "else: holds the lines that run when the if comparison is False. Exactly one of the two groups runs.",
      symbol: "if ▢ ?\n    ✓ True\nelse:\n    ✗ False",
      python: "lives = 2\nif lives < 1:\n    print(\"Try again\")\nelse:\n    print(\"Keep going\")",
      output: "Keep going\n",
      notPython: [{ code: "else lives >= 1:", why: "else takes no comparison. It is just else: with a colon." }],
    },
    {
      id: "back_to_main", topic: "Choices", title: "Back to the main line",
      idea: "After the if (or else) lines, Python returns to the main line. Lines back at the left edge always run, whatever the answer was.",
      symbol: "▸ if ▢ ?\n    ↘ branch\n▸ always runs",
      python: "lives = 2\nif lives < 1:\n    print(\"Try again\")\nprint(\"Score saved\")",
      output: "Score saved\n",
    },
    {
      id: "comments", topic: "Notes", title: "Write a note for people",
      idea: "Python ignores everything after # on a line. Use it to explain your code.",
      symbol: "# note",
      python: "# the player starts with 3 lives\nlives = 3",
    },
  ],
} satisfies SyntaxRulesInput;
