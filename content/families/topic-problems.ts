import type { TemplateDefinition } from "./template-workspaces";

/**
 * Combined problems for the broader topics of decision 0008, one per topic, authored as statement
 * templates (content/families/template-workspaces.ts). Values are fixed and given in the prompt;
 * every name the learner might choose is listed in `names`.
 */
const common = "No input(), extra output or unlisted imports. Choose your own names; each Run starts fresh.";

const nestedLoops: TemplateDefinition = {
  id: "tshirt_options", title: "List every T-shirt option", topicId: "loops", patternId: "nested_repetition", contextId: "tshirt_shop",
  primarySkillId: "construct_nested_loop", secondarySkillIds: ["collection_iteration", "construct_loop", "trace_iterations", "print_result"],
  prompt: "A shop sells T-shirts in the sizes S and M, each in the colours red and blue. For every size, go through every colour and print the size and colour together, one option per line.",
  phrases: [["the sizes S and M", ["sizes"]], ["the colours red and blue", ["colours"]], ["For every size", ["outer"]], ["go through every colour", ["inner"]], ["print the size and colour together", ["show"]]],
  stdout: "S red\nS blue\nM red\nM blue\n",
  description: `Store the sizes ["S", "M"] and the colours ["red", "blue"] in two lists. Use a for loop over the sizes, and inside its body a second for loop over the colours; inside the inner loop print the current size and colour. Expected output: "S red\\nS blue\\nM red\\nM blue\\n". Printing the four lines directly does not practise nested loops. ${common}`,
  anatomy: {
    input: ["Sizes: S and M.", "Colours: red and blue."],
    process: ["Repeat for each size.", "Inside that, repeat for each colour.", "Inside both, print the pair."],
    output: ["Exactly four lines: S red, S blue, M red, M blue."],
    constraints: ["The inner loop runs completely, once for every repetition of the outer loop.", "Use two loops, one inside the other. Four printed lines alone do not practise this idea."],
  },
  hints: [
    "A loop can sit inside another loop's body. The inner loop then runs from start to finish once for every repetition of the outer loop. For neutral data: for a in [1, 2]: then for b in [7, 8]: print(a, b) prints four pairs.",
    "Two lists stay the same: the sizes and the colours. Two names change as the loops run: the current size and the current colour. Which changes faster?",
    "The outer loop picks one size. While that size stays the same, the inner loop goes through every colour. Only then does the outer loop move on to the next size.",
    "Plan the two lists once, an outer repeated part, an inner repeated part indented one level further, and the print inside the inner part. print(a, b) puts one space between its values.",
  ],
  names: { vars: ["sizes", "colours", "size", "colour"] }, values: [2, 2],
  steps: [
    { role: "sizes", goal: "Store the sizes in a list", why: "The outer loop needs the sizes to go through.", short: "Sizes list", flow: "input", pseudo: "sizes ← S, M", code: ['sizes = ["S", "M"]'] },
    { role: "colours", goal: "Store the colours in a list", why: "The inner loop needs the colours to go through.", short: "Colours list", flow: "input", pseudo: "colours ← red, blue", code: ['colours = ["red", "blue"]'] },
    { role: "outer", goal: "Repeat for each size", why: "Every size needs its own set of options, so one repetition per size.", short: "For each size", flow: "process", pseudo: "for each size in sizes:", code: ["for size in sizes:"], insert: "for size in sizes:\n    pass", after: ["sizes"] },
    { role: "inner", goal: "Inside it, repeat for each colour", why: "For one size, every colour gives an option, so the colour loop runs inside the size loop.", short: "For each colour", flow: "process", pseudo: "for each colour in colours:", indent: 1, code: ["for colour in colours:"], insert: "for colour in colours:\n    pass", parent: "outer", after: ["colours"] },
    { role: "show", goal: "Print the size and colour", why: "Inside both loops one size and one colour are current, which is exactly one option.", short: "Print the pair", flow: "output", pseudo: "print size and colour", indent: 2, code: ["print(size, colour)", 'print(size + " " + colour)', 'print(f"{size} {colour}")'], parent: "inner" },
  ],
  objective: "An inner for loop over the colours sits inside an outer for loop over the sizes, and prints the current pair.",
  pass: "The colour loop runs inside the size loop and prints each current size and colour, so every option comes from the nested loops.",
  fail: "Not yet: a colour loop inside a size loop that prints the current size and colour is not all demonstrated.",
  summary: "Two lists; for each size, for each colour, print the pair.",
  actions: { calculation: "inner", storage: "sizes", output: "show" },
};

