import type { ProblemDefinition } from "../schema/problem";

export const addTwoNumbers = {
  schemaVersion: 2, id: "add_two_numbers", version: 1,
  title: "Add two numbers and keep the result",
  prompt: "Define two numbers, add them, store the result in a new variable, and print the result.",
  topicId: "variables_arithmetic", patternId: "combine_store_display", contextId: "fixed_numbers",
  primarySkillId: "store_calculated_result", secondarySkillIds: ["define_numeric_variables", "display_variable"],
  execution: {
    mode: "fixed_script",
    description: "Use the fixed numbers 5 and 10. Define a variable for each number, add their values, store the sum in a new variable, then print that variable. Your program should output 15 on one line. Choose your own variable names. No input() or provided variables are needed; each Run starts fresh.",
    starterSource: "",
  },
  anatomy: {
    input: ["The fixed numbers 5 and 10, each held in a variable."],
    process: ["Add the two values.", "Keep the calculated sum in a new variable."],
    output: ["Display the stored sum: 15."],
    constraints: ["Use a new variable for the calculated result, distinct from both input variables.", "Print one line containing the result. Variable names and harmless layout choices are yours."],
  },
  logicNodes: [
    { id: "add_logic_first", operation: "Keep the first number", dependsOn: [] },
    { id: "add_logic_second", operation: "Keep the second number", dependsOn: [] },
    { id: "add_logic_sum", operation: "Add both values and keep the sum", dependsOn: ["add_logic_first", "add_logic_second"] },
    { id: "add_logic_output", operation: "Display the stored sum", dependsOn: ["add_logic_sum"] },
  ],
  pseudocode: [
    { id: "add_plan_first", text: "Give the first number a name.", stepId: "add_step_first" },
    { id: "add_plan_second", text: "Give the second number a different name.", stepId: "add_step_second" },
    { id: "add_plan_sum", text: "Add the two named values and keep the answer under a new name.", stepId: "add_step_sum" },
    { id: "add_plan_output", text: "Display the answer held under that new name.", stepId: "add_step_output" },
  ],
  mappings: [
    { id: "add_map_inputs", exactPhrase: "Define two numbers", occurrence: 0, role: "input", meaning: "The program needs two starting values. Give each its own name so you can use it later.", codeIntention: "Variables: keep two starting values under different names.", logicNodeIds: ["add_logic_first", "add_logic_second"], stepIds: ["add_step_first", "add_step_second"], pseudocodeIds: ["add_plan_first", "add_plan_second"] },
    { id: "add_map_add", exactPhrase: "add them", occurrence: 0, role: "process", meaning: "Combine the two values using addition. Both named inputs contribute to the sum.", codeIntention: "Calculation: combine the two named values with addition.", logicNodeIds: ["add_logic_sum"], stepIds: ["add_step_sum"], pseudocodeIds: ["add_plan_sum"] },
    { id: "add_map_store", exactPhrase: "store the result in a new variable", occurrence: 0, role: "process", meaning: "The answer must remain available under a new name. Calculating or displaying it alone does not keep it in a result variable.", codeIntention: "Calculation: assign the calculated sum to a new name.", logicNodeIds: ["add_logic_sum"], stepIds: ["add_step_sum"], pseudocodeIds: ["add_plan_sum"] },
    { id: "add_map_output", exactPhrase: "print the result", occurrence: 0, role: "output", meaning: "Show the value you stored, so the person running the program can see the answer.", codeIntention: "Output: display the value held by the result variable.", logicNodeIds: ["add_logic_output"], stepIds: ["add_step_output"], pseudocodeIds: ["add_plan_output"] },
  ],
  steps: [
    { id: "add_step_first", goal: "Define the first input variable", prerequisiteIds: [], recogniserId: "numeric_input_assignment", why: "Naming the first value makes it available for the calculation.", objectiveIds: [] },
    { id: "add_step_second", goal: "Define the second input variable", prerequisiteIds: [], recogniserId: "numeric_input_assignment", why: "The sum needs a second named value; either input may be defined first.", objectiveIds: [] },
    { id: "add_step_sum", goal: "Store the sum in a new variable", prerequisiteIds: ["add_step_first", "add_step_second"], recogniserId: "stored_input_sum", why: "A new variable keeps the calculated answer available for later use.", objectiveIds: ["add_objective_stored_sum"] },
    { id: "add_step_output", goal: "Print the stored result", prerequisiteIds: ["add_step_sum"], recogniserId: "print_stored_result", why: "Printing makes the stored answer visible to the person running the program.", objectiveIds: [] },
  ],
  hints: [
    { id: "add_hint_tools", category: "tools", strength: 1, band: "reference", codeRevealing: false, learningGoal: "Choose the Python tools for naming, adding and displaying values.", text: "Assignment gives a value a name. The + operator adds numeric values. The print function displays the value supplied to it. Which of these jobs does each part of the problem ask for?", linkedStepIds: ["add_step_first", "add_step_second", "add_step_sum", "add_step_output"] },
    { id: "add_hint_variables", category: "variables", strength: 2, band: "reasoning", codeRevealing: false, learningGoal: "Distinguish the two inputs from the calculated result.", text: "Think of three roles: the first starting number, the second starting number, and the calculated answer. Which role does not have a value until you have done the addition? Give that role a new name.", linkedStepIds: ["add_step_first", "add_step_second", "add_step_sum"] },
    { id: "add_hint_logic", category: "logic", strength: 3, band: "reasoning", codeRevealing: false, learningGoal: "Reason about the dependencies between input, calculation and output.", text: "You need both starting values before you can calculate their sum. Keep the sum before displaying it. Could you define the second starting value first? Yes: neither input depends on the other.", linkedStepIds: ["add_step_first", "add_step_second", "add_step_sum", "add_step_output"] },
    { id: "add_hint_pseudocode", category: "pseudocode", strength: 4, band: "strong-scaffold", codeRevealing: false, learningGoal: "Describe the program as actions before choosing Python syntax.", text: "Name the first number. Name the second number. Combine their values and keep the answer under a new name. Display the value under that new name. Explain why keeping and displaying are different jobs.", linkedStepIds: ["add_step_first", "add_step_second", "add_step_sum", "add_step_output"] },
    { id: "add_hint_structure", category: "structure", strength: 5, band: "strong-scaffold", codeRevealing: false, learningGoal: "Organise ordinary Python by the purpose of each action.", text: "Think in three regions: Variables for your two inputs; Calculation for adding and keeping the result; Output for displaying it. These are planning labels, not required comments or fixed slots. Work on one action at a time.", linkedStepIds: ["add_step_first", "add_step_second", "add_step_sum", "add_step_output"] },
  ],
  functionalTests: [{ id: "add_test_stdout", mode: "fixed_script", expectedStdout: "15\n", timeoutMs: 5000 }],
  conceptObjectives: [{ id: "add_objective_stored_sum", recogniserId: "stored_input_sum", explanation: "Store the calculated sum of both input variables in a distinct new variable before printing it. Direct printing alone does not practise this objective.", required: true }],
} satisfies ProblemDefinition;
