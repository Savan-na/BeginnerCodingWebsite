import type { ProblemDefinition } from "../schema/problem";
import type { LearnerPresentation } from "../schema/learner-presentation";

/**
 * Combined workspace problems for while loops (decision 0008, owner plan PROMPTS 36). A while loop
 * repeats an unknown number of times: it keeps going while a condition holds, and its body must
 * change what the condition tests, so the loop ends.
 *
 * "savings": a running total grows by a fixed amount while it is below a goal, and a counter counts
 * the repetitions; the counter is printed after the loop. Registered with the collection family
 * (content/families/workspaces.ts) so pages, assessment and Next Step find it the same way; its own
 * recogniser is lib/step-engine/recognise-while.ts and its planner lib/step-engine/plan-while.ts.
 */
export type WhileFamily = "savings";
export const WHILE_ROLES = ["total", "counter", "loop", "add", "count", "output"] as const;
export type WhileRole = typeof WHILE_ROLES[number];

const d = {
  id: "weekly_savings_goal", title: "Weeks to reach a savings goal", context: "weekly_savings",
  goal: 50, step: 15, names: { total: "saved", counter: "weeks" },
  prompt: "Mia saves 15 dollars every week, starting from 0. Keep adding a week's savings while her total is below 50 dollars, count the weeks as you go, and print how many weeks it takes.",
  phrases: ["saves 15 dollars every week", "starting from 0", "while her total is below 50 dollars", "count the weeks", "print how many weeks it takes"],
  stdout: "4\n",
} as const;

const id = (suffix: string) => `${d.id}_${suffix}`;
const stepId = (role: WhileRole) => id(`step_${role}`);
const goals: Record<WhileRole, string> = {
  total: "Start the savings total at 0",
  counter: "Start the week counter at 0",
  loop: "Repeat while the total is below the goal",
  add: "Add one week's savings to the total inside the loop",
  count: "Add 1 to the week counter inside the loop",
  output: "Print the number of weeks after the loop",
};
const prerequisites: Record<WhileRole, WhileRole[]> = { total: [], counter: [], loop: ["total"], add: ["loop"], count: ["loop", "counter"], output: ["add", "count"] };
const recognisers: Record<WhileRole, string> = {
  total: "while_total_start", counter: "while_counter_start", loop: "while_condition_shell",
  add: "while_progress_update", count: "while_counter_update", output: "while_result_output",
};
const why: Record<WhileRole, string> = {
  total: "The condition reads the total, so it needs a value before the loop starts.",
  counter: "The counter starts once, before the loop, so every repetition adds to it.",
  loop: "The number of weeks is not known in advance, so the loop keeps going while the condition holds and stops when it becomes false.",
  add: "Each repetition must change what the condition tests; without it the total never reaches the goal and the loop never ends.",
  count: "Each repetition is one week, so the counter grows by 1 every time the body runs.",
  output: "The answer is ready only when the loop has stopped, so print it once, after the loop.",
};
const objectiveId = id("objective_while");
const steps = WHILE_ROLES.map((r) => ({ id: stepId(r), goal: goals[r], prerequisiteIds: prerequisites[r].map(stepId), recogniserId: recognisers[r], why: why[r], objectiveIds: [objectiveId] }));
// Phrase → roles, in prompt order.
const mapped: WhileRole[][] = [["add"], ["total", "counter"], ["loop"], ["count"], ["output"]];
const roleOf = (roles: WhileRole[]) => roles.includes("output") ? "output" as const : roles.includes("total") ? "input" as const : "process" as const;
const hintTexts = [
  "while repeats its indented body as long as its condition is true, and checks the condition again before every repetition. += adds to the value a name already has. For neutral data: n = 1, then while n < 10: n = n * 2 stops when n is 16.",
  "Two values change as the loop runs: the money saved so far, and how many weeks have passed. Which one does the condition test? Which one is the answer?",
  "Both values start at 0 before the loop. Each repetition is one week: the savings grow by one week's amount and the counter grows by 1. When the total is no longer below the goal, the loop stops.",
  WHILE_ROLES.map((r) => `${goals[r]}.`).join(" "),
  "Plan a once-only setup, an indented repeated part whose condition can become false, and a once-only output after it. If Run never finishes, check that the body changes what the condition tests, then use Stop.",
];