const stringMethods: TemplateDefinition = {
  id: "name_badge", title: "Make a name badge", topicId: "python_foundations", patternId: "text_transformation", contextId: "event_badges",
  primarySkillId: "use_string_methods", secondarySkillIds: ["create_assignment", "store_calculated_result", "print_result"],
  prompt: 'A sign-up form saved the name "  ada lovelace  " with extra spaces. Remove the spaces at both ends, make the name upper case, and print the badge greeting HELLO, ADA LOVELACE! Then print the first three letters of the tidied name as a short code.',
  phrases: [['"  ada lovelace  "', ["raw"]], ["Remove the spaces at both ends", ["clean"]], ["make the name upper case", ["upper"]], ["print the badge greeting", ["greet"]], ["the first three letters", ["code"]]],
  stdout: "HELLO, ADA LOVELACE!\nada\n",
  description: `Store the text "  ada lovelace  ". Use strip() to remove the spaces at both ends and store the result; use upper() on that and store the badge text. Print HELLO, followed by the badge and ! (an f-string or + both work), then print the first three letters of the tidied name with a slice. Expected output: "HELLO, ADA LOVELACE!\\nada\\n". ${common}`,
  anatomy: {
    input: ['Saved name: "  ada lovelace  " (two spaces at each end).'],
    process: ["Remove the spaces at both ends and keep the tidy name.", "Make an upper-case copy for the badge.", "Take the first three letters of the tidy name."],
    output: ["HELLO, ADA LOVELACE!", "ada"],
    constraints: ["String methods return a new string; the original text does not change.", "Use strip, upper and a slice. Printing the two lines as fixed text does not practise this idea."],
  },
  hints: [
    'A string method is called with a dot: text.strip() removes spaces at both ends, text.upper() gives an upper-case copy. text[:3] slices the first three characters. f"Hi {name}" puts a value inside text. For neutral data: " ok ".strip() is "ok".',
    "Three pieces of text matter: the saved text, the tidy name, and the upper-case badge. Methods do not change a string, so each result needs its own name.",
    "Tidy first, because the spaces would otherwise stay in the badge and in the short code. The upper-case badge and the short code both start from the tidy name.",
    "Plan one stored text, two stored results of methods, then two prints. Remember the ! at the end of the greeting.",
  ],
  names: { vars: ["raw", "name", "badge"] }, values: [3],
  steps: [
    { role: "raw", goal: "Store the saved text", why: "The methods need the saved text to work on.", short: "Saved text", flow: "input", pseudo: "raw ← the saved name", code: ['raw = "  ada lovelace  "'] },
    { role: "clean", goal: "Remove the spaces and keep the tidy name", why: "strip returns a new string without the spaces at both ends; it must be stored to be used again.", short: "strip()", flow: "store", pseudo: "name ← raw without spaces at both ends", code: ["name = raw.strip()"], after: ["raw"] },
    { role: "upper", goal: "Keep an upper-case copy for the badge", why: "upper returns an upper-case copy; the tidy name itself stays as it is for the short code.", short: "upper()", flow: "store", pseudo: "badge ← name in upper case", code: ["badge = name.upper()"], after: ["clean"] },
    { role: "greet", goal: "Print the badge greeting", why: "The greeting joins fixed text and the badge, so the badge value appears inside the message.", short: "Print greeting", flow: "output", pseudo: "print HELLO, badge!", code: ['print(f"HELLO, {badge}!")', 'print("HELLO, " + badge + "!")'], after: ["upper"] },
    { role: "code", goal: "Print the first three letters", why: "A slice takes part of a string by position; [:3] means from the start up to, but not including, position 3.", short: "Slice [:3]", flow: "output", pseudo: "print the first three letters of name", code: ["print(name[:3])", "print(name[0:3])"], after: ["greet"] },
  ],
  objective: "strip and upper results are stored under their own names, the greeting is built from the badge, and a slice of the tidy name is printed.",
  pass: "The tidy name comes from strip, the badge from upper, the greeting uses the badge, and the short code is a slice of the tidy name.",
  fail: "Not yet: storing strip and upper results, building the greeting from the badge, and printing a slice is not all demonstrated.",
  summary: "Tidy the saved name, make an upper-case badge, print the greeting and the first three letters.",
  actions: { calculation: "clean", storage: "upper", output: "greet" },
};

