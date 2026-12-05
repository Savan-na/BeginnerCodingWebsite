import type { MicroDefinition } from "../schema/micro";

/**
 * Decision 0011 stage 4: short tasks for the eight broader topics of decision 0008, so Quick Practice
 * reaches them. Each topic has an orienting Quick Select, Sequence or Keyword Mapping task, which also
 * lets that topic's Combined problem be the practice's workspace. Every fixture's output was checked
 * in real Python before its answer was written. Prerequisites are the topic skill's own.
 */
type Spec = Pick<MicroDefinition, "id" | "topicId" | "primarySkillId" | "form" | "prompt" | "expectedAction" | "dimension" | "patternId" | "contextId" | "fields" | "answer" | "fixture"> & { lesson: string; secondarySkillIds: readonly string[]; prerequisiteIds: readonly string[] };
const micro = ({ lesson, secondarySkillIds, prerequisiteIds, ...s }: Spec): MicroDefinition => ({
  schemaVersion: 1, version: 1, ...s, secondarySkillIds: [...secondarySkillIds], prerequisiteIds: [...prerequisiteIds],
  feedback: { correct: lesson, incorrect: `Inspect the code and its real run, then try again. ${lesson}` },
  timedPulseEligible: false, pulseRequiresPriorUntimedPractice: true, placement: ["before", "after"],
});
const fields = (expected: Record<string, string>, numericFieldIds?: string[]): MicroDefinition["answer"] => numericFieldIds ? { kind: "fields", expected, numericFieldIds } : { kind: "fields", expected };

// ----- while loops -----
const whilePrereq = ["identify_loop_start_stop_update", "accumulator_update"];
const SAVINGS = "saved = 0\nweeks = 0\nwhile saved < 20:\n    saved = saved + 5\n    weeks = weeks + 1\nprint(weeks)";
const whileBase = { topicId: "loops", primarySkillId: "construct_while_loop", secondarySkillIds: ["accumulator_update"], prerequisiteIds: whilePrereq, patternId: "conditional_repetition", contextId: "weekly_savings" } as const;

// ----- nested loops -----
const SHIRTS = "colours = [\"red\", \"blue\"]\nsizes = [\"S\", \"M\", \"L\"]\nfor colour in colours:\n    for size in sizes:\n        print(colour, size)";
const nestedBase = { topicId: "loops", primarySkillId: "construct_nested_loop", secondarySkillIds: ["collection_iteration"], prerequisiteIds: ["construct_loop", "collection_iteration"], patternId: "nested_repetition", contextId: "tshirt_shop" } as const;

// ----- string methods -----
const textBase = { topicId: "python_foundations", primarySkillId: "use_string_methods", secondarySkillIds: ["create_assignment"], prerequisiteIds: ["create_assignment", "print_result"], patternId: "text_transformation", contextId: "event_badges" } as const;

// ----- functions -----
const AREA = "def area(width, length):\n    return width * length\n\nprint(area(3, 4))";
const funcBase = { topicId: "python_foundations", primarySkillId: "define_call_function", secondarySkillIds: ["store_calculated_result"], prerequisiteIds: ["store_calculated_result", "print_result"], patternId: "reusable_calculation", contextId: "room_planning" } as const;
const ROLE = ["defines the function", "calls the function", "sends the answer back"];

// ----- dictionaries -----
const LOANS = "loans = {\"Ana\": 2, \"Ben\": 1}\nloans[\"Ben\"] = loans[\"Ben\"] + 1\nloans[\"Cai\"] = 3\nprint(loans[\"Ben\"], len(loans))";
const dictBase = { topicId: "python_foundations", primarySkillId: "use_dictionary", secondarySkillIds: ["update_value"], prerequisiteIds: ["update_value", "collection_iteration"], patternId: "keyed_records", contextId: "library_loans" } as const;

// ----- try and except -----
const ENTRIES = "entries = [\"4\", \"x\", \"6\"]\nfor entry in entries:\n    try:\n        print(int(entry) * 2)\n    except ValueError:\n        print(\"skip\", entry)";
const tryBase = { topicId: "python_foundations", primarySkillId: "handle_exception", secondarySkillIds: ["collection_iteration"], prerequisiteIds: ["collection_iteration", "python_predict_execution"], patternId: "guarded_conversion", contextId: "form_entries" } as const;

