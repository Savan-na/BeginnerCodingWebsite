import type { MicroDefinition } from "../../content/schema/micro";

/**
 * How each field of an authored short task is answered (decision 0013 §2). Presentation only: the
 * response shape, evaluation and evidence are the same whichever interaction is shown.
 *
 * - edit: the program's editable value, changed in place in the code;
 * - line: a line number of the shown program (Bug Hunt), clicked in the code;
 * - fragment: a piece of the shown program (Bug Hunt), clicked in the code; only when every choice
 *   appears exactly once and no two overlap, otherwise the field falls back to tap;
 * - group: two or more fields sharing the same few choices, sorted into those groups;
 * - text: a typed value;
 * - tap: one tap on a choice.
 */
export type FieldShape =
  | { kind: "edit" } | { kind: "line" } | { kind: "text" } | { kind: "tap" }
  | { kind: "fragment"; spans: Record<string, readonly [number, number]> }
  | { kind: "group"; groups: readonly string[] };

/** Where `needle` occurs in `source`, ignoring spaces, as [start, end) offsets. */
export function looseMatches(source: string, needle: string): [number, number][] {
  const want = needle.replace(/\s+/g, ""), found: [number, number][] = [];
  if (!want) return found;
  for (let i = 0; i < source.length; i++) {
    if (/\s/.test(source[i])) continue;
    let j = i, k = 0;
    while (j < source.length && k < want.length) { if (/\s/.test(source[j])) { j++; continue; } if (source[j] !== want[k]) break; j++; k++; }
    if (k === want.length) found.push([i, j]);
  }
  return found;
}

export function fieldShapes(item: MicroDefinition): Record<string, FieldShape> {
  const shapes: Record<string, FieldShape> = {}, source = item.fixture?.source ?? "", lines = source.split("\n").length;
  const bugHunt = item.form === "Bug Hunt" && !!item.fixture;
  for (const f of item.fields) {
    if (item.fixture?.editableValue?.fieldId === f.id) { shapes[f.id] = { kind: "edit" }; continue; }
    if (!f.choices.length) { shapes[f.id] = { kind: "text" }; continue; }
    if (bugHunt && f.choices.every((c) => /^\d+$/.test(c) && Number(c) >= 1 && Number(c) <= lines)) { shapes[f.id] = { kind: "line" }; continue; }
    if (bugHunt && f.choices.length > 1) {
      const spans = f.choices.map((c) => looseMatches(source, c));
      const ranges = spans.map((s) => s[0]);
      const overlap = ranges.some((a, i) => ranges.some((b, j) => i !== j && a && b && a[0] < b[1] && b[0] < a[1]));
      if (spans.every((s) => s.length === 1) && !overlap) { shapes[f.id] = { kind: "fragment", spans: Object.fromEntries(f.choices.map((c, i) => [c, ranges[i]])) }; continue; }
    }
    shapes[f.id] = { kind: "tap" };
  }
  // Fields that share one small set of choices become groups to sort into.
  const key = (choices: readonly string[]) => [...choices].sort().join("\u0000");
  const tapFields = item.fields.filter((f) => shapes[f.id].kind === "tap");
  for (const f of tapFields) {
    const same = tapFields.filter((g) => key(g.choices) === key(f.choices));
    if (same.length >= 2 && f.choices.length <= 4 && f.choices.every((c) => c.length <= 24)) shapes[f.id] = { kind: "group", groups: same[0].choices };
  }
  return shapes;
}

/** True when the task is checked as soon as every answer is given (no typed answer, no ordering). */
export function checksItself(item: MicroDefinition, shapes: Record<string, FieldShape>): boolean {
  return item.answer.kind !== "order" && item.fields.every((f) => shapes[f.id].kind !== "text");
}