const functions: TemplateDefinition = {
  id: "room_areas", title: "A function for room areas", topicId: "python_foundations", patternId: "reusable_calculation", contextId: "room_planning",
  primarySkillId: "define_call_function", secondarySkillIds: ["store_calculated_result", "python_predict_execution", "print_result"],
  prompt: "Write a function that takes a room's width and length and returns its area. Use it twice: print the area of a 4 by 3 kitchen, then of a 5 by 2 bedroom.",
  phrases: [["Write a function", ["define"]], ["returns its area", ["give"]], ["a 4 by 3 kitchen", ["kitchen"]], ["a 5 by 2 bedroom", ["bedroom"]]],
  stdout: "12\n10\n",
  description: `Define a function with two parameters, the width and the length, that returns their product. After the function, print the result of calling it with 4 and 3, then with 5 and 2. Expected output: "12\\n10\\n". Printing 12 and 10 directly, or multiplying outside a function, does not practise functions. ${common}`,
  anatomy: {
    input: ["Kitchen: 4 by 3.", "Bedroom: 5 by 2."],
    process: ["Define the calculation once, with width and length as parameters.", "Return the area from the function.", "Call the function once for each room."],
    output: ["12, then 10, each on its own line."],
    constraints: ["The function body runs only when the function is called.", "Calculate inside the function and call it twice. Printed numbers do not practise this idea."],
  },
  hints: [
    "def name(a, b): starts a function; its indented body runs only when it is called, as name(3, 4). return sends a value back to where it was called. For neutral data: def double(n): return n * 2, then print(double(5)) prints 10.",
    "Inside the function, the parameters stand for whatever values a call passes. Outside, each call passes one room's two numbers.",
    "Define first: Python must have run the def before a call can use it. The return gives back the area; the print outside shows it.",
    "Plan a function header with two parameters, one indented return, and two prints after the function, each calling it once.",
  ],
  names: { vars: ["area", "width", "length"] }, values: [4, 3, 5, 2],
  steps: [
    { role: "define", goal: "Define a function with width and length", why: "One named calculation can then be reused for every room.", short: "def area", flow: "process", pseudo: "function area(width, length):", code: ["def area(width, length):"], insert: "def area(width, length):\n    pass" },
    { role: "give", goal: "Return the width times the length", why: "return sends the result back to the call; print inside would not give the value to the caller.", short: "return width × length", flow: "store", pseudo: "give back width × length", indent: 1, code: ["return width * length", "return length * width"], parent: "define" },
    { role: "kitchen", goal: "Print the area of the 4 by 3 kitchen", why: "Calling the function with 4 and 3 runs its body with those values.", short: "Kitchen 4 × 3", flow: "output", pseudo: "print area(4, 3)", code: ["print(area(4, 3))"], after: ["give"] },
    { role: "bedroom", goal: "Print the area of the 5 by 2 bedroom", why: "The same function, called again with other values, gives another room's area.", short: "Bedroom 5 × 2", flow: "output", pseudo: "print area(5, 2)", code: ["print(area(5, 2))"], after: ["kitchen"] },
  ],
  objective: "A function with two parameters returns their product, and two calls print the two rooms' areas.",
  pass: "The function returns width times length, and the two calls print each room's area from it.",
  fail: "Not yet: a two-parameter function that returns the product, called once for each room, is not all demonstrated.",
  summary: "Define area(width, length), return the product, print it for 4 × 3 and 5 × 2.",
  actions: { calculation: "give", storage: "define", output: "kitchen" },
};

