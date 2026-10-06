import type { PythonEditorHandle } from "../code-editor/python-editor";
import type { TraceLineMapping } from "../../lib/contracts/trace-replay";

/** Source-free overlay; clears synchronously on every model change, even Undo to identical text. */
export function traceDecoration({ editor, monaco }: PythonEditorHandle) {
  const model = editor.getModel(), decorations = editor.createDecorationsCollection([]);
  const subscription = model?.onDidChangeContent(() => decorations.clear());
  return {
    show(mapping: TraceLineMapping | null) {
      decorations.clear();
      if (!model || editor.getModel() !== model || !mapping || mapping.status !== "mapped" || model.getValue() !== mapping.source ||
          !Number.isSafeInteger(mapping.line) || mapping.line < 1 || mapping.line > model.getLineCount()) return;
      decorations.set([{ range: new monaco.Range(mapping.line, 1, mapping.line, model.getLineMaxColumn(mapping.line)), options: { isWholeLine: true, className: "trace-source-line", linesDecorationsClassName: "trace-line-marker", hoverMessage: { value: "Recorded trace event: inspect its event meaning and variable state in Debug replay." } } }]);
    },
    dispose() { subscription?.dispose(); decorations.clear(); },
  };
}
