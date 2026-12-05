"use client";
import { useEffect, useRef, useState } from "react";
import type * as Monaco from "monaco-editor";
import type { StepHighlight } from "../../lib/contracts/next-step-flow";

export interface PythonEditorHandle { monaco: typeof Monaco; editor: Monaco.editor.ICodeEditor }
interface Props { initialSource: string; onChange: (source: string) => void; onReady?: (handle: PythonEditorHandle | null) => void; highlight?: StepHighlight | null; learner?: boolean }
/** Shown while the editor has focus, and read as part of its name. */
const KEY_HINT = "Tab indents. Press Esc, then Tab, to leave the editor.";

/** Move focus to the next (or previous) control outside the editor, in page order. */
function leaveEditor(editorHost: HTMLElement, backwards: boolean) {
  const all = [...document.querySelectorAll<HTMLElement>("a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex='-1'])")]
    .filter((el) => !editorHost.contains(el) && el.getClientRects().length > 0);
  const after = (el: HTMLElement) => (editorHost.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
  const target = backwards ? all.filter((el) => !after(el)).at(-1) : all.find(after);
  target?.focus();
}

export function PythonEditor({ initialSource, onChange, onReady, highlight, learner }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const callback = useRef(onChange);
  const readyCallback = useRef(onReady);
  const currentHighlight = useRef(highlight);
  const connection = useRef<{ handle: PythonEditorHandle; decorations: Monaco.editor.IEditorDecorationsCollection } | null>(null);
  const [status, setStatus] = useState("Loading Python editor…");
  useEffect(() => { callback.current = onChange; }, [onChange]);
  useEffect(() => { readyCallback.current = onReady; }, [onReady]);
  useEffect(() => {
    currentHighlight.current = highlight;
    const current = connection.current;
    if (!current) return;
    const { monaco, editor } = current.handle, model = editor.getModel();
    current.decorations.set(highlight && model?.getValue() === highlight.source ? highlight.ranges.map((range) => {
      const start = model.getPositionAt(range.start), end = model.getPositionAt(range.end);
      return { range: new monaco.Range(start.lineNumber, start.column, end.lineNumber, end.column), options: { inlineClassName: "next-step-code", hoverMessage: { value: "Added by Next Step." } } };
    }) : []);
  }, [highlight]);
  useEffect(() => {
    let cancelled = false;
    let editor: Monaco.editor.IStandaloneCodeEditor | undefined;
    let model: Monaco.editor.ITextModel | undefined;
    let subscription: Monaco.IDisposable | undefined;
    async function start() {
      try {
        const environment = globalThis as typeof globalThis & { MonacoEnvironment?: Monaco.Environment };
        environment.MonacoEnvironment = { getWorker: () => new Worker("/vendor/monaco/editor.worker.js", { type: "module" }) };
        const url = "/vendor/monaco/editor.js";
        const monaco = await import(/* webpackIgnore: true */ url) as typeof Monaco;
        if (cancelled || !host.current) return;
        model = monaco.editor.createModel(initialSource, "python");
        editor = monaco.editor.create(host.current, {
          model, automaticLayout: true, minimap: { enabled: false }, fontSize: 16,
          lineNumbers: "on", tabSize: 4, insertSpaces: true, scrollBeyondLastLine: false,
          ariaLabel: `Python source. ${KEY_HINT}`, accessibilitySupport: "on", wordWrap: "on",
          padding: { top: 16 }, quickSuggestions: false, parameterHints: { enabled: false },
          theme: learner ? "vs-dark" : "vs", // The learner workspace follows the VS Code dark theme.
        });
        // Keyboard users (no keyboard trap): Tab indents code, so Escape lets the next Tab or Shift+Tab leave the editor.
        let leaving = false;
        editor.onKeyDown((e) => {
          if (e.keyCode === monaco.KeyCode.Escape) { leaving = true; return; }
          if (e.keyCode === monaco.KeyCode.Shift) return;
          if (leaving && e.keyCode === monaco.KeyCode.Tab && host.current) {
            e.preventDefault(); e.stopPropagation();
            leaving = false;
            leaveEditor(host.current, e.shiftKey);
            return;
          }
          leaving = false;
        });
        editor.onDidBlurEditorText(() => { leaving = false; });
        // A decoration is a source-free editor overlay; no mandatory source slots.
        editor.createDecorationsCollection([{ range: new monaco.Range(1, 1, 1, 1), options: { isWholeLine: true, className: "source-orientation" } }]);
        const decorations = editor.createDecorationsCollection([]);
        connection.current = { handle: { monaco, editor }, decorations };
        subscription = model.onDidChangeContent(() => {
          if (currentHighlight.current?.source !== model!.getValue()) decorations.clear();
          callback.current(model!.getValue());
        });
        readyCallback.current?.({ monaco, editor });
        setStatus("Monaco ready · Python");
      } catch { if (!cancelled) setStatus("Editor failed to load. Reload the page to try again."); }
    }
    void start();
    return () => { cancelled = true; readyCallback.current?.(null); connection.current = null; subscription?.dispose(); editor?.dispose(); model?.dispose(); };
  }, [initialSource, learner]);
  return <div className="python-editor">
    <link rel="stylesheet" href="/vendor/monaco/editor.css" precedence="monaco" />
    <p className="component-status" role="status" data-testid="editor-status" data-state={status === "Monaco ready · Python" ? "ready" : status.startsWith("Editor failed") ? "failed" : "loading"}>{learner && status === "Monaco ready · Python" ? "Python editor ready" : status}</p>
    <div ref={host} className="editor-host" data-testid="monaco-editor" />
    <p className="editor-keys" aria-hidden="true">{KEY_HINT}</p>
  </div>;
}
