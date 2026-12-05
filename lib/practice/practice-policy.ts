import type { PracticePath, SingleConceptProblem } from "../../content/schema/practice";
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
