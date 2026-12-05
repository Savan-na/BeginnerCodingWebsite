import type { PracticePath, SingleConceptProblem } from "../../content/schema/practice";
import type { AdvancedProblem } from "../../content/schema/advanced";
import type { ExecutionResult } from "../contracts/runtime";
import type { ConceptCheckResult } from "./concept-check";
import { isCompleted, type PracticeRecord } from "../persistence/practice-store";

/**
 * Practice path policy (decision 0007, Section 5.5). Pure: no React, Monaco or storage access.
 * Functional and concept results stay separate; completion needs both (Section 12.8).
 * Completion of a single-concept problem never changes skill state or scaffold level.
 */
export interface PracticeVerdict {
  functional: "pass" | "fail";
  concept: ConceptCheckResult;
  complete: boolean;
  summary: string;
}

export function judgeSingleConcept(problem: SingleConceptProblem, execution: ExecutionResult, structural: ConceptCheckResult): PracticeVerdict {
  // A program that stopped with an error has not shown the rule working yet, so the rule check
  // waits instead of reporting a pass beside a failed run (for example, lines in the wrong order).
  const concept: ConceptCheckResult = execution.status === "finished" ? structural : { status: "unavailable", missing: [] };
  const functional = execution.status === "finished" && execution.stdout === problem.expectedStdout ? "pass" : "fail";
  const complete = functional === "pass" && concept.status === "pass";
  const summary = complete ? "Done. Your output matches, and you used the rule."
    : functional === "pass" ? "Your output is correct; one learning goal is still missing."
    : execution.error ? "Python stopped with an error. Read it below, fix the line, then Run again."
    : execution.status === "output_limit" ? "The program printed too much. Check the lines that repeat."
    : "The output is different from the expected output. Compare them line by line.";
  return { functional, concept, complete, summary };
}

export const basicsOf = (path: PracticePath) => path.basics.flatMap((group) => group.problems);
export const combinedOf = (path: PracticePath) => path.combined.flatMap((group) => group.problems);

/** The default problem: the first unfinished one in the authored order, or the first if all are done. */
export function firstUnfinished(path: PracticePath, record: PracticeRecord): SingleConceptProblem {
  const basics = basicsOf(path);
  return basics.find((p) => !isCompleted(record, p.id, p.version)) ?? basics[0];
}

/** The next problem in authored order, or null after the last one. Nothing is locked. */
export function nextBasic(path: PracticePath, currentId: string): SingleConceptProblem | null {
  const basics = basicsOf(path), index = basics.findIndex((p) => p.id === currentId);
  return index >= 0 && index + 1 < basics.length ? basics[index + 1] : null;
}

/** One test case: the learner's program with only the given data replaced (Section 12.5). */
export interface EdgeRun { value: string; why: string; expectedStdout: string; stdout: string; error: string | null; pass: boolean }
export type EdgeState = { status: "not-run" } | { status: "running"; done: EdgeRun[] } | { status: "unavailable"; message: string } | { status: "done"; results: EdgeRun[] };

export interface AdvancedVerdict {
  functional: "pass" | "fail";
  edges: "pass" | "fail" | "not-run" | "unavailable";
  concept: ConceptCheckResult;
  complete: boolean;
  summary: string;
}

/**
 * Advanced problems (decision 0008 §3). The main data and every test case are both required: some
 * bugs pass every test case and fail only the main data, and others the reverse. Completion is
 * recorded like Basics and is not skill evidence.
 */
export function judgeAdvanced(problem: AdvancedProblem, execution: ExecutionResult, structural: ConceptCheckResult, edgeState: EdgeState): AdvancedVerdict {
  const concept: ConceptCheckResult = execution.status === "finished" ? structural : { status: "unavailable", missing: [] };
  const functional = execution.status === "finished" && execution.stdout === problem.expectedStdout ? "pass" : "fail";
  const edges = edgeState.status === "done" ? (edgeState.results.every((r) => r.pass) ? "pass" : "fail") : edgeState.status === "unavailable" ? "unavailable" : "not-run";
  const complete = functional === "pass" && edges === "pass" && concept.status === "pass";
  const summary = complete ? "Done. The main data and every test case give the right answer, and you used the ideas this problem practises."
    : execution.error ? "Python stopped with an error. Read it below, fix the line, then Run again."
    : execution.status === "output_limit" ? "The program printed too much. Check what prints inside a loop."
    : functional === "pass" && edges === "fail" ? "The main data gives the right answer, but a test case does not. Some bugs only show up in a test case."
    : functional === "fail" && edges === "pass" ? "Every test case passes, but the main data does not. Read the table pass by pass: some bugs only show up with the main data."
    : functional === "fail" ? "The output is different from the expected output. Compare them line by line."
    : edges === "not-run" ? "The main data gives the right answer. The test cases are running."
    : edges === "unavailable" ? "The main data gives the right answer. Put back the given-data line so the test cases can run."
    : "Your answers are correct; one learning goal is still missing.";
  return { functional, edges, concept, complete, summary };
}
