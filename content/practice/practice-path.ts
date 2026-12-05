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
  contentVersion: 3,
  basics: [
    { topic: "Sequence", problems: [
      { id: "basic_run_order", version: 1, ruleId: "run_order", title: "Put the lines in order",
        prompt: "Put the two lines in the right order so the program prints 8.",
        starter: "print(stars)\nstars = 8\n", expectedStdout: "8\n",
        pseudocode: "stars ← 8\nprint stars\n",
        requirements: [
          { id: "stores_stars", anyOf: [assign("stars = 8")], missing: "Keep the line that stores 8 in stars." },
          { id: "prints_stars", anyOf: [call("print(stars)")], missing: "Print the name stars, not the number itself." },
        ] },
    ] },
    { topic: "Variables", problems: [
      { id: "basic_store_value", version: 1, ruleId: "store_value", title: "Store a value",
        prompt: "Make the program print 1 by storing 1 under the name level. Write your line above the print line.",
        starter: "# your line here\nprint(level)\n", expectedStdout: "1\n",
        pseudocode: "level ← 1\nprint level\n",
        requirements: [
          { id: "stores_level", anyOf: [assign("level = 1")], missing: "Store 1 under the name level with one = sign." },
          { id: "prints_level", anyOf: [call("print(level)")], missing: "Keep print(level), so the stored value is shown." },
        ] },
      { id: "basic_change_value", version: 1, ruleId: "change_value", title: "Change a stored value",
        prompt: "The player finds 5 more coins. Add one line that increases coins by 5, using its current value. Do not type 25.",
        starter: "coins = 20\n# your line here\nprint(coins)\n", expectedStdout: "25\n",
        pseudocode: "coins ← 20\ncoins ← its current value, plus 5\nprint coins\n",
        requirements: [
          { id: "uses_current_value", anyOf: [assign("coins = coins + 5"), assign("coins = 5 + coins"), { type: "augmented_assignment", text: "coins += 5" }],
            missing: "Use the current value: coins = coins + 5 works out the new value from the old one. Typing 25 skips that." },
        ] },
      { id: "basic_valid_name", version: 1, ruleId: "names", title: "Choose a valid name",
        prompt: "Fix the name so the program runs and prints 90. Keep the words best and score.",
        starter: "best score = 90\nprint(best score)\n", expectedStdout: "90\n",
        pseudocode: "(one name made from best and score) ← 90\nprint that name\n",
        requirements: [
          { id: "joined_name", anyOf: [assign("best_score = 90"), assign("bestScore = 90")], missing: "Join the two words into one name, for example with _." },
          { id: "same_name_printed", anyOf: [call("print(best_score)"), call("print(bestScore)")], missing: "Print the stored name, spelled the same way." },
        ] },
    ] },
    { topic: "Numbers", problems: [
      { id: "basic_arithmetic", version: 1, ruleId: "arithmetic", title: "Do arithmetic",
        prompt: "Store the number of apples in all the boxes under the name apples. Use the two names, not the numbers.",
        starter: "boxes = 6\napples_per_box = 4\n# your line here\nprint(apples)\n", expectedStdout: "24\n",
        pseudocode: "boxes ← 6\napples_per_box ← 4\napples ← boxes × apples_per_box\nprint apples\n",
        requirements: [
          { id: "multiplies_names", anyOf: [assign("apples = boxes * apples_per_box"), assign("apples = apples_per_box * boxes")],
            missing: "Multiply the two names with *, so the answer follows the stored values." },
        ] },
      { id: "basic_order", version: 1, ruleId: "order", title: "Order of calculation",
        prompt: "Add brackets so the program prints 3.0. Do not change any numbers.",
        starter: "print(10 - 4 / 2)\n", expectedStdout: "3.0\n",
        pseudocode: "print the answer to:\n    10 − 4, worked out first\n    then divided by 2\n",
        requirements: [
          { id: "brackets_first", anyOf: [{ type: "parenthesized_expression", text: "(10 - 4)" }], missing: "Put brackets around the part Python should work out first." },
        ] },
    ] },
    { topic: "Output and text", problems: [
      { id: "basic_print", version: 1, ruleId: "print", title: "Show a value",
        prompt: "Change the print line so it shows the value stored in city, not the word city.",
        starter: "city = \"Brisbane\"\nprint(\"city\")\n", expectedStdout: "Brisbane\n",
        pseudocode: "city ← \"Brisbane\"\nprint the value stored in city\n",
        requirements: [
          { id: "prints_name", anyOf: [call("print(city)")], missing: "Print the name city without quotes, so Python shows its stored value." },
        ] },
      { id: "basic_text", version: 1, ruleId: "text", title: "Write text",
        prompt: "Fix the first line so the program prints Lions.",
        starter: "team = Lions\nprint(team)\n", expectedStdout: "Lions\n",
        pseudocode: "team ← the text Lions\nprint team\n",
        requirements: [
          { id: "quoted_text", anyOf: [assign("team = \"Lions\"")], missing: "Store the text with quotes: team = \"Lions\"." },
          { id: "prints_team", anyOf: [call("print(team)")], missing: "Keep print(team), so the stored text is shown." },
        ] },
    ] },
    { topic: "Lists", problems: [
      { id: "basic_list", version: 1, ruleId: "lists", title: "Keep several values together",
        prompt: "Store the three numbers 3, 5 and 2, in that order, in a list called days.",
        starter: "# your line here\nprint(days)\n", expectedStdout: "[3, 5, 2]\n",
        pseudocode: "days ← a list of 3, 5, 2\nprint days\n",
        requirements: [
          { id: "square_brackets", anyOf: [assign("days = [3, 5, 2]")], missing: "A list uses square brackets with commas: [3, 5, 2]." },
        ] },
      { id: "basic_pick_item", version: 1, ruleId: "list_tools", title: "Pick an item",
        prompt: "Change the number in the square brackets so the program prints red.",
        starter: "colours = [\"red\", \"green\", \"blue\"]\nprint(colours[1])\n", expectedStdout: "red\n",
        pseudocode: "colours ← a list of \"red\", \"green\", \"blue\"\nprint the first item in colours\n",
        requirements: [
          { id: "first_position", anyOf: [call("print(colours[0])")], missing: "Pick the item from the list. Positions start at 0." },
        ] },
    ] },
    { topic: "Loops", problems: [
      { id: "basic_for_loop", version: 1, ruleId: "for_loop", title: "Repeat for each item",
        prompt: "Write a loop that prints Hello once for each name in [\"Ana\", \"Ben\", \"Cy\", \"Dee\"].",
        starter: "", expectedStdout: "Hello\nHello\nHello\nHello\n",
        pseudocode: "names ← \"Ana\", \"Ben\", \"Cy\", \"Dee\"\nfor each name in names:\n    print \"Hello\"\n",
        requirements: [
          { id: "has_loop", anyOf: [{ type: "for_statement" }], missing: "Use a for loop, so one line repeats for every name." },
          { id: "print_in_loop", anyOf: [call("print(\"Hello\")", { inside: "for_statement", max: 1 })], missing: "Write print(\"Hello\") once, indented inside the loop." },
          { id: "no_copies", anyOf: [call("print(\"Hello\")", { max: 1 })], missing: "Write print(\"Hello\") only once. The loop does the repeating." },
        ] },
      { id: "basic_indentation", version: 1, ruleId: "indentation", title: "Indent the repeated lines",
        prompt: "Fix the indentation so the program prints tick three times and done once.",
        starter: "for n in [1, 2, 3]:\nprint(\"tick\")\nprint(\"done\")\n", expectedStdout: "tick\ntick\ntick\ndone\n",
        pseudocode: "for each n in 1, 2, 3:\n    print \"tick\"\nprint \"done\"\n",
        requirements: [
          { id: "tick_repeats", anyOf: [call("print(\"tick\")", { inside: "for_statement" })], missing: "Indent print(\"tick\") so it belongs to the loop." },
          { id: "done_once", anyOf: [call("print(\"done\")", { notInside: "for_statement" })], missing: "Keep print(\"done\") at the left edge, so it runs once after the loop." },
        ] },
      { id: "basic_range", version: 1, ruleId: "range", title: "Count with range( )",
        prompt: "Change only the number inside range( ) so the program prints 0 to 6, one number per line.",
        starter: "for i in range(5):\n    print(i)\n", expectedStdout: "0\n1\n2\n3\n4\n5\n6\n",
        pseudocode: "for each i from 0 up to 6:\n    print i\n",
        requirements: [
          { id: "range_stop", anyOf: [call("range(7)", { inside: "for_statement" })], missing: "range(n) stops before n. Choose the number one past 6." },
        ] },
    ] },
    { topic: "Choices", problems: [
      { id: "basic_compare", version: 1, ruleId: "compare", title: "Compare two values",
        prompt: "Replace ? with a comparison, so the program prints True because 12 is greater than 10.",
        starter: "points = 12\nprint(points ? 10)\n", expectedStdout: "True\n",
        pseudocode: "points ← 12\nprint whether points is greater than 10\n",
        requirements: [
          { id: "greater_than", anyOf: [call("print(points > 10)"), call("print(10 < points)")], missing: "Ask Python the question “is points greater than 10?” with >." },
        ] },
      { id: "basic_equals", version: 1, ruleId: "equals_vs_assign", title: "= stores, == compares",
        prompt: "Fix the comparison so the program prints Correct.",
        starter: "guess = 4\nif guess = 4:\n    print(\"Correct\")\n", expectedStdout: "Correct\n",
        pseudocode: "guess ← 4\nif guess is equal to 4:\n    print \"Correct\"\n",
        requirements: [
          { id: "double_equals", anyOf: [{ type: "comparison_operator", text: "guess == 4", inside: "if_statement" }, { type: "comparison_operator", text: "4 == guess", inside: "if_statement" }],
            missing: "The if line asks a question, so it needs ==." },
        ] },
      { id: "basic_if", version: 1, ruleId: "if_statement", title: "Run lines only if …",
        prompt: "Add the missing first line, so the message prints only when chance is above 50.",
        starter: "chance = 80\n# your line here\n    print(\"Take an umbrella\")\n", expectedStdout: "Take an umbrella\n",
        pseudocode: "chance ← 80\nif chance is above 50:\n    print \"Take an umbrella\"\n",
        requirements: [
          { id: "if_condition", anyOf: [{ type: "comparison_operator", text: "chance > 50", inside: "if_statement" }, { type: "comparison_operator", text: "50 < chance", inside: "if_statement" }],
            missing: "Start the line with if, then ask whether chance > 50, then a colon." },
          { id: "message_in_if", anyOf: [call("print(\"Take an umbrella\")", { inside: "if_statement" })], missing: "Keep the message indented under the if line." },
        ] },
      { id: "basic_else", version: 1, ruleId: "else_clause", title: "Otherwise …",
        prompt: "Add two lines so the program prints No umbrella when chance is 50 or less.",
        starter: "chance = 20\nif chance > 50:\n    print(\"Take an umbrella\")\n", expectedStdout: "No umbrella\n",
        pseudocode: "chance ← 20\nif chance is above 50:\n    print \"Take an umbrella\"\notherwise:\n    print \"No umbrella\"\n",
        requirements: [
          { id: "else_branch", anyOf: [call("print(\"No umbrella\")", { inside: "else_clause" })], missing: "Write else: under the if, then the message indented under else." },
        ] },
      { id: "basic_back_to_main", version: 1, ruleId: "back_to_main", title: "Back to the main line",
        prompt: "Fix the indentation so Have a nice day always prints, whatever the chance is.",
        starter: "chance = 20\nif chance > 50:\n    print(\"Take an umbrella\")\n    print(\"Have a nice day\")\n", expectedStdout: "Have a nice day\n",
        pseudocode: "chance ← 20\nif chance is above 50:\n    print \"Take an umbrella\"\nprint \"Have a nice day\"   (back on the main line)\n",
        requirements: [
          { id: "branch_kept", anyOf: [call("print(\"Take an umbrella\")", { inside: "if_statement" })], missing: "Keep the umbrella message inside the if." },
          { id: "main_line", anyOf: [call("print(\"Have a nice day\")", { notInside: "if_statement" })], missing: "Move Have a nice day back to the left edge, so it is on the main line." },
        ] },
    ] },
    { topic: "More loops", problems: [
      { id: "basic_while", version: 1, ruleId: "while_loop", title: "Count down with while",
        prompt: "Use a while loop to print 3, 2 and 1, one per line, before Liftoff.",
        starter: "count = 3\n# your while loop here\nprint(\"Liftoff\")\n", expectedStdout: "3\n2\n1\nLiftoff\n",
        pseudocode: "count ← 3\nwhile count is above 0:\n    print count\n    count ← count − 1\nprint \"Liftoff\"\n",
        requirements: [
          { id: "uses_while", anyOf: [{ type: "while_statement" }], missing: "Repeat with a while loop, not separate print lines." },
          { id: "prints_count", anyOf: [call("print(count)", { inside: "while_statement" })], missing: "Inside the while loop, print count, then make it smaller." },
        ] },
      { id: "basic_nested", version: 1, ruleId: "nested_loops", title: "Every pair",
        prompt: "Print every size with every colour: S red, S blue, M red, M blue. Use one loop inside another.",
        starter: "sizes = [\"S\", \"M\"]\ncolours = [\"red\", \"blue\"]\n# your loops here\n", expectedStdout: "S red\nS blue\nM red\nM blue\n",
        pseudocode: "sizes ← \"S\", \"M\"\ncolours ← \"red\", \"blue\"\nfor each size in sizes:\n    for each colour in colours:\n        print size and colour\n",
        requirements: [
          { id: "loop_in_loop", anyOf: [{ type: "for_statement", inside: "for_statement" }], missing: "Put the colours loop inside the sizes loop." },
        ] },
    ] },
    { topic: "Text tools", problems: [
      { id: "basic_upper", version: 1, ruleId: "string_methods", title: "Shout it",
        prompt: "Print the word in capital letters, using a text tool on word.",
        starter: "word = \"hello\"\nprint(word)\n", expectedStdout: "HELLO\n",
        pseudocode: "word ← \"hello\"\nprint word in capital letters\n",
        requirements: [
          { id: "uses_upper", anyOf: [{ type: "call", textIncludes: "word.upper()" }], missing: "Use the text tool word.upper() instead of typing the capitals." },
        ] },
      { id: "basic_slice", version: 1, ruleId: "slicing", title: "The first three letters",
        prompt: "Print only the first three letters of word, by taking a part of it.",
        starter: "word = \"planet\"\nprint(word)\n", expectedStdout: "pla\n",
        pseudocode: "word ← \"planet\"\nprint the first three letters of word\n",
        requirements: [
          { id: "uses_slice", anyOf: [{ type: "slice" }], missing: "Take part of word with [start:stop]." },
        ] },
      { id: "basic_f_string", version: 1, ruleId: "f_strings", title: "Fill in the text",
        prompt: "Print Kai is 8 by putting name and age into one f-string.",
        starter: "name = \"Kai\"\nage = 8\nprint(name, age)\n", expectedStdout: "Kai is 8\n",
        pseudocode: "name ← \"Kai\"\nage ← 8\nprint one piece of text: name, then \" is \", then age\n",
        requirements: [
          { id: "two_values", anyOf: [{ type: "interpolation", min: 2 }], missing: "Write one f\"...\" text with {name} and {age} inside it." },
        ] },
    ] },
    { topic: "Functions", problems: [
      { id: "basic_def", version: 1, ruleId: "def_function", title: "Make a function",
        prompt: "Define a function cheer that prints Hip hip hooray. The two calls at the bottom should then print it twice.",
        starter: "# define cheer here\n\ncheer()\ncheer()\n", expectedStdout: "Hip hip hooray\nHip hip hooray\n",
        pseudocode: "function cheer:\n    print \"Hip hip hooray\"\n\ncall cheer\ncall cheer\n",
        requirements: [
          { id: "defines_cheer", anyOf: [{ type: "function_definition", textIncludes: "defcheer()" }], missing: "Define the function with def cheer():" },
          { id: "calls_twice", anyOf: [call("cheer()", { notInside: "function_definition", min: 2 })], missing: "Keep the two cheer() calls on the main line." },
        ] },
      { id: "basic_parameters", version: 1, ruleId: "parameters", title: "Pass a value in",
        prompt: "Give greet a parameter called name, so it prints Hello, Zoe and then Hello, Max.",
        starter: "def greet():\n    print(\"Hello, friend\")\n\ngreet()\ngreet()\n", expectedStdout: "Hello, Zoe\nHello, Max\n",
        pseudocode: "function greet, given a name:\n    print \"Hello, \" followed by the name\n\ncall greet with \"Zoe\"\ncall greet with \"Max\"\n",
        requirements: [
          { id: "has_parameter", anyOf: [{ type: "identifier", text: "name", inside: "parameters" }], missing: "Write def greet(name): so the function takes a value." },
          { id: "calls_with_values", anyOf: [call("greet(\"Zoe\")")], missing: "Call greet(\"Zoe\") and greet(\"Max\")." },
        ] },
      { id: "basic_return", version: 1, ruleId: "return_value", title: "Send it back",
        prompt: "Make triple send its answer back with return, so the last line prints 16.",
        starter: "def triple(n):\n    print(n * 3)\n\nresult = triple(5)\nprint(result + 1)\n", expectedStdout: "16\n",
        pseudocode: "function triple, given n:\n    send back n × 3\n\nresult ← triple of 5\nprint result + 1\n",
        requirements: [
          { id: "returns", anyOf: [{ type: "return_statement", inside: "function_definition" }], missing: "Inside triple, write return n * 3 instead of print." },
          { id: "uses_result", anyOf: [call("print(result + 1)")], missing: "Keep print(result + 1) at the end." },
        ] },
    ] },
    { topic: "Collections", problems: [
      { id: "basic_dict", version: 1, ruleId: "dictionaries", title: "Look it up",
        prompt: "Print the capital of Japan by looking it up in capitals with its key.",
        starter: "capitals = {\"France\": \"Paris\", \"Japan\": \"Tokyo\"}\nprint(capitals)\n", expectedStdout: "Tokyo\n",
        pseudocode: "capitals ← France → \"Paris\", Japan → \"Tokyo\"\nprint the value for the key \"Japan\" in capitals\n",
        requirements: [
          { id: "looks_up", anyOf: [{ type: "subscript", text: "capitals[\"Japan\"]" }, { type: "call", textIncludes: "capitals.get(\"Japan\"" }], missing: "Look the value up with capitals[\"Japan\"]." },
        ] },
      { id: "basic_dict_loop", version: 1, ruleId: "dict_loop", title: "Every pair in a dictionary",
        prompt: "Print each item and its number on its own line, pens 4 then books 2, by looping through stock.",
        starter: "stock = {\"pens\": 4, \"books\": 2}\nprint(stock)\n", expectedStdout: "pens 4\nbooks 2\n",
        pseudocode: "stock ← pens → 4, books → 2\nfor each item and its number in stock:\n    print item and number\n",
        requirements: [
          { id: "loops_dict", anyOf: [{ type: "call", textIncludes: "stock.items()", inside: "for_statement" }, { type: "subscript", textIncludes: "stock[", inside: "for_statement" }], missing: "Go through the pairs with for item, number in stock.items():" },
        ] },
      { id: "basic_tuple", version: 1, ruleId: "tuples", title: "Unpack a pair",
        prompt: "Unpack size into width and height in one line, then print width * height.",
        starter: "size = (4, 3)\nprint(size)\n", expectedStdout: "12\n",
        pseudocode: "size ← the pair 4, 3\nwidth, height ← the two values in size\nprint width × height\n",
        requirements: [
          { id: "unpacks", anyOf: [{ type: "pattern_list", inside: "assignment" }], missing: "Unpack with width, height = size." },
          { id: "multiplies", anyOf: [{ type: "binary_operator", text: "width * height" }, { type: "binary_operator", text: "height * width" }], missing: "Print width * height." },
        ] },
      { id: "basic_set", version: 1, ruleId: "sets", title: "Count different names",
        prompt: "Print how many different visitors came, by turning the list into a set.",
        starter: "visitors = [\"Ana\", \"Ben\", \"Ana\", \"Cy\", \"Ben\"]\nprint(len(visitors))\n", expectedStdout: "3\n",
        pseudocode: "visitors ← \"Ana\", \"Ben\", \"Ana\", \"Cy\", \"Ben\"\nprint how many items there are in visitors turned into a set\n",
        requirements: [
          { id: "uses_set", anyOf: [{ type: "call", textIncludes: "set(visitors)" }], missing: "Remove the repeats with set(visitors), then count it with len." },
        ] },
    ] },
    { topic: "Programs", problems: [
      { id: "basic_try", version: 1, ruleId: "try_except", title: "Catch the error",
        prompt: "Put the lookup inside try, so the program prints Not found and then Done instead of stopping.",
        starter: "ages = {\"Leo\": 9}\nprint(ages[\"Max\"])\nprint(\"Done\")\n", expectedStdout: "Not found\nDone\n",
        pseudocode: "ages ← Leo → 9\nattempt this:\n    print the age for \"Max\"\nif the attempt fails:\n    print \"Not found\"\nprint \"Done\"\n",
        requirements: [
          { id: "uses_try", anyOf: [{ type: "subscript", text: "ages[\"Max\"]", inside: "try_statement" }], missing: "Put print(ages[\"Max\"]) inside try:." },
          { id: "catches", anyOf: [{ type: "except_clause" }], missing: "Add except KeyError: with print(\"Not found\") under it." },
        ] },
      { id: "basic_class", version: 1, ruleId: "classes", title: "Make an object",
        prompt: "Make a Cat called Tom, store it in pet, and print its name through the object.",
        starter: "class Cat:\n    def __init__(self, name):\n        self.name = name\n\n# make Tom, then print his name\n", expectedStdout: "Tom\n",
        pseudocode: "type Cat (given): each Cat keeps its own name\n\npet ← a new Cat called \"Tom\"\nprint the name kept in pet\n",
        requirements: [
          { id: "makes_object", anyOf: [{ type: "call", text: "Cat(\"Tom\")", notInside: "class_definition" }], missing: "Make the object with pet = Cat(\"Tom\")." },
          { id: "reads_attribute", anyOf: [{ type: "attribute", textIncludes: ".name", notInside: "class_definition" }], missing: "Print the name through the object: print(pet.name)." },
        ] },
      { id: "basic_import", version: 1, ruleId: "modules", title: "Borrow a tool",
        prompt: "Import the math module and print the square root of 49 with math.sqrt.",
        starter: "# import here\nprint(49)\n", expectedStdout: "7.0\n",
        pseudocode: "bring in the math module\nprint the square root of 49, using math\n",
        requirements: [
          { id: "imports_math", anyOf: [{ type: "import_statement", textIncludes: "math" }, { type: "import_from_statement", textIncludes: "math" }], missing: "Start with import math." },
          { id: "uses_sqrt", anyOf: [{ type: "call", textIncludes: "sqrt(49)" }], missing: "Use math.sqrt(49) instead of writing the answer." },
        ] },
    ] },
    { topic: "Notes", problems: [
      { id: "basic_comment", version: 1, ruleId: "comments", title: "Write a note",
        prompt: "Turn one line into a comment so the program prints only Ready and Go.",
        starter: "print(\"Ready\")\nprint(\"Set\")\nprint(\"Go\")\n", expectedStdout: "Ready\nGo\n",
        pseudocode: "print \"Ready\"\na note only, never run: print \"Set\"\nprint \"Go\"\n",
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
    { topic: "While loops", problems: [
      { id: "combined_weekly_savings_goal", title: "Weeks to reach a savings goal", href: "/problem/weekly-savings-goal", concepts: ["while", "Variables", "Arithmetic"] },
    ] },
    { topic: "Nested loops", problems: [
      { id: "combined_tshirt_options", title: "List every T-shirt option", href: "/problem/tshirt-options", concepts: ["Nested loops", "Lists", "Output"] },
    ] },
    { topic: "Text", problems: [
      { id: "combined_name_badge", title: "Make a name badge", href: "/problem/name-badge", concepts: ["String methods", "Slicing", "f-strings"] },
    ] },
    { topic: "Functions", problems: [
      { id: "combined_room_areas", title: "A function for room areas", href: "/problem/room-areas", concepts: ["Functions", "return", "Arithmetic"] },
    ] },
    { topic: "Dictionaries and tuples", problems: [
      { id: "combined_library_loans", title: "Update library loans", href: "/problem/library-loans", concepts: ["Dictionaries", "Tuples", "Loops"] },
    ] },
    { topic: "Errors", problems: [
      { id: "combined_double_entries", title: "Double the numbers safely", href: "/problem/double-entries", concepts: ["try / except", "Loops", "Lists"] },
    ] },
    { topic: "Classes", problems: [
      { id: "combined_bank_account", title: "A bank account class", href: "/problem/bank-account", concepts: ["Classes", "Methods", "Output"] },
    ] },
    { topic: "Modules", problems: [
      { id: "combined_garden_fence", title: "Fence a square garden", href: "/problem/garden-fence", concepts: ["import", "math", "Arithmetic"] },
    ] },
  ],
} satisfies PracticePathInput;
