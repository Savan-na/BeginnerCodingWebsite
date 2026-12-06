import { z } from "zod";

/**
 * Warm-up questions (decision 0013 §1): five quick one-tap questions open each Quick Practice.
 * Orientation only: answers are kept in the practice record but create no skill evidence.
 *
 * `requires` lists skills the learner must already be oriented to; an empty list is beginner-safe and
 * may appear in a first practice. `check`, when present, is a Python program whose printed output must
 * equal the answer; a browser test runs every one in real Python (AC-28).
 */
const id = z.string().regex(/^warm_[a-z0-9_]+$/), text = z.string().trim().min(1).max(160);
export const warmUpSchema = z.strictObject({
  id, topicId: z.enum(["python_foundations", "variables_arithmetic", "loops"]), requires: z.array(z.string()).max(3),
  question: text, code: z.string().max(200).optional(), choices: z.array(z.string().min(1).max(40)).length(3), answer: z.string().min(1).max(40),
  why: text, check: z.string().max(300).optional(),
});
export type WarmUpItem = z.infer<typeof warmUpSchema>;
export const WARM_UP_SIZE = 5;

const loops = ["python_predict_execution"], later = ["python_read_output"];
const items: WarmUpItem[] = [
  { id: "warm_assign_value", topicId: "python_foundations", requires: [], question: "What does x hold now?", code: "x = 5", choices: ["5", "x", "x = 5"], answer: "5", why: "= stores the value on the right under the name on the left.", check: "x = 5\nprint(x)" },
  { id: "warm_print_text", topicId: "python_foundations", requires: [], question: "What appears on screen?", code: 'print("Hi")', choices: ["Hi", '"Hi"', 'print("Hi")'], answer: "Hi", why: "print shows the text itself; the quotes only mark where the text starts and ends.", check: 'print("Hi")' },
  { id: "warm_store_line", topicId: "python_foundations", requires: [], question: "Which line stores a value?", choices: ["age = 18", "print(age)", "age"], answer: "age = 18", why: "An assignment (name = value) stores; print only shows." },
  { id: "warm_reassign", topicId: "python_foundations", requires: [], question: "What does x hold after both lines?", code: "x = 1\nx = 2", choices: ["2", "1", "3"], answer: "2", why: "Python runs lines top to bottom; the second assignment replaces the first value.", check: "x = 1\nx = 2\nprint(x)" },
  { id: "warm_name_valid", topicId: "python_foundations", requires: [], question: "Which is a valid variable name?", choices: ["total_price", "total price", "2total"], answer: "total_price", why: "Names can't contain spaces or start with a digit; use _ to join words." },
  { id: "warm_print_sum", topicId: "python_foundations", requires: [], question: "What appears on screen?", code: "print(2 + 3)", choices: ["5", "2 + 3", "23"], answer: "5", why: "Python works out 2 + 3 first, then print shows the result.", check: "print(2 + 3)" },
  { id: "warm_print_two", topicId: "python_foundations", requires: [], question: "What appears on screen?", code: "print(1, 2)", choices: ["1 2", "12", "(1, 2)"], answer: "1 2", why: "print separates several values with a space.", check: "print(1, 2)" },
  { id: "warm_text_join", topicId: "python_foundations", requires: later, question: "What does this print?", code: 'print("2" + "3")', choices: ["23", "5", "an error"], answer: "23", why: "In quotes, 2 and 3 are text; + joins text end to end.", check: 'print("2" + "3")' },
  { id: "warm_name_error", topicId: "python_foundations", requires: later, question: "total = 10 exists. What happens?", code: "print(totl)", choices: ["NameError", "10", "nothing"], answer: "NameError", why: "totl was never assigned; a misspelt name is a different name." },
  { id: "warm_text_first", topicId: "python_foundations", requires: later, question: "What does this print?", code: 'print("Hello"[0])', choices: ["H", "e", "Hello"], answer: "H", why: "Positions start at 0, so [0] is the first character.", check: 'print("Hello"[0])' },
  { id: "warm_len_text", topicId: "python_foundations", requires: later, question: "What does this print?", code: 'print(len("cat"))', choices: ["3", "4", "cat"], answer: "3", why: "len counts the characters: c, a, t.", check: 'print(len("cat"))' },
  { id: "warm_precedence", topicId: "variables_arithmetic", requires: [], question: "What is the result?", code: "3 + 4 * 2", choices: ["11", "14", "9"], answer: "11", why: "* happens before +, so it is 3 + 8.", check: "print(3 + 4 * 2)" },
  { id: "warm_divide", topicId: "variables_arithmetic", requires: [], question: "What is the result?", code: "7 / 2", choices: ["3.5", "3", "4"], answer: "3.5", why: "/ always gives an exact decimal answer.", check: "print(7 / 2)" },
  { id: "warm_floor_divide", topicId: "variables_arithmetic", requires: [], question: "What is the result?", code: "10 // 3", choices: ["3", "3.33", "1"], answer: "3", why: "// divides and drops the remainder.", check: "print(10 // 3)" },
  { id: "warm_remainder", topicId: "variables_arithmetic", requires: [], question: "What is the result?", code: "10 % 3", choices: ["1", "3", "0.3"], answer: "1", why: "% gives the remainder: 10 is 3 × 3, remainder 1.", check: "print(10 % 3)" },
  { id: "warm_double", topicId: "variables_arithmetic", requires: [], question: "What does x hold now?", code: "x = 3\nx = x * 2", choices: ["6", "3", "x * 2"], answer: "6", why: "The right side uses the old x (3), then the result replaces it.", check: "x = 3\nx = x * 2\nprint(x)" },
  { id: "warm_plus_equals", topicId: "variables_arithmetic", requires: later, question: "What does x hold now?", code: "x = 10\nx += 5", choices: ["15", "10", "5"], answer: "15", why: "x += 5 is short for x = x + 5.", check: "x = 10\nx += 5\nprint(x)" },
  { id: "warm_float_type", topicId: "variables_arithmetic", requires: later, question: "What kind of value is 3.0?", choices: ["float", "int", "str"], answer: "float", why: "A number with a decimal point is a float, even when it ends in .0.", check: "print(type(3.0).__name__)" },
  { id: "warm_int_convert", topicId: "variables_arithmetic", requires: later, question: "What is the result?", code: 'int("7") + 1', choices: ["8", "71", "an error"], answer: "8", why: 'int("7") turns the text into the number 7, so you can add.', check: 'print(int("7") + 1)' },
  { id: "warm_str_convert", topicId: "variables_arithmetic", requires: later, question: "What is the result?", code: 'str(7) + "1"', choices: ["71", "8", "an error"], answer: "71", why: "str(7) is text, and + joins text.", check: 'print(str(7) + "1")' },
  { id: "warm_text_vs_number", topicId: "variables_arithmetic", requires: later, question: "What is the result?", code: '"5" == 5', choices: ["False", "True", "an error"], answer: "False", why: "Text \"5\" and the number 5 are different kinds of value.", check: 'print("5" == 5)' },
  { id: "warm_compare", topicId: "variables_arithmetic", requires: later, question: "What is the result?", code: "5 > 3", choices: ["True", "False", "2"], answer: "True", why: "A comparison gives True or False.", check: "print(5 > 3)" },
  { id: "warm_range_print", topicId: "loops", requires: loops, question: "Which numbers are printed?", code: "for i in range(3):\n    print(i)", choices: ["0 1 2", "1 2 3", "0 1 2 3"], answer: "0 1 2", why: "range(3) starts at 0 and stops before 3.", check: "for i in range(3):\n    print(i, end=' ')" },
  { id: "warm_range_start", topicId: "loops", requires: loops, question: "Which numbers does it give?", code: "range(1, 4)", choices: ["1 2 3", "1 2 3 4", "0 1 2 3"], answer: "1 2 3", why: "The stop value, 4, is never included.", check: "print(*range(1, 4))" },
  { id: "warm_len_list", topicId: "loops", requires: loops, question: "What is the result?", code: "len([4, 8, 15])", choices: ["3", "15", "27"], answer: "3", why: "len counts the items, not their values.", check: "print(len([4, 8, 15]))" },
  { id: "warm_list_first", topicId: "loops", requires: loops, question: "What is the result?", code: "[10, 20, 30][0]", choices: ["10", "20", "an error"], answer: "10", why: "List positions start at 0.", check: "print([10, 20, 30][0])" },
  { id: "warm_list_last", topicId: "loops", requires: loops, question: "What is the result?", code: "[10, 20, 30][-1]", choices: ["30", "10", "an error"], answer: "30", why: "-1 counts from the end: the last item.", check: "print([10, 20, 30][-1])" },
  { id: "warm_list_index_error", topicId: "loops", requires: loops, question: "What happens?", code: "[10, 20, 30][3]", choices: ["IndexError", "30", "None"], answer: "IndexError", why: "Three items have positions 0, 1 and 2; there is no position 3." },
  { id: "warm_accumulate", topicId: "loops", requires: loops, question: "What does total hold at the end?", code: "total = 0\nfor n in [2, 3]:\n    total = total + n", choices: ["5", "3", "0"], answer: "5", why: "Each time round, the next number is added to the running total.", check: "total = 0\nfor n in [2, 3]:\n    total = total + n\nprint(total)" },
  { id: "warm_loop_count", topicId: "loops", requires: loops, question: "How many times does the body run?", code: 'for ch in "abc":\n    print(ch)', choices: ["3", "1", "abc"], answer: "3", why: "A loop over text visits each character once.", check: 'n = 0\nfor ch in "abc":\n    n += 1\nprint(n)' },
  { id: "warm_loop_colon", topicId: "loops", requires: loops, question: "What must end the for line?", code: "for n in numbers", choices: [":", ";", "{"], answer: ":", why: "A colon starts the block; the indented lines below are the body." },
  { id: "warm_while_end", topicId: "loops", requires: loops, question: "What does n hold when the loop ends?", code: "n = 3\nwhile n > 0:\n    n = n - 1", choices: ["0", "1", "-1"], answer: "0", why: "The loop stops as soon as n > 0 is False, which first happens at 0.", check: "n = 3\nwhile n > 0:\n    n = n - 1\nprint(n)" },
];

export function validateWarmUp(input: readonly unknown[] = items): WarmUpItem[] {
  const parsed = input.map((i) => warmUpSchema.parse(i));
  if (new Set(parsed.map((i) => i.id)).size !== parsed.length) throw new Error("Duplicate warm-up id");
  for (const i of parsed) if (new Set(i.choices).size !== 3 || !i.choices.includes(i.answer)) throw new Error(`Warm-up ${i.id}: the answer must be one of three distinct choices`);
  return parsed;
}
export const warmUpItems: readonly WarmUpItem[] = validateWarmUp();