const problem: ProblemDefinition = {
  schemaVersion: 2, id: d.id, version: 1, title: d.title, prompt: d.prompt, topicId: "loops", patternId: "conditional_repetition", contextId: d.context,
  primarySkillId: "construct_while_loop", secondarySkillIds: ["identify_loop_start_stop_update", "accumulator_update", "trace_iterations", "print_result"],
  execution: { mode: "fixed_script", starterSource: "", description: `Start a savings total and a week counter at 0. While the total is below ${d.goal}, add ${d.step} to the total and 1 to the counter. After the loop, print the counter. Expected output: ${JSON.stringify(d.stdout)}. Use a while loop; a for loop, a calculated answer or a printed 4 does not practise repeating until a condition fails. No input(), functions, imports or extra output. Choose your own names; each Run starts fresh.` },
  anatomy: {
    input: [`Weekly savings: ${d.step} dollars. Goal: ${d.goal} dollars. Savings start at 0.`],
    process: [`${goals.loop}.`, `${goals.add}.`, `${goals.count}.`],
    output: [`Exactly ${JSON.stringify(d.stdout)}: the number of weeks.`],
    constraints: ["The number of repetitions is not given; the loop's condition decides when to stop.", "Use a while loop whose body changes what its condition tests. A for loop, a calculated answer or a printed number does not practise this idea."],
  },
  logicNodes: WHILE_ROLES.map((r) => ({ id: id(`logic_${r}`), operation: goals[r], dependsOn: prerequisites[r].map((p) => id(`logic_${p}`)) })),
  pseudocode: WHILE_ROLES.map((r) => ({ id: id(`plan_${r}`), text: `${goals[r]}.`, stepId: stepId(r) })),
  mappings: d.phrases.map((phrase, i) => ({
    id: id(`map_${i}`), exactPhrase: phrase, occurrence: 0, role: roleOf(mapped[i]),
    meaning: mapped[i].map((r) => why[r]).join(" "), codeIntention: mapped[i].map((r) => goals[r]).join("; "),
    logicNodeIds: mapped[i].map((r) => id(`logic_${r}`)), stepIds: mapped[i].map(stepId), pseudocodeIds: mapped[i].map((r) => id(`plan_${r}`)),
  })),
  steps,
  hints: (["tools", "variables", "logic", "pseudocode", "structure"] as const).map((category, i) => ({
    id: id(`hint_${category}`), category, strength: i + 1, band: i === 0 ? "reference" as const : i < 3 ? "reasoning" as const : "strong-scaffold" as const,
    codeRevealing: false, learningGoal: `Reason about repeating until a condition fails, using ${category} help.`, text: hintTexts[i], linkedStepIds: steps.map((s) => s.id),
  })),
  functionalTests: [{ id: id("test_stdout"), mode: "fixed_script", expectedStdout: d.stdout, timeoutMs: 5000 }],
  conceptObjectives: [{ id: objectiveId, recogniserId: recognisers.add, required: true, explanation: "A while loop whose condition tests the savings total, whose body adds to that total and counts each repetition, and whose count is printed after the loop." }],
};

// Pseudocode laid out like code (decision 0008 §5): words and ←, not Python; values stay in the prompt.
const pseudo: Record<WhileRole, [string, number]> = {
  total: [`${d.names.total} ← 0`, 0], counter: [`${d.names.counter} ← 0`, 0], loop: [`while ${d.names.total} is below the goal:`, 0],
  add: [`${d.names.total} ← ${d.names.total} + one week's savings`, 1], count: [`${d.names.counter} ← ${d.names.counter} + 1`, 1], output: [`print ${d.names.counter}`, 0],
};
const short: Record<WhileRole, string> = { total: "Total starts at 0", counter: "Weeks start at 0", loop: "While below the goal", add: "Add a week's savings", count: "Count the week", output: "Print weeks" };
const flowRole: Record<WhileRole, LearnerPresentation["flow"][number]["role"]> = { total: "input", counter: "store", loop: "process", add: "process", count: "store", output: "output" };
const presentation: LearnerPresentation = {
  schemaVersion: 1, id: id("presentation"), version: 1, problemId: d.id, problemVersion: 1,
  executionSummary: `Save ${d.step} each week from 0 until the total reaches ${d.goal}, counting the weeks; then print the count.`,
  flow: WHILE_ROLES.map((r) => ({ id: id(`logic_${r}`), logicNodeId: id(`logic_${r}`), role: flowRole[r], label: short[r] })),
  pseudocode: WHILE_ROLES.map((r) => ({ pseudocodeId: id(`plan_${r}`), text: pseudo[r][0], ...(pseudo[r][1] ? { indent: pseudo[r][1] } : {}) })),
};
const planning = {
  schemaVersion: 1 as const, policyVersion: "loop-planning-v1" as const, problemId: d.id, contentVersion: 1, kind: "savings" as WhileFamily,
  roles: Object.fromEntries(WHILE_ROLES.map((r) => [r, stepId(r)])) as Record<string, string>,
  values: [d.step, d.goal], goal: d.goal, step: d.step, whileNames: { ...d.names },
};
const assessment = {
  schemaVersion: 1 as const, policyVersion: "loop-assessment-v1" as const, recognitionPolicyVersion: "loop-structural-v1" as const,
  problemId: d.id, contentVersion: 1, functionalTestId: id("test_stdout"), outputComparison: "exact" as const, objectiveId,
  requiredStepIds: steps.map((s) => s.id), kind: "savings" as WhileFamily,
};

export const whileWorkspaces = [{ problem, presentation, planning, assessment }];
