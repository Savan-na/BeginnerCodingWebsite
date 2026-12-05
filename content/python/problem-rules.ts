/**
 * Which Python rules each problem shows (decision 0008 §2). Only the rules a problem practises or
 * needs are shown, never the whole reference. A Basics problem lists its own rule first.
 * Advanced problems declare theirs in their own content (`rules`).
 */
export const problemRules: Readonly<Record<string, readonly string[]>> = {
  // Combined workspace problems.
  add_two_numbers: ["store_value", "names", "arithmetic", "print"],
  shopping_subtotal: ["store_value", "arithmetic", "order", "print"],
  travel_distance: ["store_value", "arithmetic", "print"],
  average_marks_builtin: ["lists", "list_tools", "arithmetic", "store_value", "print"],
  average_temperatures_builtin: ["lists", "list_tools", "arithmetic", "store_value", "print"],
  temperature_iteration: ["lists", "for_loop", "indentation", "print"],
  student_marks_total: ["lists", "for_loop", "change_value", "indentation", "print"],
  cafe_sales_total: ["lists", "for_loop", "change_value", "indentation", "print"],
  collection_boundary_repair: ["lists", "range", "list_tools", "for_loop", "indentation"],
  weekly_savings_goal: ["store_value", "while_loop", "compare", "change_value", "indentation", "print"],
  tshirt_options: ["lists", "for_loop", "nested_loops", "indentation", "print"],
  name_badge: ["store_value", "string_methods", "f_strings", "slicing", "print"],
  room_areas: ["def_function", "parameters", "return_value", "arithmetic", "print"],
  library_loans: ["dictionaries", "change_value", "dict_loop", "tuples", "print"],
  double_entries: ["lists", "for_loop", "try_except", "indentation", "print"],
  bank_account: ["classes", "def_function", "parameters", "change_value", "print"],
  garden_fence: ["modules", "store_value", "arithmetic", "print"],
  // Basics: the problem's own rule first, then any rule its starter also relies on.
  basic_run_order: ["run_order", "print"],
  basic_store_value: ["store_value", "print"],
  basic_change_value: ["change_value", "store_value"],
  basic_valid_name: ["names", "store_value"],
  basic_arithmetic: ["arithmetic", "store_value"],
  basic_order: ["order", "arithmetic"],
  basic_print: ["print", "text"],
  basic_text: ["text", "print"],
  basic_list: ["lists", "print"],
  basic_pick_item: ["list_tools", "lists"],
  basic_for_loop: ["for_loop", "lists", "indentation"],
  basic_indentation: ["indentation", "for_loop"],
  basic_range: ["range", "for_loop"],
  basic_compare: ["compare", "print"],
  basic_equals: ["equals_vs_assign", "compare"],
  basic_if: ["if_statement", "compare", "indentation"],
  basic_else: ["else_clause", "if_statement"],
  basic_back_to_main: ["back_to_main", "if_statement", "indentation"],
  basic_while: ["while_loop", "change_value", "indentation"],
  basic_nested: ["nested_loops", "for_loop", "indentation"],
  basic_upper: ["string_methods", "print"],
  basic_slice: ["slicing", "text"],
  basic_f_string: ["f_strings", "text"],
  basic_def: ["def_function", "indentation"],
  basic_parameters: ["parameters", "def_function"],
  basic_return: ["return_value", "def_function"],
  basic_dict: ["dictionaries", "print"],
  basic_dict_loop: ["dict_loop", "dictionaries", "for_loop"],
  basic_tuple: ["tuples", "arithmetic"],
  basic_set: ["sets", "list_tools"],
  basic_try: ["try_except", "dictionaries"],
  basic_class: ["classes", "def_function"],
  basic_import: ["modules", "print"],
  basic_comment: ["comments", "print"],
};

export function rulesFor(problemId: string): readonly string[] | undefined {
  return problemRules[problemId];
}
