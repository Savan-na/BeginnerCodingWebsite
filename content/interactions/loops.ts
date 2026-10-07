import type { MicroDefinition } from "../schema/micro";
export const loopMicros: MicroDefinition[] = [
  {
    "schemaVersion": 1,
    "version": 1,
    "id": "micro_loop_repetition_mapping",
    "topicId": "loops",
    "primarySkillId": "recognise_repetition",
    "secondarySkillIds": [
      "collection_iteration"
    ],
    "form": "Keyword Mapping",
    "prompt": "“Process every student mark”: map every, marks and process to loop/collection/body.",
    "expectedAction": "Link three phrases to their roles.",
    "feedback": {
      "correct": "Connect language to repeated structure, not one copied action per mark.",
      "incorrect": "Inspect the relevant item, state or excluded boundary and try again. Connect language to repeated structure, not one copied action per mark."
    },
    "dimension": "decomposition",
    "prerequisiteIds": [
      "python_predict_execution"
    ],
    "patternId": "repeated_collection_processing",
    "contextId": "student_marks",
    "timedPulseEligible": false,
    "pulseRequiresPriorUntimedPractice": true,
    "placement": [
      "before",
      "after"
    ],
    "fields": [
      {
        "id": "every",
        "label": "Every",
        "choices": [
          "collection",
          "repetition",
          "output"
        ]
      },
      {
        "id": "marks",
        "label": "Marks",
        "choices": [
          "body action",
          "collection",
          "repetition"
        ]
      },
      {
        "id": "process",
        "label": "Process",
        "choices": [
          "repetition",
          "body action",
          "collection"
        ]
      }
    ],
    "answer": {
      "kind": "fields",
      "expected": {
        "every": "repetition",
        "marks": "collection",
        "process": "body action"
      }
    }
  },
  {
    "schemaVersion": 1,
    "version": 1,
    "id": "micro_loop_collection_choice",
    "topicId": "loops",
    "primarySkillId": "collection_iteration",
    "secondarySkillIds": [
      "recognise_repetition"
    ],
    "form": "Quick Select",
    "prompt": "Which construct visits each of `[18, 21, 19]`: item iteration, print the list once, or inspect one element?",
    "expectedAction": "Select item iteration.",
    "feedback": {
      "correct": "Each element gets a body action; printing a collection once is different.",
      "incorrect": "Inspect the relevant item, state or excluded boundary and try again. Each element gets a body action; printing a collection once is different."
    },
    "dimension": "concept",
    "prerequisiteIds": [
      "recognise_repetition",
      "python_read_output"
    ],
    "patternId": "repeated_collection_processing",
    "contextId": "temperature_readings",
    "timedPulseEligible": true,
    "pulseRequiresPriorUntimedPractice": true,
    "placement": [
      "before",
      "after"
    ],
    "fields": [
      {
        "id": "construct",
        "label": "Construct",
        "choices": [
          "print the list once",
          "item iteration",
          "inspect one element"
        ]
      }
    ],
    "answer": {
      "kind": "fields",
      "expected": {
        "construct": "item iteration"
      }
    }
  },
  {
    "schemaVersion": 1,
    "version": 1,
    "id": "micro_loop_range_progression",
    "topicId": "loops",
    "primarySkillId": "identify_loop_start_stop_update",
    "secondarySkillIds": [
      "python_predict_execution"
    ],
    "form": "Quick Select",
    "prompt": "For `range(0, 3)`, choose start, excluded stop and index progression.",
    "expectedAction": "Select the tuple/cards describing all three.",
    "feedback": {
      "correct": "Explain exclusive stop and automatic progression without a while/conditional topic.",
      "incorrect": "Inspect the relevant item, state or excluded boundary and try again. Explain exclusive stop and automatic progression without a while/conditional topic."
    },
    "dimension": "concept",
    "prerequisiteIds": [
      "recognise_repetition"
    ],
    "patternId": "repeated_collection_processing",
    "contextId": "library_book_pages",
    "timedPulseEligible": true,
    "pulseRequiresPriorUntimedPractice": true,
    "placement": [
      "before",
      "after"
    ],
    "fields": [
      {
        "id": "start",
        "label": "Start",
        "choices": [
          "0",
          "1",
          "3"
        ]
      },
      {
        "id": "stop",
        "label": "Excluded stop",
        "choices": [
          "2 included",
          "3 excluded",
          "3 included"
        ]
      },
      {
        "id": "progression",
        "label": "Progression",
        "choices": [
          "1",
          "2",
          "manual update required"
        ]
      },
      {
        "id": "indices",
        "label": "Indices",
        "choices": [
          "0,1,2",
          "0,1,2,3",
          "1,2,3"
        ]
      }
    ],
    "answer": {
      "kind": "fields",
      "expected": {
        "start": "0",
        "stop": "3 excluded",
        "progression": "1",
        "indices": "0,1,2"
      }
    }
  },
  {
    "schemaVersion": 1,
    "version": 1,
    "id": "micro_loop_iteration_state",
    "topicId": "loops",
    "primarySkillId": "trace_iterations",
    "secondarySkillIds": [
      "collection_iteration"
    ],
    "form": "Prediction",
    "prompt": "Loop over `[18, 21, 19]` printing the item. What is current item at the second body execution?",
    "expectedAction": "Predict current item and next displayed value.",
    "feedback": {
      "correct": "Tie one iteration to one collection element; use actual replay to resolve a wrong prediction.",
      "incorrect": "Inspect the relevant item, state or excluded boundary and try again. Tie one iteration to one collection element; use actual replay to resolve a wrong prediction."
    },
    "dimension": "execution",
    "prerequisiteIds": [
      "collection_iteration",
      "identify_loop_start_stop_update",
      "trace_variable_state"
    ],
    "patternId": "repeated_collection_processing",
    "contextId": "temperature_readings",
    "timedPulseEligible": false,
    "pulseRequiresPriorUntimedPractice": true,
    "placement": [
      "before",
      "after"
    ],
    "fields": [
      {
        "id": "item",
        "label": "Current item",
        "choices": []
      },
      {
        "id": "output",
        "label": "Next displayed value",
        "choices": []
      }
    ],
    "answer": {
      "kind": "fields",
      "expected": {
        "item": "21",
        "output": "21"
      },
      "numericFieldIds": [
        "item",
        "output"
      ]
    },
    "fixture": {
      "source": "readings = [18, 21, 19]\nfor reading in readings:\n    print(reading)",
      "requiredForCheck": false
    }
  },
  {
    "schemaVersion": 1,
    "version": 1,
    "id": "micro_loop_accumulator_trace",
    "topicId": "loops",
    "primarySkillId": "accumulator_update",
    "secondarySkillIds": [
      "trace_iterations",
      "trace_variable_state"
    ],
    "form": "Prediction",
    "prompt": "With total initially 0, process marks `[12, 15, 18]`; predict total around the second update.",
    "expectedAction": "Enter before/after state pair.",
    "feedback": {
      "correct": "Add to previous total, not reset; explain pre-line versus post-update state.",
      "incorrect": "Inspect the relevant item, state or excluded boundary and try again. Add to previous total, not reset; explain pre-line versus post-update state."
    },
    "dimension": "execution",
    "prerequisiteIds": [
      "trace_iterations",
      "update_value",
      "store_calculated_result"
    ],
    "patternId": "accumulator_loop",
    "contextId": "student_marks",
    "timedPulseEligible": false,
    "pulseRequiresPriorUntimedPractice": true,
    "placement": [
      "before",
      "after"
    ],
    "fields": [
      {
        "id": "before",
        "label": "Before second update",
        "choices": []
      },
      {
        "id": "after",
        "label": "After second update",
        "choices": []
      }
    ],
    "answer": {
      "kind": "fields",
      "expected": {
        "before": "12",
        "after": "27"
      },
      "numericFieldIds": [
        "before",
        "after"
      ]
    },
    "fixture": {
      "source": "marks = [12, 15, 18]\ntotal = 0\nfor mark in marks:\n    total += mark\nprint(total)",
      "requiredForCheck": false
    }
  },
  {
    "schemaVersion": 1,
    "version": 1,
    "id": "micro_loop_reasoning_order",
    "topicId": "loops",
    "primarySkillId": "construct_loop",
    "secondarySkillIds": [
      "accumulator_update",
      "recognise_repetition"
    ],
    "form": "Sequence",
    "prompt": "Order collection setup, total zero, repeat for each mark, update total, and output final total.",
    "expectedAction": "Arrange five reasoning cards.",
    "feedback": {
      "correct": "Distinguish once-only setup, repeated body and once-only result.",
      "incorrect": "Inspect the relevant item, state or excluded boundary and try again. Distinguish once-only setup, repeated body and once-only result."
    },
    "dimension": "decomposition",
    "prerequisiteIds": [
      "recognise_repetition",
      "collection_iteration",
      "trace_iterations",
      "update_value"
    ],
    "patternId": "accumulator_loop",
    "contextId": "student_marks",
    "timedPulseEligible": false,
    "pulseRequiresPriorUntimedPractice": true,
    "placement": [
      "before",
      "after"
    ],
    "fields": [
      {
        "id": "collection",
        "label": "Set up the collection",
        "choices": []
      },
      {
        "id": "initial",
        "label": "Initialise total to zero once",
        "choices": []
      },
      {
        "id": "loop",
        "label": "Repeat for each mark",
        "choices": []
      },
      {
        "id": "update",
        "label": "Update total inside the loop",
        "choices": []
      },
      {
        "id": "output",
        "label": "Display final total after the loop",
        "choices": []
      }
    ],
    "answer": {
      "kind": "order",
      "cardIds": [
        "collection",
        "initial",
        "loop",
        "update",
        "output"
      ],
      "before": [
        [
          "collection",
          "loop"
        ],
        [
          "initial",
          "loop"
        ],
        [
          "loop",
          "update"
        ],
        [
          "update",
          "output"
        ]
      ]
    }
  },
  {
    "schemaVersion": 1,
    "version": 1,
    "id": "micro_loop_boundary_defect",
    "topicId": "loops",
    "primarySkillId": "detect_boundary_error",
    "secondarySkillIds": [
      "trace_iterations"
    ],
    "form": "Bug Hunt",
    "prompt": "Pages `[40,60,50]`, indexed loop stop `len(pages)+1`; actual run reaches index 3 and fails.",
    "expectedAction": "Identify the bad bound and first invalid index.",
    "feedback": {
      "correct": "Explain evidence for this extra iteration; IndexError alone is not an off-by-one diagnosis.",
      "incorrect": "Inspect the relevant item, state or excluded boundary and try again. Explain evidence for this extra iteration; IndexError alone is not an off-by-one diagnosis."
    },
    "dimension": "debugging/transfer",
    "prerequisiteIds": [
      "identify_loop_start_stop_update",
      "trace_iterations",
      "construct_loop"
    ],
    "patternId": "loop_boundary_debugging",
    "contextId": "library_book_pages",
    "timedPulseEligible": false,
    "pulseRequiresPriorUntimedPractice": true,
    "placement": [
      "before",
      "after"
    ],
    "fields": [
      {
        "id": "bound",
        "label": "Bad bound",
        "choices": [
          "len(pages)+1",
          "len(pages)",
          "print"
        ]
      },
      {
        "id": "invalid",
        "label": "First invalid index",
        "choices": []
      },
      {
        "id": "last",
        "label": "Last valid index",
        "choices": []
      }
    ],
    "answer": {
      "kind": "fields",
      "expected": {
        "bound": "len(pages)+1",
        "invalid": "3",
        "last": "2"
      },
      "numericFieldIds": [
        "invalid",
        "last"
      ]
    },
    "fixture": {
      "source": "pages = [40, 60, 50]\nfor index in range(len(pages) + 1):\n    print(pages[index])",
      "requiredForCheck": true
    }
  },
  {
    "schemaVersion": 1,
    "version": 1,
    "id": "micro_loop_bound_consequence",
    "topicId": "loops",
    "primarySkillId": "detect_boundary_error",
    "secondarySkillIds": [
      "identify_loop_start_stop_update",
      "trace_iterations"
    ],
    "form": "Manipulation",
    "prompt": "In the same three-book indexed fixture, vary stop among 2, 3 and 4 and inspect actual outcomes.",
    "expectedAction": "Select safe complete stop and explain contrast.",
    "feedback": {
      "correct": "Connect an exclusive bound to omissions versus overruns; a partial run is not success.",
      "incorrect": "Inspect the relevant item, state or excluded boundary and try again. Connect an exclusive bound to omissions versus overruns; a partial run is not success."
    },
    "dimension": "debugging/transfer",
    "prerequisiteIds": [
      "identify_loop_start_stop_update",
      "trace_iterations",
      "construct_loop"
    ],
    "patternId": "loop_boundary_debugging",
    "contextId": "library_book_pages",
    "timedPulseEligible": false,
    "pulseRequiresPriorUntimedPractice": true,
    "placement": [
      "before",
      "after"
    ],
    "fields": [
      {
        "id": "stop",
        "label": "Exclusive stop",
        "choices": [
          "2",
          "3",
          "4"
        ]
      },
      {
        "id": "two",
        "label": "Stop 2 consequence",
        "choices": [
          "all three",
          "omits index 2",
          "overruns index 3"
        ]
      },
      {
        "id": "four",
        "label": "Stop 4 consequence",
        "choices": [
          "all three",
          "omits index 2",
          "overruns index 3"
        ]
      }
    ],
    "answer": {
      "kind": "fields",
      "expected": {
        "stop": "3",
        "two": "omits index 2",
        "four": "overruns index 3"
      }
    },
    "fixture": {
      "source": "pages = [40, 60, 50]\nfor index in range(__STOP__):\n    print(pages[index])",
      "editableValue": {
        "fieldId": "stop",
        "token": "__STOP__",
        "allowed": [
          "2",
          "3",
          "4"
        ]
      },
      "requiredForCheck": true
    }
  }
];
