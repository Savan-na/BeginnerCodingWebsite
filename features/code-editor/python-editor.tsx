"use client";
import { useEffect, useRef, useState } from "react";
import type * as Monaco from "monaco-editor";
import type { StepHighlight } from "../../lib/contracts/next-step-flow";

export interface PythonEditorHandle { monaco: typeof Monaco; editor: Monaco.editor.ICodeEditor }
interface Props { initialSource: string; onChange: (source: string) => void; onReady?: (handle: PythonEditorHandle | null) => void; highlight?: StepHighlight | null; learner?: boolean }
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
          ariaLabel: "Python source", accessibilitySupport: "on", wordWrap: "on",
          padding: { top: 16 }, quickSuggestions: false, parameterHints: { enabled: false },
          theme: learner ? "vs-dark" : "vs", // The learner workspace follows the VS Code dark theme.
        });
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
  return <div>
    <link rel="stylesheet" href="/vendor/monaco/editor.css" precedence="monaco" />
    <p className="component-status" role="status" data-testid="editor-status" data-state={status === "Monaco ready · Python" ? "ready" : status.startsWith("Editor failed") ? "failed" : "loading"}>{learner && status === "Monaco ready · Python" ? "Python editor ready" : status}</p>
    <div ref={host} className="editor-host" data-testid="monaco-editor" />
  </div>;
}
