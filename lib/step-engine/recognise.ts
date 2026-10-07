import { collectionWorkspace } from "../../content/families/workspaces";
import { analyseCollections } from "./recognise-collections";
import type { ProblemDefinition } from "../../content/schema/problem";
import type { ActionRecognition, SemanticEvidence, SemanticRecognition, SyntaxNode, SyntaxSnapshot } from "../contracts/semantic";

import { operatorFor, recognitionPolicyFor } from "../../content/variables/workspace-profiles";

type Input = { name: string; evidence: SemanticEvidence };
type Sum = { kind: "sum"; inputs: [Input, Input]; calculation: SemanticEvidence; storage?: SemanticEvidence };
type Value = { kind: "number"; input?: Input } | Sum | { kind: "other" };
const other: Value = { kind: "other" };
const named = (node: SyntaxNode) => node.children.filter((child) => child.named && child.type !== "comment");
const field = (node: SyntaxNode, name: string) => node.children.find((child) => child.field === name);
const complete = (evidence: SemanticEvidence[], reason: string): ActionRecognition => ({ status: "completed", confidence: "high", evidence, reason });

export function unavailableRecognition(source: string, problem: ProblemDefinition, reason: string): SemanticRecognition {
  const unknown: ActionRecognition = { status: "uncertain", confidence: "low", reason, evidence: [] };
  return { schemaVersion: 1, policyVersion: recognitionPolicyFor(problem), problemId: problem.id, contentVersion: problem.version,
    source, syntaxBlocked: false, issues: [{ kind: "unsupported", reason }],
    steps: problem.steps.map((step) => ({ ...unknown, stepId: step.id, recogniserId: step.recogniserId, prerequisiteIds: step.prerequisiteIds, prerequisitesSatisfied: false })),
    actions: { calculation: unknown, storage: unknown, output: unknown }, recognisedStepIds: [] };
}