const dictionaries: TemplateDefinition = {
  id: "library_loans", title: "Update library loans", topicId: "python_foundations", patternId: "keyed_records", contextId: "library_loans",
  primarySkillId: "use_dictionary", secondarySkillIds: ["update_value", "collection_iteration", "print_result"],
  prompt: "A library records how many books each reader has: Ana has 2 and Ben has 1. Ben borrows one more book, and a new reader, Cy, borrows 1. Then print each reader's name and number of books, one per line.",
  phrases: [["Ana has 2 and Ben has 1", ["loans"]], ["Ben borrows one more book", ["more"]], ["a new reader, Cy, borrows 1", ["add"]], ["print each reader's name and number of books", ["loop", "show"]]],
  stdout: "Ana 2\nBen 2\nCy 1\n",
  description: `Store the loans in a dictionary {"Ana": 2, "Ben": 1}. Add 1 to Ben's value through his key, add the key "Cy" with the value 1, then loop over the dictionary's items, which are (name, number) tuples, and print each name and number. Expected output: "Ana 2\\nBen 2\\nCy 1\\n". ${common}`,
  anatomy: {
    input: ["Ana: 2 books. Ben: 1 book."],
    process: ["Add 1 to Ben's books.", "Add Cy with 1 book.", "Go through every reader and number."],
    output: ["Ana 2, Ben 2, Cy 1, each on its own line."],
    constraints: ["A dictionary keeps a value for each key; items() gives (key, value) tuples in insertion order.", "Change the values through their keys. Printing the three lines directly does not practise this idea."],
  },
  hints: [
    'A dictionary pairs keys with values: d = {"a": 1}. d["a"] reads or changes the value for a key; assigning to a new key adds it. for k, v in d.items(): unpacks each (key, value) tuple. For neutral data: d["b"] = 5 adds b.',
    "One dictionary holds every reader's number. The keys are the names; the values are the numbers of books.",
    "Ben's value changes from what it was, so read it and add 1. Cy is new, so the key is created by assigning to it. Print only after both changes.",
    "Plan one dictionary, two changes through keys, then a loop over the items with one print inside.",
  ],
  names: { vars: ["loans", "reader", "books"] }, values: [2, 1, 1],
  steps: [
    { role: "loans", goal: "Store each reader's books in a dictionary", why: "The names are keys, so each reader's number can be found and changed by name.", short: "Dictionary", flow: "input", pseudo: "loans ← Ana: 2, Ben: 1", code: ['loans = {"Ana": 2, "Ben": 1}'] },
    { role: "more", goal: "Add 1 to Ben's books", why: "Ben's new number depends on his old one, so it is read through his key and increased.", short: "Ben + 1", flow: "store", pseudo: "loans[Ben] ← loans[Ben] + 1", code: ['loans["Ben"] += 1', 'loans["Ben"] = loans["Ben"] + 1'], after: ["loans"] },
    { role: "add", goal: "Add Cy with 1 book", why: "Assigning to a key that is not there yet adds it to the dictionary.", short: "Add Cy", flow: "store", pseudo: "loans[Cy] ← 1", code: ['loans["Cy"] = 1'], after: ["more"] },
    { role: "loop", goal: "Go through every reader and number", why: "items() gives each (name, number) pair as a tuple, which the loop unpacks into two names.", short: "For each pair", flow: "process", pseudo: "for each reader, books in loans:", code: ["for reader, books in loans.items():", "for (reader, books) in loans.items():"], insert: "for reader, books in loans.items():\n    pass", after: ["add"] },
    { role: "show", goal: "Print the reader and their books", why: "Inside the loop one reader and their number are current.", short: "Print pair", flow: "output", pseudo: "print reader and books", indent: 1, code: ["print(reader, books)", 'print(f"{reader} {books}")'], parent: "loop" },
  ],
  objective: "A dictionary is changed through its keys, then its (key, value) items are unpacked in a loop and printed.",
  pass: "Ben's value changes through his key, Cy is added as a new key, and the loop unpacks every (name, number) pair to print it.",
  fail: "Not yet: changing the dictionary through its keys and printing every unpacked (name, number) pair is not all demonstrated.",
  summary: "A dictionary of loans; add 1 for Ben, add Cy, print every pair.",
  actions: { calculation: "more", storage: "add", output: "show" },
};

