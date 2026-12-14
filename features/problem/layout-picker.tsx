"use client";

import { useRef, useState, useSyncExternalStore } from "react";

const layouts = [
  { id: "two", label: "Two columns" },
  { id: "one", label: "Single column" },
  { id: "side", label: "Results sidebar" },
] as const;

type Layout = (typeof layouts)[number]["id"];
const preferenceKey = "beginner-python-workspace-view";
const preferenceEvent = "workspace-view-change";

function readLayout(): Layout | null {
  try {
    const value = localStorage.getItem(preferenceKey);
    return layouts.find(({ id }) => id === value)?.id ?? null;
  } catch {
    return null;
  }
}

function subscribe(listener: () => void) {
  window.addEventListener(preferenceEvent, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener(preferenceEvent, listener);
    window.removeEventListener("storage", listener);
  };
}

export function LayoutPicker({ chooseOnEntry = false }: { chooseOnEntry?: boolean }) {
  const saved = useSyncExternalStore(subscribe, readLayout, () => null);
  const [chosen, setChosen] = useState<Layout | null>(null);
  const [changing, setChanging] = useState(false);
  const picker = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const selected = chosen ?? saved ?? "two";
  const firstVisit = chooseOnEntry && !chosen && !saved;
  const open = firstVisit || changing;

  function close() {
    setChanging(false);
    requestAnimationFrame(() => opener.current?.focus());
  }

  function select(id: Layout) {
    setChosen(id);
    try {
      localStorage.setItem(preferenceKey, id);
      window.dispatchEvent(new Event(preferenceEvent));
    } catch {
      // The selection still works for this workspace if browser storage is unavailable.
    }
    close();
  }

  return <div ref={picker} className="layout-picker" data-workspace-layout={selected} data-layout-entry={firstVisit}>
    {open ? <section className="layout-choice-card" aria-labelledby="workspace-layout-heading">
      <h2 id="workspace-layout-heading">Choose a workspace layout</h2>
      <div className="layout-choices" role="group" aria-label="Workspace layout">
        {layouts.map(({ id, label }) => <button key={id} type="button" data-layout={id}
          aria-pressed={selected === id} onClick={() => select(id)}>
          <span className="layout-mini" aria-hidden="true"><i /><i /><i /><i /></span>
          {label}
        </button>)}
      </div>
      <p className="note">The problem, code and results stay the same. You can change your layout later.</p>
      {changing && <button type="button" className="bar-button" onClick={close}>Cancel</button>}
    </section> : <button ref={opener} type="button" className="bar-button" onClick={() => {
      setChanging(true);
      requestAnimationFrame(() => picker.current?.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus());
    }}>Change layout</button>}
  </div>;
}