/** Structural evidence, not execution, assessment, completion policy or an edit planner. */
export function recogniseProblem(snapshot: SyntaxSnapshot, problem: ProblemDefinition): SemanticRecognition {
  if (collectionWorkspace(problem)) return analyseCollections(snapshot,problem).recognition;
  const { source, root } = snapshot;
  const operator = operatorFor(problem);
  const storageRecogniser = operator === "+" ? "stored_input_sum" : "stored_input_product";
  const description = (addition: string, product: string) => operator === "+" ? addition : product;
  const inputSteps = problem.steps.filter((step) => step.recogniserId === "numeric_input_assignment");
  const storageStep = problem.steps.find((step) => step.recogniserId === storageRecogniser);
  const outputStep = problem.steps.find((step) => step.recogniserId === "print_stored_result");
  if (problem.patternId !== "combine_store_display" || inputSteps.length !== 2 || problem.steps.length !== 4 ||
      problem.steps.filter((step) => step.recogniserId === storageRecogniser).length !== 1 ||
      problem.steps.filter((step) => step.recogniserId === "print_stored_result").length !== 1 ||
      inputSteps.some((step) => step.prerequisiteIds.length !== 0) ||
      storageStep?.prerequisiteIds.length !== 2 || !inputSteps.every((step) => storageStep.prerequisiteIds.includes(step.id)) ||
      outputStep?.prerequisiteIds.length !== 1 || outputStep.prerequisiteIds[0] !== storageStep.id) {
    return unavailableRecognition(source, problem, "No verified recogniser contract for this authored graph.");
  }
  const issues: SemanticRecognition["issues"] = [];
  const environment = new Map<string, Value>();
  const calculations: Sum[] = [], stores: Sum[] = [];
  const outputs: Array<{ sum: Sum; evidence: SemanticEvidence }> = [];
  const text = (node: SyntaxNode) => source.slice(node.range.start, node.range.end);
  // Python normalises identifier spelling; source ranges retain original text.
  const nameOf = (node: SyntaxNode) => text(node).normalize("NFKC");
  const evidence = (node: SyntaxNode, reason: string, dependencies: SemanticEvidence[] = []): SemanticEvidence => ({
    id: `syntax:${node.range.start}:${node.range.end}:${node.type}`, nodeType: node.type, range: { ...node.range },
    dependencyIds: [...new Set(dependencies.map((item) => item.id))], reason,
  });
  const issue = (kind: SemanticRecognition["issues"][number]["kind"], reason: string, node: SyntaxNode) => issues.push({ kind, reason, range: { ...node.range } });
  const unsupported = (node: SyntaxNode, reason: string): Value => { issue("unsupported", reason, node); return other; };

  function evaluate(node: SyntaxNode): Value {
    if (node.type === "parenthesized_expression") {
      const inner = named(node); return inner.length === 1 ? evaluate(inner[0]) : unsupported(node, "Unverified grouped expression.");
    }
    if (node.type === "integer" || node.type === "float") return { kind: "number" };
    if (node.type === "unary_operator") {
      const operator = field(node, "operator"), argument = field(node, "argument");
      if (operator && argument && ["+", "-"].includes(text(operator)) && ["integer", "float"].includes(argument.type)) return { kind: "number" };
      return unsupported(node, "This unary expression is outside the verified numeric-literal subset.");
    }
    if (node.type === "string" && !node.children.some((child) => child.type === "interpolation")) return other;
    if (["true", "false", "none"].includes(node.type)) return other;
    if (node.type === "identifier") {
      const value = environment.get(nameOf(node));
      if (!value) { issue("dependency", "This name has no preceding verified assignment in the current source.", node); return other; }
      return value;
    }
    if (node.type === "binary_operator") {
      const left = field(node, "left"), right = field(node, "right"), operator = field(node, "operator");
      if (!left || !right || !operator || text(operator) !== operatorFor(problem)) return unsupported(node, description("Only the authored addition operation is recognised in this unit.", "Only the authored multiplication operation is recognised for this problem."));
      const a = evaluate(left), b = evaluate(right);
      if (a.kind === "number" && b.kind === "number") {
        if (a.input && b.input && a.input.name !== b.input.name) {
          const sum: Sum = { kind: "sum", inputs: [a.input, b.input], calculation: evidence(node, description("Addition reads two distinct previously assigned numeric inputs.", "Multiplication reads two distinct previously assigned numeric inputs."), [a.input.evidence, b.input.evidence]) };
          calculations.push(sum); return sum;
        }
        // Numeric but not an addition of two distinct named inputs.
        return { kind: "number" };
      }
      if (a.kind === "sum" || b.kind === "sum") return unsupported(node, description("A larger calculation needs a recogniser beyond this two-input addition contract.", "A larger calculation needs a recogniser beyond this two-input multiplication contract."));
      issue("dependency", description("The addition's operands are not both verified numeric inputs.", "The multiplication operands are not both verified numeric inputs."), node); return other;
    }
    return unsupported(node, `Unverified expression form: ${node.type}. This does not mean the Python is wrong.`);
  }

  for (const statement of named(root)) {
    if (statement.hasError || statement.missing || statement.type === "ERROR") {
      issue("syntax", "Incomplete or invalid syntax: keep the partial tree but do not complete this action.", statement); break;
    }
    if (statement.type === "pass_statement") continue;
    if (statement.type !== "expression_statement" || named(statement).length !== 1) {
      issue("unsupported", `Unverified statement form: ${statement.type}. No learner-code mapping is inferred.`, statement); break;
    }
    const node = named(statement)[0];
    if (node.type === "assignment") {
      const left = field(node, "left"), right = field(node, "right");
      if (!left || !right || left.type !== "identifier" || field(node, "type")) {
        issue("unsupported", "Only ordinary single-name assignment is verified here.", node); break;
      }
      const name = nameOf(left);
      if (name === "__builtins__") { issue("unsupported", "Builtin mutation prevents confident recognition.", node); break; }
      const value = evaluate(right);
      if (value.kind === "number") {
        // Numeric aliases are deliberately uncertain: assignment identity and
        // later mutation need richer provenance than this first recogniser.
        if (value.input) { issue("unsupported", "Numeric alias assignment requires additional provenance analysis.", node); break; }
        environment.set(name, { kind: "number", input: { name, evidence: evidence(node, "A numeric value is assigned to this input name.") } });
      } else if (value.kind === "sum") {
        let expression = right;
        while (expression.type === "parenthesized_expression" && named(expression).length === 1) expression = named(expression)[0];
        if (expression.type === "identifier") { issue("unsupported", "Copying a calculated-value alias needs additional provenance analysis.", node); break; }
        const distinct = value.inputs.every((input) => input.name !== name);
        const stored: Sum = { ...value, storage: distinct ? evidence(node, description("The calculated sum is stored in a variable distinct from both inputs.", "The calculated product is stored in a variable distinct from both inputs."), [value.calculation, ...value.inputs.map((input) => input.evidence)]) : undefined };
        environment.set(name, stored);
        if (stored.storage) stores.push(stored);
      } else environment.set(name, other);
    } else if (node.type === "call") {
      const fn = field(node, "function"), args = field(node, "arguments");
      if (!fn || fn.type !== "identifier" || nameOf(fn) !== "print" || environment.has("print") || !args || named(args).length !== 1) {
        issue("unsupported", "Only unshadowed print with one positional value is verified; other calls remain unknown.", node); break;
      }
      const value = evaluate(named(args)[0]);
      if (value.kind === "sum") outputs.push({ sum: value, evidence: evidence(node, value.storage ? "Print reads the stored calculated result." : "Print displays the calculated value directly; it does not store it.", [value.storage ?? value.calculation]) });
    } else if (["string", "integer", "float", "true", "false", "none"].includes(node.type)) {
      evaluate(node); // Harmless literal statements; interpolated strings remain unknown.
    } else {
      issue("unsupported", `Unverified standalone form: ${node.type}.`, node); break;
    }
    if (issues.some((item) => item.kind === "dependency" || item.kind === "unsupported")) break;
  }

  const pairKey = (sum: Sum) => sum.inputs.map((input) => input.evidence.id).sort().join("|");
  const pairKeys = new Set(calculations.map(pairKey));
  let inputs: Input[];
  if (pairKeys.size === 1) inputs = [...calculations[0].inputs].sort((a, b) => a.evidence.range.start - b.evidence.range.start);
  else {
    inputs = [...environment.values()].flatMap((value) => value.kind === "number" && value.input ? [value.input] : []).sort((a, b) => a.evidence.range.start - b.evidence.range.start);
    if (pairKeys.size > 1 || inputs.length > 2) issues.push({ kind: "ambiguous", reason: "Multiple candidate input roles/calculations exist; do not guess which represents this problem." });
  }
  const unknown = issues.some((item) => item.kind === "unsupported" || item.kind === "ambiguous");
  const blocked = root.hasError || issues.some((item) => item.kind === "syntax" || item.kind === "dependency");
  const gap = (reason: string): ActionRecognition => ({ status: unknown ? "uncertain" : blocked ? "incomplete" : "absent", confidence: unknown ? "low" : "high", reason, evidence: [] });
  const known = (items: SemanticEvidence[], reason: string): ActionRecognition => unknown ? gap("Unsupported or ambiguous source prevents a confident role assignment.") : complete(items, reason);
  const calculation = calculations.length ? known(calculations.map((sum) => sum.calculation), description("A verified two-input addition exists.", "A verified two-input multiplication exists.")) : gap("No verified two-input calculation is available.");
  const storage = stores.length ? known(stores.map((sum) => sum.storage!), description("The calculated sum is assigned to a distinct result variable.", "The calculated product is assigned to a distinct result variable.")) : calculations.length && !unknown ? { ...gap("Calculation exists, but storing it in a distinct result variable is not demonstrated."), status: "incomplete" as const } : gap("No verified stored-result assignment is available.");
  const output = outputs.length ? known(outputs.map((item) => item.evidence), "The calculated value is passed to unshadowed print.") : gap("No verified output of the calculated value is available.");
  const storedOutputs = outputs.filter((item) => item.sum.storage);
  const registry: Record<string, (index: number) => ActionRecognition> = {
    numeric_input_assignment: (index) => inputs[index] ? known([inputs[index].evidence], "Numeric input role bound by data flow, with source-order tie-breaking for the interchangeable input roles.") : gap("This numeric input role is not yet verified."),
    [storageRecogniser]: () => storage,
    print_stored_result: () => storedOutputs.length ? known(storedOutputs.map((item) => item.evidence), description("Print uses a previously stored sum.", "Print uses a previously stored product.")) : output.status === "completed" ? { ...output, status: "incomplete", reason: "Output is present, but it prints an unstored calculation." } : output,
  };
  const steps = problem.steps.map((step) => ({
    ...registry[step.recogniserId](inputSteps.findIndex((input) => input.id === step.id)), stepId: step.id, recogniserId: step.recogniserId,
    prerequisiteIds: [...step.prerequisiteIds], prerequisitesSatisfied: false,
  }));
  for (const step of steps) step.prerequisitesSatisfied = step.prerequisiteIds.every((id) => steps.some((candidate) => candidate.stepId === id && candidate.status === "completed"));
  return { schemaVersion: 1, policyVersion: recognitionPolicyFor(problem), problemId: problem.id, contentVersion: problem.version,
    source, syntaxBlocked: root.hasError, issues, steps, actions: { calculation, storage, output },
    recognisedStepIds: steps.filter((step) => step.status === "completed").map((step) => step.stepId) };
}

export function isRecognitionCurrent(result: SemanticRecognition, source: string, problem: ProblemDefinition) {
  return result.source === source && result.problemId === problem.id && result.contentVersion === problem.version;
}
