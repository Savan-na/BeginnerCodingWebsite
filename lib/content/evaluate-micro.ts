import type { MicroDefinition } from "../../content/schema/micro";
export type MicroResponse = Record<string, string> | string[];
/** Response reasoning only. No mastery, evidence promotion, assistance, React or execution dependency. */
export function evaluateMicro(item: MicroDefinition, response: MicroResponse) {
  const answer = item.answer;
  const numeric = (value: unknown): number | null => typeof value === "string" && /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(value.trim()) && Number.isFinite(Number(value)) ? Number(value) : null;
  const correct = answer.kind === "order" ? Array.isArray(response) && response.length === answer.cardIds.length && new Set(response).size === response.length && answer.cardIds.every((id) => response.includes(id)) && answer.before.every(([a,b]) => response.indexOf(a) < response.indexOf(b)) : !Array.isArray(response) && Object.keys(response).length === Object.keys(answer.expected).length && Object.entries(answer.expected).every(([id,value]) => answer.numericFieldIds?.includes(id) ? numeric(response[id]) === Number(value) : response[id] === value);
  return { correct, message: correct ? item.feedback.correct : item.feedback.incorrect };
}
/** Only authored numeric choices may replace the single bounded control token. */
export function microFixtureSource(item: MicroDefinition, response: Record<string,string>) {
  if (!item.fixture) return null;
  const edit = item.fixture.editableValue;
  if (!edit) return item.fixture.source;
  const value = response[edit.fieldId];
  return edit.allowed.includes(value) ? item.fixture.source.replace(edit.token,value) : null;
}
