import { curriculum as foundation } from "./curriculum";
import type { CurriculumDefinition } from "./schema/curriculum";
const patternsBySkill: Record<string,string[]> = {
  "python_read_assignment": [
    "assignment_then_output"
  ],
  "python_read_output": [
    "assignment_then_output"
  ],
  "python_predict_execution": [
    "assignment_then_output",
    "combine_store_display"
  ],
  "identify_information_to_store": [
    "combine_store_display",
    "builtin_average_store_output"
  ],
  "create_assignment": [
    "assignment_then_output",
    "combine_store_display"
  ],
  "update_value": [
    "assignment_then_output",
    "accumulator_loop"
  ],
  "trace_variable_state": [
    "assignment_then_output",
    "combine_store_display",
    "accumulator_loop"
  ],
  "store_calculated_result": [
    "combine_store_display",
    "builtin_average_store_output",
    "accumulator_loop"
  ],
  "print_result": [
    "assignment_then_output",
    "combine_store_display",
    "builtin_average_store_output",
    "accumulator_loop"
  ]
};
const loopSkills: CurriculumDefinition["skills"] = [
  {
    "id": "recognise_repetition",
    "title": "Explain why “each” or “every” calls for repeated processing.",
    "topicId": "loops",
    "prerequisiteIds": [
      "python_predict_execution"
    ],
    "patternIds": [
      "repeated_collection_processing",
      "accumulator_loop"
    ],
    "dimensions": [
      "concept",
      "decomposition"
    ]
  },
  {
    "id": "identify_loop_start_stop_update",
    "title": "Identify first item/index, exclusive stopping boundary and progression in a bounded loop.",
    "topicId": "loops",
    "prerequisiteIds": [
      "recognise_repetition"
    ],
    "patternIds": [
      "repeated_collection_processing",
      "accumulator_loop",
      "loop_boundary_debugging"
    ],
    "dimensions": [
      "concept",
      "decomposition",
      "execution"
    ]
  },
  {
    "id": "trace_iterations",
    "title": "Track current item/index, executed body and state across iterations.",
    "topicId": "loops",
    "prerequisiteIds": [
      "identify_loop_start_stop_update",
      "trace_variable_state"
    ],
    "patternIds": [
      "repeated_collection_processing",
      "accumulator_loop",
      "loop_boundary_debugging"
    ],
    "dimensions": [
      "execution",
      "debugging/transfer"
    ]
  },
  {
    "id": "collection_iteration",
    "title": "Identify a collection and process its elements one at a time.",
    "topicId": "loops",
    "prerequisiteIds": [
      "recognise_repetition",
      "python_read_output"
    ],
    "patternIds": [
      "repeated_collection_processing",
      "accumulator_loop"
    ],
    "dimensions": [
      "concept",
      "decomposition",
      "implementation"
    ]
  },
  {
    "id": "construct_loop",
    "title": "Build a bounded loop whose body performs the required repeated action.",
    "topicId": "loops",
    "prerequisiteIds": [
      "collection_iteration",
      "identify_loop_start_stop_update",
      "trace_iterations"
    ],
    "patternIds": [
      "repeated_collection_processing",
      "accumulator_loop"
    ],
    "dimensions": [
      "decomposition",
      "implementation",
      "debugging/transfer"
    ]
  },
  {
    "id": "accumulator_update",
    "title": "Initialise a total once and add each item to its previous value inside the loop.",
    "topicId": "loops",
    "prerequisiteIds": [
      "construct_loop",
      "update_value",
      "store_calculated_result"
    ],
    "patternIds": [
      "accumulator_loop"
    ],
    "dimensions": [
      "concept",
      "execution",
      "implementation",
      "debugging/transfer"
    ]
  },
  {
    "id": "detect_boundary_error",
    "title": "Use code, indices and execution evidence to locate and repair an extra iteration.",
    "topicId": "loops",
    "prerequisiteIds": [
      "construct_loop",
      "trace_iterations"
    ],
    "patternIds": [
      "loop_boundary_debugging"
    ],
    "dimensions": [
      "execution",
      "debugging/transfer"
    ]
  },
  {
    "id": "transfer_repetition_pattern",
    "title": "Rebuild and explain a learned repetition pattern in a meaningfully different setting.",
    "topicId": "loops",
    "prerequisiteIds": [
      "accumulator_update",
      "detect_boundary_error"
    ],
    "patternIds": [
      "accumulator_loop"
    ],
    "dimensions": [
      "decomposition",
      "implementation",
      "debugging/transfer"
    ]
  }
];
// Decision 0008: while loops, the first Combined problem of the broader topics.
loopSkills.push({
  "id": "construct_while_loop",
  "title": "Repeat while a condition holds, and change what it tests so the loop ends after an unknown number of repetitions.",
  "topicId": "loops",
  "prerequisiteIds": [
    "identify_loop_start_stop_update",
    "accumulator_update"
  ],
  "patternIds": [
    "conditional_repetition"
  ],
  "dimensions": [
    "concept",
    "implementation",
    "execution"
  ]
});
// Decision 0008 stage 5: Combined template problems for the broader topics.
const broaderSkills: CurriculumDefinition["skills"] = [
  {
    "id": "construct_nested_loop",
    "title": "Place one loop inside another, so the inner loop runs fully for every repetition of the outer loop.",
    "topicId": "loops",
    "prerequisiteIds": [
      "construct_loop",
      "collection_iteration"
    ],
    "patternIds": [
      "nested_repetition"
    ],
    "dimensions": [
      "concept",
      "implementation",
      "execution"
    ]
  },
  {
    "id": "use_string_methods",
    "title": "Call string methods, keep their new results, slice text and build text with f-strings.",
    "topicId": "python_foundations",
    "prerequisiteIds": [
      "create_assignment",
      "print_result"
    ],
    "patternIds": [
      "text_transformation"
    ],
    "dimensions": [
      "concept",
      "implementation",
      "execution"
    ]
  },
  {
    "id": "define_call_function",
    "title": "Define a function with parameters that returns a result, and call it with different values.",
    "topicId": "python_foundations",
    "prerequisiteIds": [
      "store_calculated_result",
      "print_result"
    ],
    "patternIds": [
      "reusable_calculation"
    ],
    "dimensions": [
      "concept",
      "implementation",
      "execution"
    ]
  },
  {
    "id": "use_dictionary",
    "title": "Store values under keys, change and add them through keys, and loop over (key, value) tuples.",
    "topicId": "python_foundations",
    "prerequisiteIds": [
      "update_value",
      "collection_iteration"
    ],
    "patternIds": [
      "keyed_records"
    ],
    "dimensions": [
      "concept",
      "implementation",
      "execution"
    ]
  },
  {
    "id": "handle_exception",
    "title": "Guard a step that can fail with try and except, so the program reports the problem and carries on.",
    "topicId": "python_foundations",
    "prerequisiteIds": [
      "collection_iteration",
      "python_predict_execution"
    ],
    "patternIds": [
      "guarded_conversion"
    ],
    "dimensions": [
      "concept",
      "implementation",
      "execution"
    ]
  },
  {
    "id": "define_class",
    "title": "Define a class whose methods keep and change values on self, then create and use an object.",
    "topicId": "python_foundations",
    "prerequisiteIds": [
      "define_call_function",
      "update_value"
    ],
    "patternIds": [
      "object_state"
    ],
    "dimensions": [
      "concept",
      "implementation",
      "execution"
    ]
  },
  {
    "id": "import_module",
    "title": "Import a standard module and use its tools through the module's name.",
    "topicId": "python_foundations",
    "prerequisiteIds": [
      "store_calculated_result",
      "print_result"
    ],
    "patternIds": [
      "library_tools"
    ],
    "dimensions": [
      "concept",
      "implementation",
      "execution"
    ]
  }
];
export const m12Curriculum = {
  ...foundation, version: 2, scope: "m1.2-content",
  topics: [...foundation.topics, ...[
  {
    "id": "loops",
    "title": "Loops"
  }
]],
  skills: [...foundation.skills.map((s) => ({...s,patternIds:patternsBySkill[s.id]})), ...loopSkills, ...broaderSkills],
  patterns: [...foundation.patterns, ...[
  {
    "id": "repeated_collection_processing",
    "description": "Visit every element of a fixed collection and perform one body action per element."
  },
  {
    "id": "accumulator_loop",
    "description": "Initialise once, explicitly accumulate each item, then display the stored total."
  },
  {
    "id": "loop_boundary_debugging",
    "description": "Inspect a proven indexed range and repair an extra collection position."
  },
  {
    "id": "conditional_repetition",
    "description": "Repeat while a condition holds; the body changes what the condition tests, so repetition ends after a count not known in advance."
  },
  {
    "id": "nested_repetition",
    "description": "Repeat an inner loop fully for every repetition of an outer loop."
  },
  {
    "id": "text_transformation",
    "description": "Store the new strings that methods return, then slice and format them."
  },
  {
    "id": "reusable_calculation",
    "description": "Define a calculation once as a function and call it with different arguments."
  },
  {
    "id": "keyed_records",
    "description": "Keep values under keys, change them through keys and iterate over key-value pairs."
  },
  {
    "id": "guarded_conversion",
    "description": "Try a conversion that can fail and handle the specific error so processing continues."
  },
  {
    "id": "object_state",
    "description": "Keep values on an object and change them through its methods."
  },
  {
    "id": "library_tools",
    "description": "Import a standard module and use its tools through the module name."
  },
  {
    "id": "builtin_average_store_output",
    "description": "Non-empty collection to builtin sum/count, stored division and output."
  }
]],
  contexts: [...foundation.contexts, ...[
  {
    "id": "temperature_readings",
    "title": "Ordered temperature readings"
  },
  {
    "id": "student_marks",
    "title": "Student assessment marks"
  },
  {
    "id": "library_book_pages",
    "title": "Page counts and collection indices"
  },
  {
    "id": "weekly_savings",
    "title": "Weekly savings towards a goal"
  },
  {
    "id": "tshirt_shop",
    "title": "T-shirt sizes and colours"
  },
  {
    "id": "event_badges",
    "title": "Name badges from sign-up forms"
  },
  {
    "id": "room_planning",
    "title": "Room measurements"
  },
  {
    "id": "library_loans",
    "title": "Books on loan per reader"
  },
  {
    "id": "form_entries",
    "title": "Numbers typed into a form"
  },
  {
    "id": "savings_account",
    "title": "A bank account's deposits"
  },
  {
    "id": "garden_plot",
    "title": "Fencing a square garden"
  },
  {
    "id": "cafe_daily_sales",
    "title": "Sales totals for different days"
  }
]],
  transfers: [...foundation.transfers, ...[
  {
    "sourceProblemId": "student_marks_total",
    "targetProblemId": "cafe_sales_total",
    "patternId": "accumulator_loop",
    "explanation": "Student marks become sales for different days, changing quantity meanings and result purpose while explicit accumulation remains."
  },
  {
    "sourceProblemId": "average_marks_builtin",
    "targetProblemId": "average_temperatures_builtin",
    "patternId": "builtin_average_store_output",
    "explanation": "Assessment marks become environmental temperature measurements; total/count/division/storage are explained in a different context."
  }
]],
} satisfies CurriculumDefinition;
