import type { LearnerPresentation } from "../schema/learner-presentation";

export const additionPresentation = {
  schemaVersion: 1, id: "addition_learner_presentation", version: 1,
  problemId: "add_two_numbers", problemVersion: 1,
  executionSummary: "Use 5 and 10. Store the sum in a new variable and print 15. Choose your own variable names.",
  flow: [
    { id: "add_logic_first", logicNodeId: "add_logic_first", role: "input", label: "First number" },
    { id: "add_logic_second", logicNodeId: "add_logic_second", role: "input", label: "Second number" },
    { id: "add_logic_sum", logicNodeId: "add_logic_sum", role: "process", label: "Add the two values" },
    { id: "add_logic_store", logicNodeId: "add_logic_sum", role: "store", label: "Keep the result" },
    { id: "add_logic_output", logicNodeId: "add_logic_output", role: "output", label: "Print the result" },
  ],
  pseudocode: [
    { pseudocodeId: "add_plan_first", text: "first_number ← the first number" },
    { pseudocodeId: "add_plan_second", text: "second_number ← the second number" },
    { pseudocodeId: "add_plan_sum", text: "result ← first_number + second_number" },
    { pseudocodeId: "add_plan_output", text: "print result" },
  ],
} satisfies LearnerPresentation;