const exceptions: TemplateDefinition = {
  id: "double_entries", title: "Double the numbers safely", topicId: "python_foundations", patternId: "guarded_conversion", contextId: "form_entries",
  primarySkillId: "handle_exception", secondarySkillIds: ["collection_iteration", "python_predict_execution", "print_result"],
  prompt: 'A form collected the entries "12", "seven" and "30" as text. For each entry, try to turn it into a whole number and print double it. If it is not a number, print "Not a number:" and the entry instead, and carry on.',
  phrases: [['"12", "seven" and "30"', ["entries"]], ["For each entry", ["loop"]], ["try to turn it into a whole number", ["guard", "convert"]], ["print double it", ["double"]], ["If it is not a number", ["guard", "warn"]]],
  stdout: "24\nNot a number: seven\n60\n",
  description: `Store the entries ["12", "seven", "30"] as a list of strings. Loop over them; inside the loop use try to convert each entry with int() and print double the number, and except ValueError to print Not a number: and the entry. Expected output: "24\\nNot a number: seven\\n60\\n". ${common}`,
  anatomy: {
    input: ['Entries as text: "12", "seven", "30".'],
    process: ["Repeat for each entry.", "Try to convert it to a whole number and double it.", "If the conversion fails with ValueError, report the entry instead."],
    output: ["24, Not a number: seven, 60, each on its own line."],
    constraints: ['int("seven") raises ValueError; without except, the program would stop there.', "Use try and except ValueError inside the loop, so the loop carries on."],
  },
  hints: [
    'int("12") turns text into the number 12; int("seven") raises ValueError. try: runs its body; if a matching error happens there, Python jumps to except ValueError: and runs that body instead, then carries on. For neutral data: try: int("x") except ValueError: print("bad").',
    "One list of text entries; inside the loop, the current entry and, when it converts, its number.",
    "The risky step is the conversion, so it goes inside try. Doubling needs the number, so it follows the conversion inside try. The message goes in except, so one bad entry does not stop the others.",
    "Plan a list, a loop, and inside it a try block with two lines and an except ValueError block with one print.",
  ],
  names: { vars: ["entries", "entry", "number"] }, values: [12, 30],
  steps: [
    { role: "entries", goal: "Store the entries as text", why: "The loop needs the entries to go through.", short: "Entries list", flow: "input", pseudo: "entries ← 12, seven, 30 (as text)", code: ['entries = ["12", "seven", "30"]'] },
    { role: "loop", goal: "Repeat for each entry", why: "Every entry needs the same check, one at a time.", short: "For each entry", flow: "process", pseudo: "for each entry in entries:", code: ["for entry in entries:"], insert: "for entry in entries:\n    pass", after: ["entries"] },
    { role: "guard", goal: "Inside it, guard the conversion with try and except ValueError", why: "A failed conversion raises ValueError; try and except catch it so the loop carries on.", short: "try / except", flow: "process", pseudo: "try: … if ValueError:", indent: 1, code: ["try: except ValueError:"], insert: "try:\n    pass\nexcept ValueError:\n    pass", parent: "loop" },
    { role: "convert", goal: "In try, convert the entry to a whole number", why: "This is the line that can fail, so it belongs inside try.", short: "int(entry)", flow: "store", pseudo: "number ← entry as a whole number", indent: 2, code: ["number = int(entry)"], parent: "guard", slot: 0 },
    { role: "double", goal: "In try, print double the number", why: "It runs only if the conversion worked, because it comes after it inside try.", short: "Print double", flow: "output", pseudo: "print number × 2", indent: 2, code: ["print(number * 2)", "print(2 * number)"], parent: "guard", slot: 0, after: ["convert"] },
    { role: "warn", goal: "In except, print the message and the entry", why: "When the conversion fails, Python runs this instead, then the loop goes on to the next entry.", short: "Print message", flow: "output", pseudo: "print Not a number: entry", indent: 2, code: ['print("Not a number:", entry)', 'print("Not a number: " + entry)', 'print(f"Not a number: {entry}")'], parent: "guard", slot: 1 },
  ],
  objective: "Inside the loop, the conversion and its use are guarded by try, and except ValueError reports the entry.",
  pass: "Each conversion is inside try with its doubled print, and except ValueError reports the entry, so the loop carries on.",
  fail: "Not yet: a loop whose conversion and doubled print are inside try, with except ValueError reporting the entry, is not all demonstrated.",
  summary: 'For each of "12", "seven", "30": try int() and print double, except ValueError print a message.',
  actions: { calculation: "convert", storage: "convert", output: "double" },
};

