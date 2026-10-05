import type { ContentRegistry } from "./schema/problem";

// Recogniser IDs declare future contracts, not implemented recognition functions.
export const catalog = {
  schemaVersion: 1,
  topics: [{ id: "variables_arithmetic", title: "Variables and arithmetic", order: 1, skillIds: ["define_numeric_variables", "store_calculated_result", "display_variable"] }],
  skills: [
    { id: "define_numeric_variables", title: "Name numeric inputs", dimension: "implementation", prerequisites: [], patternIds: ["combine_store_display"] },
    { id: "store_calculated_result", title: "Store a calculated result", dimension: "implementation", prerequisites: ["define_numeric_variables"], patternIds: ["combine_store_display"] },
    { id: "display_variable", title: "Display a stored value", dimension: "implementation", prerequisites: ["define_numeric_variables"], patternIds: ["combine_store_display"] },
  ],
  patterns: [{ id: "combine_store_display", description: "Combine named inputs, keep the calculated value, then display it.", prerequisiteSkillIds: ["define_numeric_variables"], transferContexts: [] as string[] }],
  contexts: [{ id: "fixed_numbers", title: "Two fixed numbers" }],
};
export const contentRegistry: ContentRegistry = {
  topicIds: catalog.topics.map((item) => item.id), skillIds: catalog.skills.map((item) => item.id),
  patternIds: catalog.patterns.map((item) => item.id), contextIds: catalog.contexts.map((item) => item.id),
  recogniserIds: ["numeric_input_assignment", "stored_input_sum", "print_stored_result"], safeEditIds: [],
};
