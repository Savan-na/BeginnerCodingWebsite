import type * as Monaco from "monaco-editor";
import type { EditEditorPort, EditorSnapshot } from "../../lib/contracts/edit-application";
import { candidateSource } from "../../lib/step-engine/plan-safe-edit";

/** Only coordinates/edit transactions; no curriculum, recogniser or selection decisions. */
export function monacoEditAdapter(monaco: typeof Monaco, editor: Monaco.editor.ICodeEditor): EditEditorPort {
  const model = editor.getModel();
  if (!model) throw new Error("Python model unavailable");
  function read(): EditorSnapshot {
    if (model!.isDisposed() || editor.getModel() !== model) throw new Error("Python model changed");
    const source = model!.getValue(), selection = editor.getSelection();
    if (!selection) throw new Error("Selection unavailable");
    return { source, modelId: model!.uri.toString(), version: model!.getVersionId(),
      selection: { source, start: model!.getOffsetAt(selection.getStartPosition()), end: model!.getOffsetAt(selection.getEndPosition()) } };
  }
  const sameModel = (a: EditorSnapshot, b: EditorSnapshot) => a.modelId === b.modelId && a.version === b.version && a.source === b.source;
  return {
    read,
    begin(before, edit) {
      if (!sameModel(before, read()) || editor.getOption(monaco.editor.EditorOption.readOnly)) return null;
      candidateSource(before.source, edit); // Validate offsets before touching Monaco.
      const selections = editor.getSelections()!;
      const start = model.getPositionAt(edit.start), end = model.getPositionAt(edit.end);
      // getPositionAt clamps invalid offsets / CRLF interiors; never silently clamp an operation.
      if (model.getOffsetAt(start) !== edit.start || model.getOffsetAt(end) !== edit.end) return null;
      const beforeEOL = model.getEOL();
      const plannedEOL = edit.text.includes("\r\n") ? "\r\n" : edit.text.includes("\n") ? "\n" : beforeEOL;
      if (plannedEOL !== beforeEOL && /[\r\n]/.test(before.source)) return null;
      editor.pushUndoStop();
      if (plannedEOL !== beforeEOL) {
        // Windows empty/single-line models default to CRLF. No learner line endings
        // exist here: align only hidden EOL metadata, in the same undo group.
        model.pushEditOperations(selections, [], () => selections);
        model.pushEOL(plannedEOL === "\n" ? monaco.editor.EndOfLineSequence.LF : monaco.editor.EndOfLineSequence.CRLF);
      }
      let inverse: Monaco.editor.IValidEditOperation[] = [];
      const applied = editor.executeEdits("validated-one-step", [{ range: new monaco.Range(start.lineNumber, start.column, end.lineNumber, end.column), text: edit.text }], (operations) => { inverse = operations; return selections; });
      editor.pushUndoStop();
      if (!applied) return null;
      const after = read();
      // Block manual editor writes while asynchronous post-edit verification is pending.
      editor.updateOptions({ readOnly: true });
      return {
        after,
        release() { if (!model.isDisposed() && editor.getModel() === model) editor.updateOptions({ readOnly: false }); },
        async rollback() {
          if (!sameModel(after, read())) return false; // Never overwrite a foreign writer's newer source.
          if (inverse.length !== 1) return false;
          // Merge the inverse with our own action: redo cannot resurrect a failed candidate.
          model.popStackElement();
          model.pushEditOperations(selections, inverse, () => selections);
          if (model.getEOL() !== beforeEOL) model.pushEOL(beforeEOL === "\n" ? monaco.editor.EndOfLineSequence.LF : monaco.editor.EndOfLineSequence.CRLF);
          model.pushStackElement(); editor.setSelections(selections);
          return read().source === before.source;
        },
      };
    },
    async undo(expected) {
      if (!sameModel(expected, read()) || !model.canUndo()) return false;
      await model.undo(); return true;
    },
    observe(listener) { return model.onDidChangeContent((event) => listener(read(), event.isUndoing)); },
  };
}