const classes: TemplateDefinition = {
  id: "bank_account", title: "A bank account class", topicId: "python_foundations", patternId: "object_state", contextId: "savings_account",
  primarySkillId: "define_class", secondarySkillIds: ["define_call_function", "update_value", "print_result"],
  prompt: "Write a class for a bank account. A new account keeps its owner's name and starts with a balance of 0. Its deposit method adds an amount to the balance. Open an account for Mia, deposit 20 and then 15, and print the owner and the balance.",
  phrases: [["a class for a bank account", ["cls"]], ["keeps its owner's name", ["init", "keep"]], ["starts with a balance of 0", ["start"]], ["deposit method adds an amount", ["method", "add"]], ["Open an account for Mia", ["create"]], ["deposit 20 and then 15", ["first", "second"]], ["print the owner and the balance", ["show"]]],
  stdout: "Mia 35\n",
  description: `Define a class with __init__(self, owner) that stores the owner and a balance of 0 on self, and a deposit(self, amount) method that adds the amount to self.balance. Create one account for "Mia", call deposit with 20 and then 15, and print the account's owner and balance. Expected output: "Mia 35\\n". ${common}`,
  anatomy: {
    input: ['Owner: "Mia". Deposits: 20, then 15.'],
    process: ["Describe what every account keeps and can do (the class).", "Create one account object for Mia.", "Call its deposit method twice."],
    output: ["Mia 35"],
    constraints: ["Values stored on self belong to that one object and last between method calls.", "Use a class with __init__ and a deposit method. Printing Mia 35 directly does not practise classes."],
  },
  hints: [
    "class Name: describes a kind of object. __init__(self, ...) runs when an object is created; self is that object, so self.x = ... stores a value on it. A method is a def inside the class; obj.method(...) calls it. For neutral data: class Box: def __init__(self): self.n = 0.",
    "Every account keeps two values on self: the owner and the balance. Outside the class, one name holds Mia's account object.",
    "The class only describes accounts; nothing happens until an object is created. Each deposit changes the balance stored on that object, so the second deposit adds to the first.",
    "Plan a class with two methods, each with an indented body, then four lines after the class: create, deposit, deposit, print.",
  ],
  names: { vars: ["Account", "owner", "amount", "account"], attrs: ["owner", "balance", "deposit"] }, values: [20, 15],
  steps: [
    { role: "cls", goal: "Define the account class", why: "The class describes what every account keeps and can do.", short: "class Account", flow: "process", pseudo: "class Account:", code: ["class Account:"], insert: "class Account:\n    pass" },
    { role: "init", goal: "In the class, set up a new account with its owner", why: "__init__ runs once for every new object, with the values given when it is created.", short: "__init__", flow: "process", pseudo: "when created with owner:", indent: 1, code: ["def __init__(self, owner):"], insert: "def __init__(self, owner):\n    pass", parent: "cls" },
    { role: "keep", goal: "Keep the owner on the object", why: "self.owner stores the name on this account, so it lasts after __init__ ends.", short: "self.owner", flow: "store", pseudo: "this account's owner ← owner", indent: 2, code: ["self.owner = owner"], parent: "init" },
    { role: "start", goal: "Start the balance at 0", why: "Every new account starts with nothing in it.", short: "self.balance = 0", flow: "store", pseudo: "this account's balance ← 0", indent: 2, code: ["self.balance = 0"], parent: "init", after: ["keep"] },
    { role: "method", goal: "In the class, define the deposit method", why: "A method is something every account can do; it receives the object as self.", short: "def deposit", flow: "process", pseudo: "to deposit amount:", indent: 1, code: ["def deposit(self, amount):"], insert: "def deposit(self, amount):\n    pass", parent: "cls", after: ["start"] },
    { role: "add", goal: "Add the amount to the balance", why: "The balance stored on self grows, so the change lasts for later calls.", short: "balance + amount", flow: "store", pseudo: "this account's balance ← balance + amount", indent: 2, code: ["self.balance += amount", "self.balance = self.balance + amount", "self.balance = amount + self.balance"], parent: "method" },
    { role: "create", goal: "Create an account for Mia", why: "Calling the class creates one object and runs __init__ with Mia's name.", short: "Account(Mia)", flow: "input", pseudo: 'account ← a new Account for "Mia"', code: ['account = Account("Mia")'], after: ["start"] },
    { role: "first", goal: "Deposit 20", why: "Calling the method on Mia's account changes that account's balance.", short: "deposit(20)", flow: "process", pseudo: "account: deposit 20", code: ["account.deposit(20)"], after: ["create", "add"] },
    { role: "second", goal: "Deposit 15", why: "The second call starts from the balance the first one left.", short: "deposit(15)", flow: "process", pseudo: "account: deposit 15", code: ["account.deposit(15)"], after: ["first"] },
    { role: "show", goal: "Print the owner and the balance", why: "Both values are read from the object after the deposits.", short: "Print owner, balance", flow: "output", pseudo: "print account's owner and balance", code: ["print(account.owner, account.balance)", 'print(f"{account.owner} {account.balance}")'], after: ["second"] },
  ],
  objective: "A class keeps the owner and balance on self, its deposit method adds to the balance, and one object is created, used twice and printed.",
  pass: "The class keeps the owner and balance on self, deposit adds to that balance, and Mia's account is created, used twice and printed.",
  fail: "Not yet: a class that keeps the owner and balance on self, a deposit method that adds to it, and one object used twice and printed are not all demonstrated.",
  summary: "class Account with __init__ and deposit; create Mia's account, deposit 20 and 15, print owner and balance.",
  actions: { calculation: "add", storage: "keep", output: "show" },
};

