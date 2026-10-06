import type { PythonEditorHandle } from "../code-editor/python-editor";
import type { TeachingErrorResult } from "../../lib/contracts/teaching-error";

/** Independent overlay, cleared synchronously by every source change. No text/selection/undo writes. */
export function errorDecoration({ editor, monaco }: PythonEditorHandle) {
  const model = editor.getModel(), decorations = editor.createDecorationsCollection([]);
  const subscription = model?.onDidChangeContent(() => decorations.clear());
  return {
    show(result: TeachingErrorResult | null) {
      decorations.clear();
      if (!result || !["explained", "unsupported"].includes(result.status) || result.location.status !== "mapped" || !model || editor.getModel() !== model || model.getValue() !== result.snapshot.source) return;
      const line = result.location.line;
      if (!Number.isSafeInteger(line) || line < 1 || line > model.getLineCount()) return;
      decorations.set([{ range: new monaco.Range(line, 1, line, model.getLineMaxColumn(line)), options: { isWholeLine: true, className: "teaching-error-line", linesDecorationsClassName: "teaching-error-marker", hoverMessage: { value: "Line reported by Python in this current Run." } } }]);
    },
    dispose() { subscription?.dispose(); decorations.clear(); },
  };
}