// ----- classes -----
const ACCOUNT = "class Account:\n    def __init__(self, balance):\n        self.balance = balance\n\n    def deposit(self, amount):\n        self.balance = self.balance + amount\n\n";
const classBase = { topicId: "python_foundations", primarySkillId: "define_class", secondarySkillIds: ["update_value"], prerequisiteIds: ["define_call_function", "update_value"], patternId: "object_state", contextId: "savings_account" } as const;
const CLASS_ROLE = ["describes a kind of object", "a value kept inside the object", "creates one object"];

// ----- modules -----
const moduleBase = { topicId: "python_foundations", primarySkillId: "import_module", secondarySkillIds: ["store_calculated_result"], prerequisiteIds: ["store_calculated_result", "print_result"], patternId: "library_tools", contextId: "garden_plot" } as const;

export const broaderTopicMicros: MicroDefinition[] = [
  micro({ ...whileBase, id: "micro_while_stop_condition", form: "Quick Select", dimension: "concept",
    prompt: "Saving 5 a week towards 20: which test keeps the while loop going, and which line makes that test change?",
    expectedAction: "Choose the loop's test and the line that changes it.",
    lesson: "A while loop repeats while its test is True; a line inside the loop must change what the test checks, or the loop never ends.",
    fields: [{ id: "test", label: "The loop repeats while", choices: ["saved < 20", "weeks < 20", "saved = 20"] }, { id: "change", label: "The line that changes the test", choices: ["weeks = 0", "saved = saved + 5", "print(weeks)"] }],
    answer: fields({ test: "saved < 20", change: "saved = saved + 5" }), fixture: { source: SAVINGS, requiredForCheck: false } }),
  micro({ ...whileBase, id: "micro_while_count_repeats", form: "Prediction", dimension: "execution",
    prompt: "Saving 5 a week from 0 while saved < 20: how many weeks are printed, and what is saved at the end?",
    expectedAction: "Predict the printed weeks and the final saved value.",
    lesson: "The test is checked before every repetition: after 4 weeks saved is 20, 20 < 20 is False, and the loop stops.",
    fields: [{ id: "weeks", label: "Printed weeks", choices: [] }, { id: "saved", label: "Final saved", choices: [] }],
    answer: fields({ weeks: "4", saved: "20" }, ["weeks", "saved"]), fixture: { source: SAVINGS, requiredForCheck: false } }),
  micro({ ...whileBase, id: "micro_while_one_too_many", form: "Bug Hunt", dimension: "execution",
    prompt: "The goal of 20 is reached after 4 weeks, but this version prints 5. Inspect the real run and find the line.",
    expectedAction: "Identify the faulty line and the printed weeks.",
    lesson: "<= also repeats when saved is exactly 20, so one extra week is counted. Use < when reaching the goal should stop the loop.",
    fields: [{ id: "line", label: "Line with the bug", choices: ["saved = saved + 5", "while saved <= 20:", "print(weeks)"] }, { id: "printed", label: "Printed weeks", choices: [] }],
    answer: fields({ line: "while saved <= 20:", printed: "5" }, ["printed"]), fixture: { source: SAVINGS.replace("saved < 20", "saved <= 20"), requiredForCheck: true } }),

  micro({ ...nestedBase, id: "micro_nested_inner_runs", form: "Quick Select", dimension: "concept",
    prompt: "A shop prints every colour with every size. How often does the inner loop run, and what is the second line?",
    expectedAction: "Choose how the inner loop runs and the second printed line.",
    lesson: "The inner loop runs completely for each repetition of the outer loop: all sizes for red, then all sizes for blue.",
    fields: [{ id: "inner", label: "For each colour, the inner loop runs", choices: ["once", "for every size", "only for red"] }, { id: "second", label: "Second line printed", choices: ["blue S", "red M", "red S"] }],
    answer: fields({ inner: "for every size", second: "red M" }), fixture: { source: SHIRTS, requiredForCheck: false } }),
  micro({ ...nestedBase, id: "micro_nested_count", form: "Prediction", dimension: "execution",
    prompt: "Two colours and three sizes, one loop inside the other: how many lines are printed, and which comes last?",
    expectedAction: "Predict the number of lines and the last line.",
    lesson: "Every outer repetition runs the whole inner loop, so 2 colours × 3 sizes gives 6 lines, ending with the last pair.",
    fields: [{ id: "lines", label: "Lines printed", choices: [] }, { id: "last", label: "Last line printed", choices: ["red L", "blue S", "blue L"] }],
    answer: fields({ lines: "6", last: "blue L" }, ["lines"]), fixture: { source: SHIRTS, requiredForCheck: false } }),

  micro({ ...textBase, id: "micro_text_upper_result", form: "Prediction", dimension: "execution",
    prompt: "A badge keeps name.upper() in badge, then prints name and badge. What is printed?",
    expectedAction: "Predict the printed line.",
    lesson: "A string method gives back new text; the original text in name does not change.",
    fields: [{ id: "printed", label: "Printed line", choices: ["ANA ANA", "ana ANA", "ana ana"] }],
    answer: fields({ printed: "ana ANA" }), fixture: { source: "name = \"ana\"\nbadge = name.upper()\nprint(name, badge)", requiredForCheck: false } }),
  micro({ ...textBase, id: "micro_text_keep_result", form: "Quick Select", dimension: "concept",
    prompt: "The badge should show the name in capitals, but this code calls name.upper() without keeping the result.",
    expectedAction: "Choose what is printed and the line that keeps the new text.",
    lesson: "Text in Python cannot be changed in place. Keep a method's result by storing it: name = name.upper().",
    fields: [{ id: "prints", label: "This code prints", choices: ["ANA", "ana", "an error"] }, { id: "keep", label: "Line that keeps the capitals", choices: ["name.upper()", "name = name.upper()", "print(name.upper)"] }],
    answer: fields({ prints: "ana", keep: "name = name.upper()" }), fixture: { source: "name = \"ana\"\nname.upper()\nprint(name)", requiredForCheck: false } }),
  micro({ ...textBase, id: "micro_text_slice_stop", form: "Manipulation", dimension: "execution",
    prompt: "A badge shows the first three letters of \"Natalia\" with name[0:stop]. Try stops 2, 3 and 4 in the real run.",
    expectedAction: "Choose the stop that gives three letters and compare the other stops.",
    lesson: "A slice stops before its stop position, so name[0:3] gives the letters at positions 0, 1 and 2.",
    fields: [{ id: "stop", label: "Stop", choices: ["2", "3", "4"] }, { id: "two", label: "Stop 2 prints", choices: ["Na", "Nat", "Nata"] }, { id: "four", label: "Stop 4 prints", choices: ["Nat", "Nata", "Natal"] }],
    answer: fields({ stop: "3", two: "Na", four: "Nata" }),
    fixture: { source: "name = \"Natalia\"\nprint(name[0:__STOP__])", editableValue: { fieldId: "stop", token: "__STOP__", allowed: ["2", "3", "4"] }, requiredForCheck: true } }),

  micro({ ...funcBase, id: "micro_func_roles", form: "Keyword Mapping", dimension: "concept",
    prompt: "A room planner defines area(width, length) and uses it once. Match each part to what it does.",
    expectedAction: "Match the def line, the return line and the call to their roles.",
    lesson: "def defines the steps once, return sends the answer back to the caller, and a call like area(3, 4) runs them with values.",
    fields: [{ id: "def", label: "def area(width, length):", choices: ROLE }, { id: "return", label: "return width * length", choices: [ROLE[2], ROLE[0], ROLE[1]] }, { id: "call", label: "area(3, 4)", choices: [ROLE[1], ROLE[2], ROLE[0]] }],
    answer: fields({ def: ROLE[0], return: ROLE[2], call: ROLE[1] }), fixture: { source: AREA, requiredForCheck: false } }),
  micro({ ...funcBase, id: "micro_func_return_value", form: "Prediction", dimension: "execution",
    prompt: "area(3, 4) is kept in kitchen and area(2, 5) in hall. What is kitchen, and what is printed?",
    expectedAction: "Predict the stored result and the printed total.",
    lesson: "Each call runs the function with its own values and gives back its own answer, which can be stored and used later.",
    fields: [{ id: "kitchen", label: "kitchen", choices: [] }, { id: "printed", label: "Printed total", choices: [] }],
    answer: fields({ kitchen: "12", printed: "22" }, ["kitchen", "printed"]),
    fixture: { source: "def area(width, length):\n    return width * length\n\nkitchen = area(3, 4)\nhall = area(2, 5)\nprint(kitchen + hall)", requiredForCheck: false } }),
  micro({ ...funcBase, id: "micro_func_print_not_return", form: "Bug Hunt", dimension: "execution",
    prompt: "Adding two room areas fails with a TypeError. Inspect the real run and find why.",
    expectedAction: "Identify the faulty line and what area(3, 4) gives back.",
    lesson: "print only shows a value. A function without return gives back None, and None cannot be added; use return to send the answer back.",
    fields: [{ id: "line", label: "Line with the bug", choices: ["def area(width, length):", "print(width * length)", "total = area(3, 4) + area(2, 5)"] }, { id: "gives", label: "area(3, 4) gives back", choices: ["12", "None", "an error"] }],
    answer: fields({ line: "print(width * length)", gives: "None" }),
    fixture: { source: "def area(width, length):\n    print(width * length)\n\ntotal = area(3, 4) + area(2, 5)", requiredForCheck: true } }),

  micro({ ...dictBase, id: "micro_dict_lookup_update", form: "Prediction", dimension: "execution",
    prompt: "A library adds one loan for Ben and a new reader Cai. What is printed for Ben, and how many keys are there?",
    expectedAction: "Predict Ben's loans and the number of keys.",
    lesson: "d[key] = value changes the value under an existing key, or adds the key when it is new; len counts the keys.",
    fields: [{ id: "ben", label: "Ben's loans", choices: [] }, { id: "keys", label: "Number of keys", choices: [] }],
    answer: fields({ ben: "2", keys: "3" }, ["ben", "keys"]), fixture: { source: LOANS, requiredForCheck: false } }),
  micro({ ...dictBase, id: "micro_dict_add_key", form: "Quick Select", dimension: "concept",
    prompt: "In the library loans, which line adds a new reader, and what does loans[\"Ana\"] give?",
    expectedAction: "Choose the line that adds a key and the value under \"Ana\".",
    lesson: "A dictionary finds a value by its key: loans[\"Ana\"] gives Ana's number, not the key itself.",
    fields: [{ id: "adds", label: "Line that adds a new key", choices: ["loans[\"Ben\"] = loans[\"Ben\"] + 1", "loans[\"Cai\"] = 3", "print(loans[\"Ben\"], len(loans))"] }, { id: "ana", label: "loans[\"Ana\"] gives", choices: ["\"Ana\"", "1", "2"] }],
    answer: fields({ adds: "loans[\"Cai\"] = 3", ana: "2" }), fixture: { source: LOANS, requiredForCheck: false } }),

  micro({ ...tryBase, id: "micro_try_steps", form: "Sequence", dimension: "concept",
    prompt: "A form doubles each entry, but some entries are not numbers. Order the steps so a bad entry is reported and the rest still run.",
    expectedAction: "Arrange the three steps.",
    lesson: "Repeat for each entry; inside, try the step that can fail; except catches that error and reports it, and the loop goes on.",
    fields: [{ id: "loop", label: "Repeat for each entry", choices: [] }, { id: "try", label: "try: convert the entry with int( ) and double it", choices: [] }, { id: "except", label: "except ValueError: report the bad entry", choices: [] }],
    answer: { kind: "order", cardIds: ["loop", "try", "except"], before: [["loop", "try"], ["try", "except"]] } }),
  micro({ ...tryBase, id: "micro_try_bad_entry", form: "Prediction", dimension: "execution",
    prompt: "Entries \"4\", \"x\" and \"6\" are doubled inside try. What is the second line printed, and the third?",
    expectedAction: "Predict the second and third printed lines.",
    lesson: "When int(\"x\") fails, Python jumps to except for that entry only; the loop then carries on with the next one.",
    fields: [{ id: "second", label: "Second line printed", choices: ["x", "skip x", "nothing: the program stops"] }, { id: "third", label: "Third line printed", choices: [] }],
    answer: fields({ second: "skip x", third: "12" }, ["third"]), fixture: { source: ENTRIES, requiredForCheck: false } }),
  micro({ ...tryBase, id: "micro_try_which_error", form: "Quick Select", dimension: "concept",
    prompt: "int(\"x\") cannot make a number. Which error does Python raise, and what happens without try and except?",
    expectedAction: "Choose the error and its effect.",
    lesson: "int( ) raises ValueError for text that is not a number. Without except, that error stops the whole program.",
    fields: [{ id: "error", label: "int(\"x\") raises", choices: ["TypeError", "ValueError", "NameError"] }, { id: "effect", label: "Without try and except, the program", choices: ["skips \"x\"", "prints 0", "stops at \"x\""] }],
    answer: fields({ error: "ValueError", effect: "stops at \"x\"" }), fixture: { source: "print(int(\"x\"))", requiredForCheck: false } }),

  micro({ ...classBase, id: "micro_class_roles", form: "Keyword Mapping", dimension: "concept",
    prompt: "A savings account class keeps a balance and has a deposit method. Match each part to what it is.",
    expectedAction: "Match the class line, self.balance and the object line to their roles.",
    lesson: "A class describes a kind of object; self.balance is kept inside each object; Account(10) creates one object.",
    fields: [{ id: "class", label: "class Account:", choices: CLASS_ROLE }, { id: "self", label: "self.balance", choices: [CLASS_ROLE[2], CLASS_ROLE[1], CLASS_ROLE[0]] }, { id: "object", label: "mine = Account(10)", choices: [CLASS_ROLE[1], CLASS_ROLE[0], CLASS_ROLE[2]] }],
    answer: fields({ class: CLASS_ROLE[0], self: CLASS_ROLE[1], object: CLASS_ROLE[2] }),
    fixture: { source: ACCOUNT + "mine = Account(10)\nmine.deposit(5)\nprint(mine.balance)", requiredForCheck: false } }),
  micro({ ...classBase, id: "micro_class_balance", form: "Prediction", dimension: "execution",
    prompt: "Two accounts start with 10 and 4; only mine gets a deposit of 5. What are the two printed balances?",
    expectedAction: "Predict each object's balance.",
    lesson: "Each object keeps its own values: a method changes only the object it is called on.",
    fields: [{ id: "mine", label: "mine.balance", choices: [] }, { id: "yours", label: "yours.balance", choices: [] }],
    answer: fields({ mine: "15", yours: "4" }, ["mine", "yours"]),
    fixture: { source: ACCOUNT + "mine = Account(10)\nyours = Account(4)\nmine.deposit(5)\nprint(mine.balance, yours.balance)", requiredForCheck: false } }),

  micro({ ...moduleBase, id: "micro_module_use", form: "Quick Select", dimension: "concept",
    prompt: "A square garden has an area of 49. After import math, how is its side found, and what is printed?",
    expectedAction: "Choose how to call sqrt and the printed value.",
    lesson: "After import math, its tools are used through the module's name, such as math.sqrt; sqrt gives a decimal number.",
    fields: [{ id: "call", label: "Find the square root with", choices: ["sqrt(49)", "math.sqrt(49)", "import sqrt(49)"] }, { id: "printed", label: "Printed value", choices: ["7", "49", "7.0"] }],
    answer: fields({ call: "math.sqrt(49)", printed: "7.0" }), fixture: { source: "import math\n\nside = math.sqrt(49)\nprint(side)", requiredForCheck: false } }),
  micro({ ...moduleBase, id: "micro_module_round_up", form: "Prediction", dimension: "execution",
    prompt: "A fence of 10 metres needs a post every 3 metres. math.ceil(10 / 3) gives the posts: how many, and which way does ceil round?",
    expectedAction: "Predict the posts and the rounding direction.",
    lesson: "math.ceil rounds up to the next whole number, so 10 / 3 = 3.33… needs 4 posts.",
    fields: [{ id: "posts", label: "Printed posts", choices: [] }, { id: "rounds", label: "math.ceil rounds", choices: ["down", "up", "to the nearest"] }],
    answer: fields({ posts: "4", rounds: "up" }, ["posts"]), fixture: { source: "import math\n\nposts = math.ceil(10 / 3)\nprint(posts)", requiredForCheck: false } }),
];
