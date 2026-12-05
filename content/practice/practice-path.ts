import type { PracticePathInput } from "../schema/practice";

/**
 * Practice path (decision 0007). Basics: one Python rule per problem, ordered simple → complex
 * (sequence, variables, numbers, output and text, lists, loops, choices, notes). Every starter,
 * expected output and reference answer was verified with real Python 3; references and
 * bypass fixtures live only in tests/fixtures/practice-references.ts, never in shipped content.
 */
const call = (text: string, extra: Record<string, unknown> = {}) => ({ type: "call", text, ...extra });
const assign = (text: string) => ({ type: "assignment", text });

export const practicePath = {
  schemaVersion: 1,
  id: "python_practice_path",
  contentVersion: 1,
  basics: [
    { topic: "Sequence", problems: [
      { id: "basic_run_order", version: 1, ruleId: "run_order", title: "Put the lines in order",
        prompt: "Put the two lines in the right order so the program prints 8.",
        starter: "print(stars)\nstars = 8\n", expectedStdout: "8\n",
        requirements: [
          { id: "stores_stars", anyOf: [assign("stars = 8")], missing: "Keep the line that stores 8 in stars." },
          { id: "prints_stars", anyOf: [call("print(stars)")], missing: "Print the name stars, not the number itself." },
        ] },
    ] },
    { topic: "Variables", problems: [
      { id: "basic_store_value", version: 1, ruleId: "store_value", title: "Store a value",
        prompt: "Make the program print 1 by storing 1 under the name level. Write your line above the print line.",
        starter: "# your line here\nprint(level)\n", expectedStdout: "1\n",
        requirements: [
          { id: "stores_level", anyOf: [assign("level = 1")], missing: "Store 1 under the name level with one = sign." },
          { id: "prints_level", anyOf: [call("print(level)")], missing: "Keep print(level), so the stored value is shown." },
        ] },
      { id: "basic_change_value", version: 1, ruleId: "change_value", title: "Change a stored value",
        prompt: "The player finds 5 more coins. Add one line that increases coins by 5, using its current value. Do not type 25.",
        starter: "coins = 20\n# your line here\nprint(coins)\n", expectedStdout: "25\n",
        requirements: [
          { id: "uses_current_value", anyOf: [assign("coins = coins + 5"), assign("coins = 5 + coins"), { type: "augmented_assignment", text: "coins += 5" }],
            missing: "Use the current value: coins = coins + 5 works out the new value from the old one. Typing 25 skips that." },
        ] },
      { id: "basic_valid_name", version: 1, ruleId: "names", title: "Choose a valid name",
        prompt: "Fix the name so the program runs and prints 90. Keep the words best and score.",
        starter: "best score = 90\nprint(best score)\n", expectedStdout: "90\n",
        requirements: [
          { id: "joined_name", anyOf: [assign("best_score = 90"), assign("bestScore = 90")], missing: "Join the two words into one name, for example with _." },
          { id: "same_name_printed", anyOf: [call("print(best_score)"), call("print(bestScore)")], missing: "Print the stored name, spelled the same way." },
        ] },
    ] },
    { topic: "Numbers", problems: [
      { id: "basic_arithmetic", version: 1, ruleId: "arithmetic", title: "Do arithmetic",
        prompt: "Store the number of apples in all the boxes under the name apples. Use the two names, not the numbers.",
        starter: "boxes = 6\napples_per_box = 4\n# your line here\nprint(apples)\n", expectedStdout: "24\n",
        requirements: [
          { id: "multiplies_names", anyOf: [assign("apples = boxes * apples_per_box"), assign("apples = apples_per_box * boxes")],
            missing: "Multiply the two names with *, so the answer follows the stored values." },
        ] },
      { id: "basic_order", version: 1, ruleId: "order", title: "Order of calculation",
        prompt: "Add brackets so the program prints 3.0. Do not change any numbers.",
        starter: "print(10 - 4 / 2)\n", expectedStdout: "3.0\n",
        requirements: [
          { id: "brackets_first", anyOf: [{ type: "parenthesized_expression", text: "(10 - 4)" }], missing: "Put brackets around the part Python should work out first." },
        ] },
    ] },
    { topic: "Output and text", problems: [
      { id: "basic_print", version: 1, ruleId: "print", title: "Show a value",
        prompt: "Change the print line so it shows the value stored in city, not the word city.",
        starter: "city = \"Brisbane\"\nprint(\"city\")\n", expectedStdout: "Brisbane\n",
        requirements: [
          { id: "prints_name", anyOf: [call("print(city)")], missing: "Print the name city without quotes, so Python shows its stored value." },
        ] },
      { id: "basic_text", version: 1, ruleId: "text", title: "Write text",
        prompt: "Fix the first line so the program prints Lions.",
        starter: "team = Lions\nprint(team)\n", expectedStdout: "Lions\n",
        requirements: [
          { id: "quoted_text", anyOf: [assign("team = \"Lions\"")], missing: "Store the text with quotes: team = \"Lions\"." },
          { id: "prints_team", anyOf: [call("print(team)")], missing: "Keep print(team), so the stored text is shown." },
        ] },
    ] },
    { topic: "Lists", problems: [
      { id: "basic_list", version: 1, ruleId: "lists", title: "Keep several values together",
        prompt: "Store the three numbers 3, 5 and 2, in that order, in a list called days.",
        starter: "# your line here\nprint(days)\n", expectedStdout: "[3, 5, 2]\n",
        requirements: [
          { id: "square_brackets", anyOf: [assign("days = [3, 5, 2]")], missing: "A list uses square brackets with commas: [3, 5, 2]." },
        ] },
      { id: "basic_pick_item", version: 1, ruleId: "list_tools", title: "Pick an item",
        prompt: "Change the number in the square brackets so the program prints red.",
        starter: "colours = [\"red\", \"green\", \"blue\"]\nprint(colours[1])\n", expectedStdout: "red\n",
        requirements: [
          { id: "first_position", anyOf: [call("print(colours[0])")], missing: "Pick the item from the list. Positions start at 0." },
        ] },
    ] },
    { topic: "Loops", problems: [
      { id: "basic_for_loop", version: 1, ruleId: "for_loop", title: "Repeat for each item",
        prompt: "Write a loop that prints Hello once for each name in [\"Ana\", \"Ben\", \"Cy\", \"Dee\"].",
        starter: "", expectedStdout: "Hello\nHello\nHello\nHello\n",
        requirements: [
          { id: "has_loop", anyOf: [{ type: "for_statement" }], missing: "Use a for loop, so one line repeats for every name." },
          { id: "print_in_loop", anyOf: [call("print(\"Hello\")", { inside: "for_statement", max: 1 })], missing: "Write print(\"Hello\") once, indented inside the loop." },
          { id: "no_copies", anyOf: [call("print(\"Hello\")", { max: 1 })], missing: "Write print(\"Hello\") only once. The loop does the repeating." },
        ] },
      { id: "basic_indentation", version: 1, ruleId: "indentation", title: "Indent the repeated lines",
        prompt: "Fix the indentation so the program prints tick three times and done once.",
        starter: "for n in [1, 2, 3]:\nprint(\"tick\")\nprint(\"done\")\n", expectedStdout: "tick\ntick\ntick\ndone\n",
        requirements: [
          { id: "tick_repeats", anyOf: [call("print(\"tick\")", { inside: "for_statement" })], missing: "Indent print(\"tick\") so it belongs to the loop." },
          { id: "done_once", anyOf: [call("print(\"done\")", { notInside: "for_statement" })], missing: "Keep print(\"done\") at the left edge, so it runs once after the loop." },
        ] },
      { id: "basic_range", version: 1, ruleId: "range", title: "Count with range( )",
        prompt: "Change only the number inside range( ) so the program prints 0 to 6, one number per line.",
        starter: "for i in range(5):\n    print(i)\n", expectedStdout: "0\n1\n2\n3\n4\n5\n6\n",
        requirements: [
          { id: "range_stop", anyOf: [call("range(7)", { inside: "for_statement" })], missing: "range(n) stops before n. Choose the number one past 6." },
        ] },
    ] },
    { topic: "Choices", problems: [
      { id: "basic_compare", version: 1, ruleId: "compare", title: "Compare two values",
        prompt: "Replace ? with a comparison, so the program prints True because 12 is greater than 10.",
        starter: "points = 12\nprint(points ? 10)\n", expectedStdout: "True\n",
        requirements: [
          { id: "greater_than", anyOf: [call("print(points > 10)"), call("print(10 < points)")], missing: "Ask Python the question “is points greater than 10?” with >." },
        ] },
      { id: "basic_equals", version: 1, ruleId: "equals_vs_assign", title: "= stores, == compares",
        prompt: "Fix the comparison so the program prints Correct.",
        starter: "guess = 4\nif guess = 4:\n    print(\"Correct\")\n", expectedStdout: "Correct\n",
        requirements: [
          { id: "double_equals", anyOf: [{ type: "comparison_operator", text: "guess == 4", inside: "if_statement" }, { type: "comparison_operator", text: "4 == guess", inside: "if_statement" }],
            missing: "The if line asks a question, so it needs ==." },
        ] },
      { id: "basic_if", version: 1, ruleId: "if_statement", title: "Run lines only if …",
        prompt: "Add the missing first line, so the message prints only when chance is above 50.",
        starter: "chance = 80\n# your line here\n    print(\"Take an umbrella\")\n", expectedStdout: "Take an umbrella\n",
        requirements: [
          { id: "if_condition", anyOf: [{ type: "comparison_operator", text: "chance > 50", inside: "if_statement" }, { type: "comparison_operator", text: "50 < chance", inside: "if_statement" }],
            missing: "Start the line with if, then ask whether chance > 50, then a colon." },
          { id: "message_in_if", anyOf: [call("print(\"Take an umbrella\")", { inside: "if_statement" })], missing: "Keep the message indented under the if line." },
        ] },
      { id: "basic_else", version: 1, ruleId: "else_clause", title: "Otherwise …",
        prompt: "Add two lines so the program prints No umbrella when chance is 50 or less.",
        starter: "chance = 20\nif chance > 50:\n    print(\"Take an umbrella\")\n", expectedStdout: "No umbrella\n",
        requirements: [
          { id: "else_branch", anyOf: [call("print(\"No umbrella\")", { inside: "else_clause" })], missing: "Write else: under the if, then the message indented under else." },
        ] },
      { id: "basic_back_to_main", version: 1, ruleId: "back_to_main", title: "Back to the main line",
        prompt: "Fix the indentation so Have a nice day always prints, whatever the chance is.",
        starter: "chance = 20\nif chance > 50:\n    print(\"Take an umbrella\")\n    print(\"Have a nice day\")\n", expectedStdout: "Have a nice day\n",
        requirements: [
          { id: "branch_kept", anyOf: [call("print(\"Take an umbrella\")", { inside: "if_statement" })], missing: "Keep the umbrella message inside the if." },
          { id: "main_line", anyOf: [call("print(\"Have a nice day\")", { notInside: "if_statement" })], missing: "Move Have a nice day back to the left edge, so it is on the main line." },
        ] },
    ] },
    { topic: "Notes", problems: [
      { id: "basic_comment", version: 1, ruleId: "comments", title: "Write a note",
        prompt: "Turn one line into a comment so the program prints only Ready and Go.",
        starter: "print(\"Ready\")\nprint(\"Set\")\nprint(\"Go\")\n", expectedStdout: "Ready\nGo\n",
        requirements: [
          { id: "commented_out", anyOf: [{ type: "comment", textIncludes: "print(\"Set\")" }], missing: "Put # at the start of the Set line, instead of deleting it." },
        ] },
    ] },
  ],
  combined: [
    { topic: "Variables and arithmetic", problems: [
      { id: "combined_add_two_numbers", title: "Add two numbers and keep the result", href: "/problem/add-two-numbers", concepts: ["Variables", "Arithmetic", "Output"] },
      { id: "combined_shopping_subtotal", title: "Calculate a shopping subtotal", href: "/problem/shopping-subtotal", concepts: ["Variables", "Arithmetic", "Output"] },
      { id: "combined_travel_distance", title: "Calculate a travelled distance", href: "/problem/travel-distance", concepts: ["Variables", "Arithmetic", "Output"] },
      { id: "combined_average_marks", title: "Average student marks", href: "/problem/average-marks-builtin", concepts: ["Lists", "Arithmetic", "Variables"] },
      { id: "combined_average_temperatures", title: "Average temperature readings", href: "/problem/average-temperatures-builtin", concepts: ["Lists", "Arithmetic", "Variables"] },
    ] },
    { topic: "Loops", problems: [
      { id: "combined_temperature_iteration", title: "Process temperature readings", href: "/problem/temperature-iteration", concepts: ["Loops", "Lists", "Output"] },
      { id: "combined_student_marks_total", title: "Total student marks", href: "/problem/student-marks-total", concepts: ["Loops", "Variables", "Arithmetic"] },
      { id: "combined_cafe_sales_total", title: "Total café daily sales", href: "/problem/cafe-sales-total", concepts: ["Loops", "Variables", "Arithmetic"] },
      { id: "combined_collection_boundary", title: "Repair the collection boundary", href: "/problem/collection-boundary-repair", concepts: ["Loops", "Lists", "range( )"] },
    ] },
  ],
} satisfies PracticePathInput;
