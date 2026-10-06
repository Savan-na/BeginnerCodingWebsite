import type { CurriculumDefinition } from "./schema/curriculum";

// Partial published registry; the frozen Loop/average inventory is reserved for M1.2.
export const curriculum = {
  "schemaVersion": 1,
  "version": 1,
  "scope": "m1.1-partial",
  "topics": [
    {
      "id": "python_foundations",
      "title": "Python Foundations"
    },
    {
      "id": "variables_arithmetic",
      "title": "Variables and Arithmetic"
    }
  ],
  "skills": [
    {
      "id": "python_read_assignment",
      "title": "Explain which name receives a value in an assignment.",
      "topicId": "python_foundations",
      "prerequisiteIds": [],
      "patternIds": [
        "assignment_then_output"
      ],
      "dimensions": [
        "concept",
        "execution"
      ]
    },
    {
      "id": "python_read_output",
      "title": "Identify the value a print action displays.",
      "topicId": "python_foundations",
      "prerequisiteIds": [
        "python_read_assignment"
      ],
      "patternIds": [
        "assignment_then_output"
      ],
      "dimensions": [
        "concept",
        "execution"
      ]
    },
    {
      "id": "python_predict_execution",
      "title": "Follow statements in order and predict their state or output.",
      "topicId": "python_foundations",
      "prerequisiteIds": [
        "python_read_assignment",
        "python_read_output"
      ],
      "patternIds": [
        "assignment_then_output",
        "combine_store_display"
      ],
      "dimensions": [
        "execution",
        "decomposition"
      ]
    },
    {
      "id": "identify_information_to_store",
      "title": "Distinguish given data, calculated values and output in a prompt.",
      "topicId": "variables_arithmetic",
      "prerequisiteIds": [
        "python_read_assignment"
      ],
      "patternIds": [
        "combine_store_display"
      ],
      "dimensions": [
        "concept",
        "decomposition"
      ]
    },
    {
      "id": "create_assignment",
      "title": "Express an identified value as an ordinary Python assignment.",
      "topicId": "variables_arithmetic",
      "prerequisiteIds": [
        "identify_information_to_store",
        "python_read_assignment"
      ],
      "patternIds": [
        "assignment_then_output",
        "combine_store_display"
      ],
      "dimensions": [
        "concept",
        "implementation",
        "debugging/transfer"
      ]
    },
    {
      "id": "update_value",
      "title": "Explain and implement replacing a variable's previous value.",
      "topicId": "variables_arithmetic",
      "prerequisiteIds": [
        "create_assignment",
        "python_predict_execution"
      ],
      "patternIds": [
        "assignment_then_output"
      ],
      "dimensions": [
        "concept",
        "execution",
        "implementation"
      ]
    },
    {
      "id": "trace_variable_state",
      "title": "Track a variable before and after an executed statement.",
      "topicId": "variables_arithmetic",
      "prerequisiteIds": [
        "update_value"
      ],
      "patternIds": [
        "assignment_then_output",
        "combine_store_display"
      ],
      "dimensions": [
        "execution",
        "debugging/transfer"
      ]
    },
    {
      "id": "store_calculated_result",
      "title": "Keep a calculated answer in a distinct named result before using it.",
      "topicId": "variables_arithmetic",
      "prerequisiteIds": [
        "create_assignment",
        "python_predict_execution"
      ],
      "patternIds": [
        "combine_store_display"
      ],
      "dimensions": [
        "concept",
        "decomposition",
        "implementation"
      ]
    },
    {
      "id": "print_result",
      "title": "Display the required result through the stated output contract.",
      "topicId": "variables_arithmetic",
      "prerequisiteIds": [
        "python_read_output",
        "create_assignment"
      ],
      "patternIds": [
        "assignment_then_output",
        "combine_store_display"
      ],
      "dimensions": [
        "concept",
        "execution",
        "implementation"
      ]
    }
  ],
  "compatibility": [
    {
      "id": "define_numeric_variables",
      "title": "Name numeric inputs",
      "specialisesSkillId": "create_assignment",
      "evidenceHandling": "retain-original-no-automatic-credit"
    },
    {
      "id": "display_variable",
      "title": "Display a stored variable",
      "specialisesSkillId": "print_result",
      "evidenceHandling": "retain-original-no-automatic-credit"
    }
  ],
  "patterns": [
    {
      "id": "assignment_then_output",
      "description": "Bind or update a value, then inspect or display it."
    },
    {
      "id": "combine_store_display",
      "description": "Two named inputs, binary calculation, distinct result storage, output."
    }
  ],
  "contexts": [
    {
      "id": "fixed_numbers",
      "title": "Two fixed numbers"
    },
    {
      "id": "named_values",
      "title": "Named value state"
    },
    {
      "id": "shopping_units",
      "title": "Unit price and quantity"
    },
    {
      "id": "travel_distance",
      "title": "Speed, time and distance"
    }
  ],
  "transfers": [
    {
      "sourceProblemId": "shopping_subtotal",
      "targetProblemId": "travel_distance",
      "patternId": "combine_store_display",
      "explanation": "Price times units becomes speed times time; units, roles, vocabulary and result purpose change while multiplication/storage/output remain."
    }
  ]
} satisfies CurriculumDefinition;
