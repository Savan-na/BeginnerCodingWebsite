import type { MicroDefinition } from "../schema/micro";

// Frozen inventory contracts; no generated variants or curriculum inside renderers.
export const foundationVariableMicros: MicroDefinition[] = [
  {
    "schemaVersion": 1,
    "version": 1,
    "id": "micro_py_assignment_role",
    "topicId": "python_foundations",
    "primarySkillId": "python_read_assignment",
    "secondarySkillIds": [],
    "form": "Quick Select",
    "prompt": "In `score = 7`, which name receives the value?",
    "expectedAction": "Select the receiving name from score/7/print distractors.",
    "feedback": {
      "correct": "Explain name \u2190 value; assignment is not an output action.",
      "incorrect": "Inspect the relevant roles or state transition and try again. Explain name \u2190 value; assignment is not an output action."
    },
    "dimension": "concept",
    "prerequisiteIds": [],
    "patternId": "assignment_then_output",
    "contextId": "named_values",
    "timedPulseEligible": true,
    "pulseRequiresPriorUntimedPractice": true,
    "placement": [
      "before",
      "after"
    ],
    "fields": [
      {
        "id": "name",
        "label": "Receiving name",
        "choices": [
          "score",
          "7",
          "print"
        ]
      }
    ],
    "answer": {
      "kind": "fields",
      "expected": {
        "name": "score"
      }
    },
    "fixture": {
      "source": "score = 7",
      "requiredForCheck": false
    }
  },
  {
    "schemaVersion": 1,
    "version": 1,
    "id": "micro_py_print_value",
    "topicId": "python_foundations",
    "primarySkillId": "python_read_output",
    "secondarySkillIds": [
      "python_predict_execution"
    ],
    "form": "Prediction",
    "prompt": "`score = 7` followed by `print(score)`: what appears?",
    "expectedAction": "Predict one output value.",
    "feedback": {
      "correct": "Connect print's argument to its current stored value.",
      "incorrect": "Inspect the relevant roles or state transition and try again. Connect print's argument to its current stored value."
    },
    "dimension": "execution",
    "prerequisiteIds": [
      "python_read_assignment",
      "python_read_output"
    ],
    "patternId": "assignment_then_output",
    "contextId": "named_values",
    "timedPulseEligible": true,
    "pulseRequiresPriorUntimedPractice": true,
    "placement": [
      "before",
      "after"
    ],
    "fields": [
      {
        "id": "value",
        "label": "Printed value",
        "choices": []
      }
    ],
    "answer": {
      "kind": "fields",
      "expected": {
        "value": "7"
      },
      "numericFieldIds": [
        "value"
      ]
    },
    "fixture": {
      "source": "score = 7\nprint(score)",
      "requiredForCheck": false
    }
  },
  {
    "schemaVersion": 1,
    "version": 1,
    "id": "micro_py_statement_order",
    "topicId": "python_foundations",
    "primarySkillId": "python_predict_execution",
    "secondarySkillIds": [
      "python_read_assignment"
    ],
    "form": "Sequence",
    "prompt": "Order \u201cgive score value 7\u201d and \u201cdisplay score\u201d so the value exists when used.",
    "expectedAction": "Order two authored statement/action cards.",
    "feedback": {
      "correct": "Explain definition-before-use dependency, not a preferred layout.",
      "incorrect": "Inspect the relevant roles or state transition and try again. Explain definition-before-use dependency, not a preferred layout."
    },
    "dimension": "decomposition",
    "prerequisiteIds": [
      "python_read_assignment",
      "python_read_output"
    ],
    "patternId": "assignment_then_output",
    "contextId": "named_values",
    "timedPulseEligible": false,
    "pulseRequiresPriorUntimedPractice": true,
    "placement": [
      "before",
      "after"
    ],
    "fields": [
      {
        "id": "assign",
        "label": "Give score value 7",
        "choices": []
      },
      {
        "id": "print",
        "label": "Display score",
        "choices": []
      }
    ],
    "answer": {
      "kind": "order",
      "cardIds": [
        "assign",
        "print"
      ],
      "before": [
        [
          "assign",
          "print"
        ]
      ]
    }
  },
  {
    "schemaVersion": 1,
    "version": 1,
    "id": "micro_py_two_assignments",
    "topicId": "python_foundations",
    "primarySkillId": "python_predict_execution",
    "secondarySkillIds": [
      "python_read_assignment"
    ],
    "form": "Prediction",
    "prompt": "`score = 7`, then `score = 9`: what does score hold afterwards?",
    "expectedAction": "Predict final state.",
    "feedback": {
      "correct": "Show replacement in statement order. No arithmetic is implied by assignment.",
      "incorrect": "Inspect the relevant roles or state transition and try again. Show replacement in statement order. No arithmetic is implied by assignment."
    },
    "dimension": "execution",
    "prerequisiteIds": [
      "python_read_assignment"
    ],
    "patternId": "assignment_then_output",
    "contextId": "named_values",
    "timedPulseEligible": true,
    "pulseRequiresPriorUntimedPractice": true,
    "placement": [
      "before",
      "after"
    ],
    "fields": [
      {
        "id": "value",
        "label": "Final score",
        "choices": []
      }
    ],
    "answer": {
      "kind": "fields",
      "expected": {
        "value": "9"
      },
      "numericFieldIds": [
        "value"
      ]
    },
    "fixture": {
      "source": "score = 7\nscore = 9",
      "requiredForCheck": false
    }
  },
  {
    "schemaVersion": 1,
    "version": 1,
    "id": "micro_py_output_mapping",
    "topicId": "python_foundations",
    "primarySkillId": "python_read_output",
    "secondarySkillIds": [
      "python_read_assignment"
    ],
    "form": "Keyword Mapping",
    "prompt": "Match \u201ckeep the value under score\u201d and \u201cshow score\u201d to assignment/output cards.",
    "expectedAction": "Make two phrase-to-role links.",
    "feedback": {
      "correct": "Distinguish storing from displaying using the same named value.",
      "incorrect": "Inspect the relevant roles or state transition and try again. Distinguish storing from displaying using the same named value."
    },
    "dimension": "concept",
    "prerequisiteIds": [
      "python_read_assignment"
    ],
    "patternId": "assignment_then_output",
    "contextId": "named_values",
    "timedPulseEligible": false,
    "pulseRequiresPriorUntimedPractice": true,
    "placement": [
      "before",
      "after"
    ],
    "fields": [
      {
        "id": "keep",
        "label": "Keep the value under score",
        "choices": [
          "assignment",
          "output"
        ]
      },
      {
        "id": "show",
        "label": "Show score",
        "choices": [
          "assignment",
          "output"
        ]
      }
    ],
    "answer": {
      "kind": "fields",
      "expected": {
        "keep": "assignment",
        "show": "output"
      }
    }
  },
  {
    "schemaVersion": 1,
    "version": 1,
    "id": "micro_var_stored_information",
    "topicId": "variables_arithmetic",
    "primarySkillId": "identify_information_to_store",
    "secondarySkillIds": [],
    "form": "Quick Select",
    "prompt": "A notebook costs 4 dollars and 3 are bought; select given inputs versus calculated subtotal.",
    "expectedAction": "Mark price/quantity as given data, subtotal as calculated.",
    "feedback": {
      "correct": "Separate information already supplied from the answer to create.",
      "incorrect": "Inspect the relevant roles or state transition and try again. Separate information already supplied from the answer to create."
    },
    "dimension": "concept",
    "prerequisiteIds": [
      "python_read_assignment"
    ],
    "patternId": "combine_store_display",
    "contextId": "shopping_units",
    "timedPulseEligible": true,
    "pulseRequiresPriorUntimedPractice": true,
    "placement": [
      "before",
      "after"
    ],
    "fields": [
      {
        "id": "price",
        "label": "Price",
        "choices": [
          "given",
          "calculated"
        ]
      },
      {
        "id": "quantity",
        "label": "Quantity",
        "choices": [
          "given",
          "calculated"
        ]
      },
      {
        "id": "subtotal",
        "label": "Subtotal",
        "choices": [
          "given",
          "calculated"
        ]
      }
    ],
    "answer": {
      "kind": "fields",
      "expected": {
        "price": "given",
        "quantity": "given",
        "subtotal": "calculated"
      }
    }
  },
  {
    "schemaVersion": 1,
    "version": 1,
    "id": "micro_var_calculation_mapping",
    "topicId": "variables_arithmetic",
    "primarySkillId": "store_calculated_result",
    "secondarySkillIds": [
      "identify_information_to_store"
    ],
    "form": "Keyword Mapping",
    "prompt": "Map \u201cunit price\u201d, \u201cquantity\u201d, \u201ccalculate subtotal\u201d, \u201cstore subtotal\u201d in the notebook prompt.",
    "expectedAction": "Link to input/input/multiply/store operations.",
    "feedback": {
      "correct": "Calculation words require multiplication here; calculating and keeping are different actions.",
      "incorrect": "Inspect the relevant roles or state transition and try again. Calculation words require multiplication here; calculating and keeping are different actions."
    },
    "dimension": "decomposition",
    "prerequisiteIds": [
      "identify_information_to_store",
      "python_predict_execution"
    ],
    "patternId": "combine_store_display",
    "contextId": "shopping_units",
    "timedPulseEligible": false,
    "pulseRequiresPriorUntimedPractice": true,
    "placement": [
      "before",
      "after"
    ],
    "fields": [
      {
        "id": "price",
        "label": "Unit price",
        "choices": [
          "input",
          "multiply",
          "store"
        ]
      },
      {
        "id": "quantity",
        "label": "Quantity",
        "choices": [
          "input",
          "multiply",
          "store"
        ]
      },
      {
        "id": "calculate",
        "label": "Calculate subtotal",
        "choices": [
          "input",
          "multiply",
          "store"
        ]
      },
      {
        "id": "store",
        "label": "Store subtotal",
        "choices": [
          "input",
          "multiply",
          "store"
        ]
      }
    ],
    "answer": {
      "kind": "fields",
      "expected": {
        "price": "input",
        "quantity": "input",
        "calculate": "multiply",
        "store": "store"
      }
    }
  },
  {
    "schemaVersion": 1,
    "version": 1,
    "id": "micro_var_input_process_output",
    "topicId": "variables_arithmetic",
    "primarySkillId": "store_calculated_result",
    "secondarySkillIds": [
      "create_assignment",
      "print_result"
    ],
    "form": "Sequence",
    "prompt": "Order two named inputs, stored multiplication, and output of subtotal.",
    "expectedAction": "Arrange four reasoning cards.",
    "feedback": {
      "correct": "Explain dependencies while accepting harmless input reordering.",
      "incorrect": "Inspect the relevant roles or state transition and try again. Explain dependencies while accepting harmless input reordering."
    },
    "dimension": "decomposition",
    "prerequisiteIds": [
      "identify_information_to_store",
      "python_predict_execution"
    ],
    "patternId": "combine_store_display",
    "contextId": "shopping_units",
    "timedPulseEligible": false,
    "pulseRequiresPriorUntimedPractice": true,
    "placement": [
      "before",
      "after"
    ],
    "fields": [
      {
        "id": "first",
        "label": "Name unit price",
        "choices": []
      },
      {
        "id": "second",
        "label": "Name quantity",
        "choices": []
      },
      {
        "id": "store",
        "label": "Multiply and store subtotal",
        "choices": []
      },
      {
        "id": "output",
        "label": "Print stored subtotal",
        "choices": []
      }
    ],
    "answer": {
      "kind": "order",
      "cardIds": [
        "first",
        "second",
        "store",
        "output"
      ],
      "before": [
        [
          "first",
          "store"
        ],
        [
          "second",
          "store"
        ],
        [
          "store",
          "output"
        ]
      ]
    }
  },
  {
    "schemaVersion": 1,
    "version": 1,
    "id": "micro_var_reassigned_value",
    "topicId": "variables_arithmetic",
    "primarySkillId": "update_value",
    "secondarySkillIds": [
      "trace_variable_state"
    ],
    "form": "Prediction",
    "prompt": "`count = 3`, then `count = count + 2`: what is count now?",
    "expectedAction": "Predict updated value.",
    "feedback": {
      "correct": "Evaluate the right side using old state, then replace count.",
      "incorrect": "Inspect the relevant roles or state transition and try again. Evaluate the right side using old state, then replace count."
    },
    "dimension": "execution",
    "prerequisiteIds": [
      "python_read_assignment",
      "python_predict_execution"
    ],
    "patternId": "assignment_then_output",
    "contextId": "named_values",
    "timedPulseEligible": true,
    "pulseRequiresPriorUntimedPractice": true,
    "placement": [
      "before",
      "after"
    ],
    "fields": [
      {
        "id": "value",
        "label": "Updated count",
        "choices": []
      }
    ],
    "answer": {
      "kind": "fields",
      "expected": {
        "value": "5"
      },
      "numericFieldIds": [
        "value"
      ]
    },
    "fixture": {
      "source": "count = 3\ncount = count + 2",
      "requiredForCheck": false
    }
  },
  {
    "schemaVersion": 1,
    "version": 1,
    "id": "micro_var_direct_print_storage",
    "topicId": "variables_arithmetic",
    "primarySkillId": "store_calculated_result",
    "secondarySkillIds": [
      "print_result"
    ],
    "form": "Quick Select",
    "prompt": "Compare a named-input direct print with a stored-subtotal assignment then print. Which keeps the answer for later use?",
    "expectedAction": "Choose the stored-result form and identify its result name.",
    "feedback": {
      "correct": "Both may display 12; only one practises the declared stored-result concept.",
      "incorrect": "Inspect the relevant roles or state transition and try again. Both may display 12; only one practises the declared stored-result concept."
    },
    "dimension": "concept",
    "prerequisiteIds": [
      "python_read_output",
      "identify_information_to_store",
      "python_predict_execution"
    ],
    "patternId": "combine_store_display",
    "contextId": "shopping_units",
    "timedPulseEligible": false,
    "pulseRequiresPriorUntimedPractice": true,
    "placement": [
      "before",
      "after"
    ],
    "fields": [
      {
        "id": "form",
        "label": "Which form stores the answer?",
        "choices": [
          "direct",
          "stored"
        ]
      },
      {
        "id": "name",
        "label": "Result name",
        "choices": []
      }
    ],
    "answer": {
      "kind": "fields",
      "expected": {
        "form": "stored",
        "name": "subtotal"
      }
    },
    "fixture": {
      "source": "unit_price = 4\nquantity = 3\n# Direct form: print(unit_price * quantity)\nsubtotal = unit_price * quantity\nprint(subtotal)",
      "requiredForCheck": false
    }
  },
  {
    "schemaVersion": 1,
    "version": 1,
    "id": "micro_var_arithmetic_state",
    "topicId": "variables_arithmetic",
    "primarySkillId": "trace_variable_state",
    "secondarySkillIds": [
      "update_value",
      "store_calculated_result"
    ],
    "form": "Manipulation",
    "prompt": "Fixture `x = 2`, `y = 3`, `total = x + y`, `x = 4`; change final x to 8 and inspect total.",
    "expectedAction": "Change the bounded value using accessible controls, run/inspect, report total.",
    "feedback": {
      "correct": "A previous calculation is not recomputed automatically when an input later changes.",
      "incorrect": "Inspect the relevant roles or state transition and try again. A previous calculation is not recomputed automatically when an input later changes."
    },
    "dimension": "execution",
    "prerequisiteIds": [
      "update_value",
      "python_predict_execution"
    ],
    "patternId": "combine_store_display",
    "contextId": "named_values",
    "timedPulseEligible": false,
    "pulseRequiresPriorUntimedPractice": true,
    "placement": [
      "before",
      "after"
    ],
    "fields": [
      {
        "id": "edit",
        "label": "Final x value",
        "choices": [
          "4",
          "8"
        ]
      },
      {
        "id": "total",
        "label": "Stored total",
        "choices": []
      }
    ],
    "answer": {
      "kind": "fields",
      "expected": {
        "edit": "8",
        "total": "5"
      },
      "numericFieldIds": [
        "total"
      ]
    },
    "fixture": {
      "source": "x = 2\ny = 3\ntotal = x + y\nx = __VALUE__",
      "requiredForCheck": true,
      "editableValue": {
        "fieldId": "edit",
        "token": "__VALUE__",
        "allowed": [
          "4",
          "8"
        ]
      }
    }
  },
  {
    "schemaVersion": 1,
    "version": 1,
    "id": "micro_var_assignment_before_use",
    "topicId": "variables_arithmetic",
    "primarySkillId": "create_assignment",
    "secondarySkillIds": [
      "python_predict_execution"
    ],
    "form": "Bug Hunt",
    "prompt": "Fixed program prints total before `total = 9` exists. Inspect its actual NameError.",
    "expectedAction": "Select the blocking use and order assignment before print.",
    "feedback": {
      "correct": "Establish the value before its use; no general typo guessing or Conditions syntax.",
      "incorrect": "Inspect the relevant roles or state transition and try again. Establish the value before its use; no general typo guessing or Conditions syntax."
    },
    "dimension": "debugging/transfer",
    "prerequisiteIds": [
      "python_read_assignment",
      "python_read_output"
    ],
    "patternId": "assignment_then_output",
    "contextId": "named_values",
    "timedPulseEligible": false,
    "pulseRequiresPriorUntimedPractice": true,
    "placement": [
      "before",
      "after"
    ],
    "fields": [
      {
        "id": "line",
        "label": "Blocking use",
        "choices": [
          "1",
          "2"
        ]
      },
      {
        "id": "fix",
        "label": "Required correction",
        "choices": [
          "assignment-before-print",
          "print-before-assignment"
        ]
      }
    ],
    "answer": {
      "kind": "fields",
      "expected": {
        "line": "1",
        "fix": "assignment-before-print"
      }
    },
    "fixture": {
      "source": "print(total)\ntotal = 9",
      "requiredForCheck": true
    }
  }
] satisfies MicroDefinition[];
