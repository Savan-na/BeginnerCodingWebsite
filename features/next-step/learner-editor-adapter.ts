import type * as Monaco from "monaco-editor";
import type { HistorySnapshot, LearnerEditorPort } from "../../lib/contracts/next-step-flow";
import { monacoEditAdapter } from "../code-editor/monaco-edit-adapter";

/** Stable native undo-stack identity allows older actions to be undone after later undo. */
export function learnerEditorAdapter(monaco: typeof Monaco, editor: Monaco.editor.ICodeEditor): LearnerEditorPort {
  const base = monacoEditAdapter(monaco, editor), model = editor.getModel()!;
  const read = (): HistorySnapshot => ({ ...base.read(), undoVersion: model.getAlternativeVersionId() });
  return {
    ...base, read,
    begin(before, edit) {
      const transaction = base.begin(before, edit);
      return transaction && { ...transaction, after: read() };
    },
    async undo(expected) {
      const current = read(), saved = expected as HistorySnapshot;
      if (saved.undoVersion !== current.undoVersion || expected.source !== current.source || expected.modelId !== current.modelId) return false;
      // Only undo uses stable native history identity; edit plans are never rebased.
      return base.undo({ ...expected, version: current.version });
    },
    observeHistory(listener) {
      let previous = read();
      return model.onDidChangeContent((event) => {
        const next = read(); listener(previous, next, event.isUndoing, event.isRedoing); previous = next;
      });
    },
  };
}
