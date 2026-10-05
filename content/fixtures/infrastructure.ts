import { hintCategories, type ContentRegistry, type ProblemDefinition } from "../schema/problem";
// Synthetic schema fixture only. This is not published curriculum or Phase 2 content.
export const fixtureRegistry: ContentRegistry = {
  topicIds: ["fixture_topic"], skillIds: ["fixture_skill"], patternIds: ["fixture_pattern"],
  recogniserIds: ["fixture_recogniser"], safeEditIds: ["fixture_edit"], contextIds: ["fixture_context"],
};
export const infrastructureFixture: ProblemDefinition = {
  schemaVersion: 2, id: "schema_fixture", version: 1, title: "Schema validation fixture",
  prompt: "Print a message.", topicId: "fixture_topic", patternId: "fixture_pattern", contextId: "fixture_context",
  primarySkillId: "fixture_skill", secondarySkillIds: [],
  execution: { mode: "fixed_script", description: "Print the fixed message ready.", starterSource: "" },
  anatomy: { input: ["Fixed message"], process: ["Display text"], output: ["ready"], constraints: [] },
  logicNodes: [{ id: "display", operation: "Display text", dependsOn: [] }],
  pseudocode: [{ id: "plan", text: "Display the message", stepId: "print" }],
  mappings: [{ id: "phrase", exactPhrase: "Print", occurrence: 0, role: "output", meaning: "Display text", codeIntention: "Output", logicNodeIds: ["display"], stepIds: ["print"], pseudocodeIds: ["plan"] }],
  steps: [{ id: "print", goal: "Display text", prerequisiteIds: [], recogniserId: "fixture_recogniser", safeEditId: "fixture_edit", why: "The prompt requests output.", objectiveIds: ["output"] }],
  hints: hintCategories.map((category, index) => ({ id: `hint_${category}`, category, strength: index + 1, band: "reasoning", codeRevealing: false, learningGoal: "Validate hint structure", text: "Schema fixture text; not learner-facing content.", linkedStepIds: ["print"] })),
  functionalTests: [{ id: "stdout", mode: "fixed_script", expectedStdout: "ready\n", timeoutMs: 5000 }],
  conceptObjectives: [{ id: "output", recogniserId: "fixture_recogniser", explanation: "Use an output operation.", required: true }],
};
