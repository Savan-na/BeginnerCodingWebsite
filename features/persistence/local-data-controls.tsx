"use client";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import type { LocalAttemptRecord, LocalSaveStatus } from "../../lib/contracts/local-attempt";
import type { ProblemDefinition } from "../../content/schema/problem";
import type { ProblemAssessment } from "../../lib/contracts/assessment";
import type { AttemptClassification } from "../../lib/contracts/attempt-classification";
import type { PythonEditorHandle } from "../code-editor/python-editor";
import type { LocalAttemptSession } from "./local-attempt-session";
import { historicalFinding } from "../../lib/persistence/local-lifecycle-policy";
import { planSourceReset, isSourceResetCurrent } from "../../lib/persistence/reset-source";

type Action = "new" | "reload" | "reset" | "restore";
const confirmations: Record<Action, { title: string; text: string; confirm: string }> = {
  new: { title: "Start this task again?", text: "This attempt ends and is kept in your history on this device, with its code and help. The new attempt starts with the starter code and no help history. Old Run results and editor Undo do not carry over. If local saving is paused or unavailable, history is kept in this tab only.", confirm: "Yes, start again" },
  reload: { title: "Reload the saved attempt?", text: "Discard this tab’s current unsaved source and help, and load the latest compatible saved attempt. No histories will be merged. You can export first to preserve this tab’s draft. Run results and editor Undo start fresh.", confirm: "Confirm reload saved attempt" },
  reset: { title: "Reset your code?", text: "Your code goes back to the starter code. You stay in the same attempt and your Hint and Next Step history stays. You can restore the exact code from before the reset.", confirm: "Yes, reset my code" },
  restore: { title: "Restore your code from before the reset?", text: "Your current code is replaced with the code you had just before the last reset. Your help history stays. Run again to check it.", confirm: "Yes, restore my code" },
};
export function LocalDataControls({ session, problem, handle, readFindings, status, disabled, notice, onNotice, onRestore, statusHost }: {
  statusHost: HTMLElement | null; session: LocalAttemptSession; problem: ProblemDefinition; handle: PythonEditorHandle | null; readFindings: () => { assessment: ProblemAssessment | null; classification: AttemptClassification | null };
  status: LocalSaveStatus; disabled: boolean; notice: string; onNotice: (message: string) => void; onRestore: (record: LocalAttemptRecord) => void;
}) {
  const [action, setAction] = useState<Action | null>(null), [busy, setBusy] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null), trigger = useRef<HTMLButtonElement | null>(null);
  const lastReset = session.metadataSnapshot().resets.at(-1)?.record.source;
  useEffect(() => {
    if (action && dialog.current && !dialog.current.open) dialog.current.showModal();
    // Closing a modal dialog restores focus to the element that opened it. A menu item no longer
    // exists by then, so return focus explicitly after the close, not before.
    if (!action && dialog.current?.open) { dialog.current.close(); trigger.current?.focus(); }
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
        replaceSource(plan.replacement); await session.flush(); onNotice("Code reset in the same attempt. Your help history stays, and you can restore the code from before the reset.");
      } else if (action === "restore") {
        if (lastReset === undefined) throw new Error("No pre-reset snapshot is available in this attempt.");
        replaceSource(lastReset); await session.flush(); onNotice("Code from before the reset restored. Your help history stays. Run again to check it.");
      } else {
        const result = action === "new" ? await session.startNew(historicalFinding(session.snapshot(), assessment, classification, new Date().toISOString())) : await session.reloadSaved();
        if (result.kind === "failed") throw new Error(result.message);
        onNotice(action === "new" ? "New attempt started. Your previous attempt is kept on this device, or in this tab when saving is paused or unavailable." : "Saved attempt reloaded. Concept analysis starts fresh; a fresh Run is required.");
        onRestore(result.record);
      }
      close();
    } catch (error) { onNotice(error instanceof Error ? error.message : "Local-data action failed; your work has been kept."); close(); }
    finally { setBusy(false); }
  };
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null), menuList = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!menuOpen) return;
    requestAnimationFrame(() => menuList.current?.querySelector<HTMLElement>("button:not(:disabled), a")?.focus());
    const outside = (event: PointerEvent) => { if (!menuList.current?.parentElement?.contains(event.target as Node)) setMenuOpen(false); };
    document.addEventListener("pointerdown", outside); return () => document.removeEventListener("pointerdown", outside);
  }, [menuOpen]);
  const choose = (next: Action) => { setMenuOpen(false); trigger.current = menuButton.current; setAction(next); };
  const exportData = async () => {
    setMenuOpen(false); setBusy(true);
    try {
      const data = await session.exportData();
      const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
      const link = document.createElement("a"); link.href = url; link.download = "beginner-coding-local-learning-v1.json"; link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      onNotice(`Local export created.${data.memoryDraft ? " Unsaved in-memory work is labelled separately." : ""}${data.omittedUnsupportedRecords ? ` ${data.omittedUnsupportedRecords} unsupported records omitted.` : ""}${!data.storageAvailable ? " Stored browser records could not be read; this export contains available in-memory data only." : ""}`);
    } catch (error) { onNotice(error instanceof Error ? error.message : "Export failed. Your data has been kept."); }
    finally { setBusy(false); menuButton.current?.focus(); }
  };
  const recovery = (["conflict", "paused", "invalid", "incompatible", "unavailable"] as string[]).includes(status.state);
  return <section className="local-data-controls" aria-label="Attempt options">
    <div className="more-menu" onKeyDown={(event) => { if (event.key === "Escape" && menuOpen) { setMenuOpen(false); menuButton.current?.focus(); } }}>
      <button ref={menuButton} data-testid="more-options" aria-label="More options" aria-haspopup="true" aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)}>⋯</button>
      {menuOpen && <div ref={menuList} className="more-menu-list" aria-label="Attempt options">
        <button disabled={disabled || busy || !handle} aria-label="Reset code" onClick={() => choose("reset")}>Reset code<small>Back to the starter code. Your help history stays.</small></button>
        {lastReset !== undefined && <button disabled={disabled || busy || !handle} aria-label="Restore code from before reset" onClick={() => choose("restore")}>Restore code from before reset<small>Undo the last reset in this attempt.</small></button>}
        <button data-testid="start-new-attempt" disabled={disabled || busy} aria-label="Start this task again" onClick={() => choose("new")}>Start this task again<small>A fresh attempt. This one is kept in your history.</small></button>
        <hr />
        {/* Kept in the workspace: an unsaved draft in this tab (conflict or storage unavailable) can only be exported from here. */}
        <button aria-label="Download this task's data" disabled={busy} onClick={() => void exportData()}>Download this task’s data<small>Includes unsaved work in this tab</small></button>
        <Link href="/data" aria-label="Your data">Your data…<small>Export or delete what is saved on this device</small></Link>
      </div>}
    </div>
    {statusHost && createPortal(<>
      {recovery && <div className="controls" aria-label="Local saving recovery">
        <button disabled={disabled || busy} onClick={(e) => request("reload", e.currentTarget)}>Reload saved attempt</button>
        <button disabled={busy || status.state === "paused"} onClick={() => { void session.pauseSaving(); onNotice("Continuing with the same in-memory attempt. Local saving is paused. Open the ⋯ menu and choose Download this task’s data to keep a copy."); }}>Continue without local saving</button>
      </div>}
      <p role="status" aria-live="polite" data-testid="lifecycle-notice">{notice}</p>
    </>, statusHost)}
    <dialog ref={dialog} aria-labelledby="local-confirm-title" aria-describedby="local-confirm-detail" onCancel={(e) => { e.preventDefault(); if (!busy) close(); }}>
      {action && <><h2 id="local-confirm-title">{confirmations[action].title}</h2><p id="local-confirm-detail">{confirmations[action].text}</p>
        <div className="controls"><button autoFocus disabled={busy} onClick={close}>Keep current work</button><button disabled={busy || disabled} onClick={() => void confirm()}>{confirmations[action].confirm}</button></div></>}
    </dialog>
  </section>;
}