const modules: TemplateDefinition = {
  id: "garden_fence", title: "Fence a square garden", topicId: "python_foundations", patternId: "library_tools", contextId: "garden_plot",
  primarySkillId: "import_module", secondarySkillIds: ["store_calculated_result", "python_predict_execution", "print_result"],
  prompt: "A square garden has an area of 50 square metres. Use Python's math module to find the length of one side (the square root of the area) and print it rounded to 2 decimal places. Then print how many whole metres of fence go around all four sides, rounded up.",
  phrases: [["Python's math module", ["tools"]], ["an area of 50 square metres", ["area"]], ["the square root of the area", ["side"]], ["print it rounded to 2 decimal places", ["show"]], ["rounded up", ["fence"]]],
  stdout: "7.07\n29\n",
  description: `Import the math module. Store the area 50, store math.sqrt of it as the side, print the side with round(side, 2), then print math.ceil of four sides. Expected output: "7.07\\n29\\n". Printing 7.07 and 29 directly does not practise using a module. ${common}`,
  anatomy: {
    input: ["Area: 50 square metres. The garden is a square."],
    process: ["Bring in the math module.", "Side = square root of the area.", "Fence = four sides, rounded up to whole metres."],
    output: ["7.07, then 29, each on its own line."],
    constraints: ["A module's tools are used through its name: math.sqrt, math.ceil.", "Import math and use its tools. Printed numbers do not practise this idea."],
  },
  hints: [
    "import math makes Python's math module available; its tools are used with a dot: math.sqrt(9) is 3.0, math.ceil(2.1) is 3. round(x, 2) keeps two decimal places. For neutral data: math.sqrt(16) is 4.0.",
    "Two numbers matter: the area, which is given, and the side, which is calculated. The fence is four sides.",
    "Import before any tool is used. The side needs the area; both prints need the side. Rounding up means the next whole number, which is math.ceil.",
    "Plan one import, two stored values, then two prints that use tools.",
  ],
  names: { vars: ["area", "side"] }, values: [50, 2, 4],
  steps: [
    { role: "tools", goal: "Import the math module", why: "math.sqrt and math.ceil live in the math module, which must be imported first.", short: "import math", flow: "input", pseudo: "use the math tools", code: ["import math"] },
    { role: "area", goal: "Store the area", why: "The side is calculated from the area.", short: "Area 50", flow: "input", pseudo: "area ← 50", code: ["area = 50"] },
    { role: "side", goal: "Store the side, the square root of the area", why: "A square's side times itself is its area, so the side is the square root.", short: "math.sqrt", flow: "store", pseudo: "side ← square root of area", code: ["side = math.sqrt(area)"], after: ["tools", "area"] },
    { role: "show", goal: "Print the side rounded to 2 decimal places", why: "round keeps two decimal places of the stored side.", short: "round(side, 2)", flow: "output", pseudo: "print side rounded to 2 places", code: ["print(round(side, 2))"], after: ["side"] },
    { role: "fence", goal: "Print the fence length, rounded up", why: "Four sides make the fence; math.ceil rounds up so the fence is long enough.", short: "math.ceil", flow: "output", pseudo: "print 4 × side, rounded up", code: ["print(math.ceil(side * 4))", "print(math.ceil(4 * side))"], after: ["show"] },
  ],
  objective: "The math module is imported and its sqrt and ceil tools calculate the side and the fence from the stored area.",
  pass: "math is imported, the side is math.sqrt of the stored area, and both prints use the side, with math.ceil for the fence.",
  fail: "Not yet: importing math and using sqrt and ceil on the stored values is not all demonstrated.",
  summary: "import math; side = math.sqrt(50); print round(side, 2) and math.ceil(4 × side).",
  actions: { calculation: "side", storage: "side", output: "show" },
};

export const topicDefinitions: TemplateDefinition[] = [nestedLoops, stringMethods, functions, dictionaries, exceptions, classes, modules];
