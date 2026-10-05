import type { ProblemDefinition } from "../../content/schema/problem";
export type PhraseMapping = ProblemDefinition["mappings"][number];

/** Uses only validated authored anchors; never guesses ranges in learner source. */
export function promptSegments(problem: ProblemDefinition) {
  const spans = problem.mappings.map((mapping) => {
    let start = -1;
    for (let n = 0; n <= mapping.occurrence; n++) {
      start = problem.prompt.indexOf(mapping.exactPhrase, start < 0 ? 0 : start + mapping.exactPhrase.length);
      if (start < 0) throw new Error("Invalid authored phrase anchor");
    }
    return { start, end: start + mapping.exactPhrase.length, mapping };
  }).sort((a, b) => a.start - b.start);
  const segments: Array<{ text: string; mapping?: PhraseMapping }> = [];
  let cursor = 0;
  for (const span of spans) {
    if (span.start < cursor) throw new Error("Overlapping authored phrase anchors");
    if (span.start > cursor) segments.push({ text: problem.prompt.slice(cursor, span.start) });
    segments.push({ text: problem.prompt.slice(span.start, span.end), mapping: span.mapping });
    cursor = span.end;
  }
  if (cursor < problem.prompt.length) segments.push({ text: problem.prompt.slice(cursor) });
  return segments;
}

export function reverseMappings(problem: ProblemDefinition, kind: "logicNodeIds" | "pseudocodeIds", id: string) {
  return problem.mappings.filter((mapping) => mapping[kind].includes(id));
}
