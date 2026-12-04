import type { PythonEditorHandle } from "../code-editor/python-editor";
import type { ReplayTrace } from "../../lib/contracts/trace-replay";
import type { TraceEvent } from "../../lib/contracts/runtime";
import { variablesAt } from "../../lib/debugger/replay";

export interface TraceHoverState { trace: ReplayTrace; event: TraceEvent }
const markdownEscape = (text: string) => text.replace(/[\\`*_{}[\]()#+\-.!|<>~]/g, (c) => "\\" + c);

/**
 * Editor hover for Step Through (decision 0006, D2). Shows the recorded value of a variable at
 * the current replay step, only while the replay belongs to the exact editor source. Read-only:
 * it never edits source, executes Python or changes evidence.
 */
export function traceHover({ editor, monaco }: PythonEditorHandle, current: () => TraceHoverState | null) {
  const model = editor.getModel();
  const provider = monaco.languages.registerHoverProvider("python", {
    provideHover(target, position) {
      const state = current();
      if (!model || target !== model || editor.getModel() !== model || !state || model.getValue() !== state.trace.context.source) return null;
      const word = model.getWordAtPosition(position);
      if (!word) return null;
      const found = variablesAt(state.trace, state.event).find((item) => item.name === word.word);
      if (!found) return null;
      const text = found.value ? `${markdownEscape(found.name)} = \`${found.value.display.replace(/`/g, "'")}\`` : `${markdownEscape(found.name)}: not created yet`;
      return { range: new monaco.Range(position.lineNumber, word.startColumn, position.lineNumber, word.endColumn), contents: [{ value: `${text}  \n*Recorded value before this step runs*` }] };
    },
  });
  return { dispose() { provider.dispose(); } };
}
