import type { CodeArrangeDefinition } from "../../content/schema/code-arrange";
import type { ProblemDefinition } from "../../content/schema/problem";
import type { CardPosition } from "../contracts/code-arrange";
import type { LabExecution } from "../../features/interactions/code-arrange-session";
import { generateSource } from "../content/code-arrange";
import { variablesAt } from "../debugger/replay";
import { capturedStdout } from "../debugger/stdout-progress";

export const demoStages = ["READ", "ARRANGE", "RUN", "UNDERSTAND"] as const;
export type DemoStage = typeof demoStages[number];
export interface DemoExample {
  arrangement: CodeArrangeDefinition;
  problem: Pick<ProblemDefinition, "id" | "version" | "prompt" | "mappings" | "steps" | "pseudocode">;
  cardStepIds: Record<string, string>;
}

/** A presentation binding of existing authored steps to supplied cards, not a recogniser. */
export function mappedCards(example: DemoExample, mappingId: string): string[] {
  const mapping = example.problem.mappings.find(m => m.id === mappingId);
  return mapping ? example.arrangement.cards.filter(c => mapping.stepIds.includes(example.cardStepIds[c.id])).map(c => c.id) : [];
}
export function mappedPhrase(example: DemoExample, cardId: string): string | null {
  return example.problem.mappings.find(m => m.stepIds.includes(example.cardStepIds[cardId]))?.id ?? null;
}
export function stageAt(index: number): DemoStage {
  return demoStages[(index % demoStages.length + demoStages.length) % demoStages.length];
}
/** Actual current worker evidence only; rearrangement/revision invalidation belongs to the reused adapter. */
export function demoFrame(example: DemoExample, cards: CardPosition[], execution: LabExecution | null) {
  const generated = generateSource(example.arrangement, cards);
  const result = execution?.result;
  const replay = execution?.replay;
  if (!result || result.source !== generated.source || result.runId !== execution?.runtime.runId) return null;
  const trace = replay?.status === "ready" ? replay.trace : null;
  const event = trace && trace.runId === result.runId ? trace.events[replay!.index] : null;
  return {
    result, event, index: replay?.index ?? 0, count: trace?.events.length ?? 0,
    line: generated.lines.find(l => l.line === (event?.line ?? result.error?.line)) ?? null,
    variables: example.arrangement.variables.map(name => ({ name, value: event && trace ? variablesAt(trace, event).find(v => v.name === name)?.value ?? null : null })),
    stdout: event ? capturedStdout(result, replay!.index) : result.stdout,
  };
}
