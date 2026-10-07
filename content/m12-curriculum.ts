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
export const m12Curriculum = {
  ...foundation, version: 2, scope: "m1.2-content",
  topics: [...foundation.topics, ...[
  {
    "id": "loops",
    "title": "Loops"
  }
]],
  skills: [...foundation.skills.map((s) => ({...s,patternIds:patternsBySkill[s.id]})), ...loopSkills],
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
