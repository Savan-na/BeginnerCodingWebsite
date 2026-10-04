"use client";
import { useEffect, useRef, useState } from "react";
import type * as Monaco from "monaco-editor";

interface Props { initialSource: string; onChange: (source: string) => void }
export function PythonEditor({ initialSource, onChange }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const callback = useRef(onChange);
  const [status, setStatus] = useState("Loading Python editor…");
  useEffect(() => { callback.current = onChange; }, [onChange]);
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
        });
        // A decoration is a source-free editor overlay; no mandatory source slots.
        editor.createDecorationsCollection([{ range: new monaco.Range(1, 1, 1, 1), options: { isWholeLine: true, className: "source-orientation", hoverMessage: { value: "Ordinary editable Python source" } } }]);
        subscription = model.onDidChangeContent(() => callback.current(model!.getValue()));
        setStatus("Monaco ready · Python");
      } catch { if (!cancelled) setStatus("Editor failed to load. Reload the page to try again."); }
    }
    void start();
    return () => { cancelled = true; subscription?.dispose(); editor?.dispose(); model?.dispose(); };
  }, [initialSource]);
  return <div>
    <p className="component-status" role="status">{status}</p>
    <div ref={host} className="editor-host" data-testid="monaco-editor" />
  </div>;
}
