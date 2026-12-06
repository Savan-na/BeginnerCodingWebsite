import { microCopy } from "../../lib/presentation/micro-copy";
import type { MicroDefinition } from "../../content/schema/micro";

export type ActivityKind = "warmup" | "select" | "sequence" | "arrange" | "predict" | "write" | "observe" | "mapping" | "bug" | "manipulate";
export interface ActivityGuidance { kind: ActivityKind; label: string; instruction: string }

/** Interaction mechanics only. No answer, curriculum, eligibility or evidence policy. */
export function microGuidance(item: MicroDefinition): ActivityGuidance {
  const specific = microCopy(item);
  const kinds = { "Quick Select": "select", Sequence: "sequence", Prediction: "predict", "Keyword Mapping": "mapping", "Bug Hunt": "bug", Manipulation: "manipulate" } as const;
  if (specific) return { kind: kinds[item.form], label: item.form === "Sequence" ? "Arrange Steps" : item.form === "Prediction" ? "Predict Output" : item.form, instruction: specific.instruction };
  const response = item.fields.some(field => !field.choices.length) ? "Enter your answer" : "Choose an answer";
  switch (item.form) {
    case "Quick Select": return { kind: "select", label: "Quick Select", instruction: `${response}, then click Check answer.` };
    case "Sequence": return { kind: "sequence", label: "Arrange Steps", instruction: "Move the steps into order, then click Check answer." };
    case "Prediction": return { kind: "predict", label: "Predict Output", instruction: `Read the code, ${response.toLowerCase()}, then click Check answer.` };
    case "Keyword Mapping": return { kind: "mapping", label: "Keyword Mapping", instruction: "Match each phrase to its role, then click Check answer." };
    case "Bug Hunt": return { kind: "bug", label: "Bug Hunt", instruction: `${response} about the bug, then click Check answer.` };
    case "Manipulation": return { kind: "manipulate", label: "Manipulation", instruction: "Change the value, click Inspect execution, then click Check answer." };
  }
}

/** A plain-words title for each kind of task (decision 0011 §2). */
export function plainTitle(kind: ActivityKind): string {
  return { warmup: "Warm-up", select: "Pick the right answer", sequence: "Put the steps in order", arrange: "Arrange the code", predict: "What will Python print?", write: "Write a short program", observe: "Run it and watch", mapping: "Match the words to the code", bug: "Find the bug", manipulate: "Change it and see what happens" }[kind];
}

export const writeGuidance: ActivityGuidance = { kind: "write", label: "Write Python", instruction: "Write a short Python solution, then click Run." };
export const observeGuidance: ActivityGuidance = { kind: "observe", label: "Run and Observe", instruction: "Click Play to watch the code run and see how values change." };
export function arrangeGuidance(hasIndentation: boolean): ActivityGuidance {
  return { kind: "arrange", label: "Arrange Code", instruction: hasIndentation ? "Put the code lines in order, indent the loop body, then click Play." : "Put the code lines in order, then click Play to see what happens." };
}

export function ActivityIcon({ kind }: { kind: ActivityKind }) {
  const paths: Record<ActivityKind, string> = {
    warmup: "M13 2 4 14h7l-1 8 9-12h-7z",
    select: "M5 6h14M5 12h7M5 18h7M15 16l2 2 4-5",
    sequence: "M7 4h14M7 12h14M7 20h14M3 4v16m-2-2 2 2 2-2",
    arrange: "M3 4h18v4H3zM7 10h14v4H7zM7 16h14v4H7z",
    predict: "M3 6h8l3 6-3 6H3m13-8 3 2-3 2",
    write: "m8 5-6 7 6 7m8-14 6 7-6 7m-3-17-2 20",
    observe: "m8 4 12 8-12 8z",
    mapping: "M3 6h6v6H3zM15 12h6v6h-6zM9 9h6m0 0-2-2m2 2-2 2",
    bug: "M8 9h8v9H8zM10 9V5h4v4M4 10h4m8 0h4M4 15h4m8 0h4M6 21l3-3m6 0 3 3",
    manipulate: "M3 6h18M3 12h18M3 18h18M7 3v6m10 0v6m-6 0v6",
  };
  return <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d={paths[kind]}/></svg>;
}

export function TaskGuidance({ guidance, position }: { guidance: ActivityGuidance; position?: { index: number; total: number } }) {
  return <div className="task-guidance" data-kind={guidance.kind} data-testid="task-guidance">
    {position && <p className="task-progress" data-testid="session-progress">Task {position.index + 1} of {position.total}</p>}
    <p className="task-type" data-testid="task-type"><ActivityIcon kind={guidance.kind}/><strong>{guidance.label}</strong></p>
    <p className="task-instruction" data-testid="task-instruction">{guidance.instruction}</p>
  </div>;
}
