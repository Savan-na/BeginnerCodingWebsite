"use client";
import { useEffect, useRef, useState } from "react";
import type { LocalAttemptRecord, LocalSaveStatus } from "../../lib/contracts/local-attempt";
import type { ProblemDefinition } from "../../content/schema/problem";
import type { ProblemAssessment } from "../../lib/contracts/assessment";
import type { AttemptClassification } from "../../lib/contracts/attempt-classification";
import type { PythonEditorHandle } from "../code-editor/python-editor";
import type { LocalAttemptSession } from "./local-attempt-session";
import { historicalFinding } from "../../lib/persistence/local-lifecycle-policy";
import { planSourceReset, isSourceResetCurrent } from "../../lib/persistence/reset-source";

type Action = "new" | "delete" | "reload" | "reset" | "restore";
const confirmations: Record<Action, { title: string; text: string; confirm: string }> = {
  new: { title: "Start a new attempt?", text: "End this attempt and keep its closing source and help as local history. The new attempt starts with starter code and no help history. Old Run results, repair consent and editor Undo will not carry over. If local saving is paused or unavailable, history is kept in this tab only.", confirm: "Confirm new attempt" },
  delete: { title: "Delete local learning data?", text: "Remove this product’s current and historical learning records on this browser, including source and help history. This cannot be undone. A fresh attempt will replace the current workspace. There is no cloud or account data in this workspace.", confirm: "Confirm local deletion" },
  reload: { title: "Reload the saved attempt?", text: "Discard this tab’s current unsaved source and help, and load the latest compatible saved attempt. No histories will be merged. You can export first to preserve this tab’s draft. Run results and editor Undo start fresh.", confirm: "Confirm reload saved attempt" },
  reset: { title: "Reset source in this attempt?", text: "Replace your code with the authored starter source. Your attempt ID, Hint and Next Step history stay. You can restore the exact pre-reset source in this attempt; Reset does not erase help used.", confirm: "Confirm source reset" },
  restore: { title: "Restore the pre-reset source?", text: "Replace the current code with the last pre-reset snapshot from this attempt. Your assistance history stays. Run again to establish current functional results.", confirm: "Confirm source restoration" },
};
export function LocalDataControls({ session, problem, handle, readFindings, status, disabled, notice, onNotice, onRestore }: {
  session: LocalAttemptSession; problem: ProblemDefinition; handle: PythonEditorHandle | null; readFindings: () => { assessment: ProblemAssessment | null; classification: AttemptClassification | null };
  status: LocalSaveStatus; disabled: boolean; notice: string; onNotice: (message: string) => void; onRestore: (record: LocalAttemptRecord) => void;
}) {
  const [action, setAction] = useState<Action | null>(null), [busy, setBusy] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null), trigger = useRef<HTMLButtonElement | null>(null);
  const lastReset = session.metadataSnapshot().resets.at(-1)?.record.source;
  useEffect(() => {
    if (action && dialog.current && !dialog.current.open) dialog.current.showModal();
    if (!action && dialog.current?.open) dialog.current.close();
  }, [action]);
  const close = () => { setAction(null); trigger.current?.focus(); };
  const request = (next: Action, button: HTMLButtonElement) => { trigger.current = button; setAction(next); };
  const replaceSource = (source: string) => {
    const model = handle?.editor.getModel();
    if (!handle || !model || model.isDisposed()) throw new Error("Editor is not ready; source has been kept.");
    handle.editor.pushUndoStop();
    if (source.includes("\n")) model.pushEOL(source.includes("\r\n") ? handle.monaco.editor.EndOfLineSequence.CRLF : handle.monaco.editor.EndOfLineSequence.LF);
    if (!handle.editor.executeEdits("explicit-local-source-reset", [{ range: model.getFullModelRange(), text: source, forceMoveMarkers: true }])) throw new Error("Source replacement was not accepted by the editor.");
    handle.editor.pushUndoStop();
    if (model.getValue() !== source) throw new Error("Exact source restoration could not be verified. The pre-reset snapshot remains available.");
  };
  const confirm = async () => {
    if (!action || busy || disabled) return;
    setBusy(true);
    try {
      const { assessment, classification } = readFindings(); // Synchronous evidence, not a potentially older React render.
      if (action === "reset") {
        const model = handle?.editor.getModel(), record = session.snapshot();
        const plan = model ? planSourceReset(record, model.getValue(), problem) : null;
        if (!plan || !isSourceResetCurrent(plan, session.snapshot(), model!.getValue())) throw new Error("Source changed; no reset was applied. Review the current source and try again.");
        session.recordReset(historicalFinding(record, assessment, classification, new Date().toISOString()));
        replaceSource(plan.replacement); await session.flush(); onNotice("Source reset within the same attempt. All help history stays; the pre-reset snapshot is available.");
      } else if (action === "restore") {
        if (lastReset === undefined) throw new Error("No pre-reset snapshot is available in this attempt.");
        replaceSource(lastReset); await session.flush(); onNotice("Pre-reset source restored. Help history stays; use a fresh Run for current results.");
      } else {
        const result = action === "new" ? await session.startNew(historicalFinding(session.snapshot(), assessment, classification, new Date().toISOString())) : action === "delete" ? await session.deleteLocal() : await session.reloadSaved();
        if (result.kind === "failed") throw new Error(result.message);
        onNotice(action === "delete" ? "Local learning data deleted on this browser. You are in a fresh attempt." : action === "new" ? "New attempt started. Previous evidence was preserved locally, or in this tab when saving is paused/unavailable." : "Saved attempt reloaded. Concept analysis starts fresh; a fresh Run is required.");
        onRestore(result.record);
      }
      close();
    } catch (error) { onNotice(error instanceof Error ? error.message : "Local-data action failed; your work has been kept."); close(); }
    finally { setBusy(false); }
  };
  const exportData = async () => {
    setBusy(true);
    try {
      const data = await session.exportData();
      const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
      const link = document.createElement("a"); link.href = url; link.download = "beginner-coding-local-learning-v1.json"; link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      onNotice(`Local export created.${data.memoryDraft ? " Unsaved in-memory work is labelled separately." : ""}${data.omittedUnsupportedRecords ? ` ${data.omittedUnsupportedRecords} unsupported records omitted.` : ""}${!data.storageAvailable ? " Stored browser records could not be read; this export contains available in-memory data only." : ""}`);
    } catch (error) { onNotice(error instanceof Error ? error.message : "Export failed. Your data has been kept."); }
    finally { setBusy(false); }
  };
  return <section className="local-data-controls" aria-labelledby="local-data-heading">
    <h3 id="local-data-heading">Attempt and local data</h3>
    <details><summary>About attempts and local data</summary><p className="note">Reset keeps this attempt and its help. Starting again ends it and begins a separate attempt. Data stays on this browser; there is no cloud backup.</p></details>
    <div className="controls">
      <button disabled={disabled || busy || !handle} onClick={(e) => request("reset", e.currentTarget)}>Reset source</button>
      {lastReset !== undefined && <button disabled={disabled || busy || !handle} onClick={(e) => request("restore", e.currentTarget)}>Restore pre-reset source</button>}
      <button data-testid="start-new-attempt" disabled={disabled || busy} onClick={(e) => request("new", e.currentTarget)}>Start new attempt</button>
      <button disabled={busy} onClick={() => void exportData()}>Export local learning data</button>
      <button disabled={disabled || busy} onClick={(e) => request("delete", e.currentTarget)}>Delete local learning data</button>
    </div>
    {(["conflict", "paused", "invalid", "incompatible", "unavailable"] as string[]).includes(status.state) && <div className="controls" aria-label="Local saving recovery">
      <button disabled={disabled || busy} onClick={(e) => request("reload", e.currentTarget)}>Reload saved attempt</button>
      <button disabled={busy || status.state === "paused"} onClick={() => { void session.pauseSaving(); onNotice("Continuing with the same in-memory attempt. Local saving is paused; export can preserve your work."); }}>Continue without local saving</button>
    </div>}
    <p role="status" aria-live="polite" data-testid="lifecycle-notice">{notice}</p>
    <dialog ref={dialog} aria-labelledby="local-confirm-title" aria-describedby="local-confirm-detail" onCancel={(e) => { e.preventDefault(); if (!busy) close(); }}>
      {action && <><h2 id="local-confirm-title">{confirmations[action].title}</h2><p id="local-confirm-detail">{confirmations[action].text}</p>
        <div className="controls"><button autoFocus disabled={busy} onClick={close}>Keep current work</button><button disabled={busy || disabled} onClick={() => void confirm()}>{confirmations[action].confirm}</button></div></>}
    </dialog>
  </section>;
}
