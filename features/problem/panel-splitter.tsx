"use client";
import { useEffect, useRef, useState } from "react";
import { clampPanelSize, keyboardStep, layoutStorageKey, panelLimits, readPanelSizes, type PanelKind } from "../../lib/presentation/panel-layout";

/** Which element each divider resizes, the CSS variable it sets, and on which axis. */
const config: Record<PanelKind, { target: string; variable: string; axis: "x" | "y"; sign: 1 | -1; container: string }> = {
  problem: { target: ".problem-pane", variable: "--problem-w", axis: "x", sign: 1, container: ".learning-workspace" },
  plan: { target: ".plan-region", variable: "--plan-h", axis: "y", sign: 1, container: ".workspace-main" },
  panel: { target: ".context-pane", variable: "--panel-h", axis: "y", sign: -1, container: ".workspace-main" },
  brief: { target: ".practice-brief", variable: "--brief-w", axis: "x", sign: 1, container: ".practice-problem" },
  results: { target: ".results-dock", variable: "--results-h", axis: "y", sign: -1, container: ".practice-code" },
};
const others: Record<PanelKind, string[]> = { problem: [], plan: [".context-pane:not([hidden])"], panel: [".plan-region"], brief: [], results: [".practice-toolbar", ".file-tabs", ".advanced-answer", ".advanced-pseudocode-panel"] };

function measure(kind: PanelKind, from: HTMLElement) {
  const { target, axis, container } = config[kind];
  const host = from.closest<HTMLElement>(container), element = host?.querySelector<HTMLElement>(target);
  if (!host || !element) return null;
  const size = (e: HTMLElement) => axis === "x" ? e.offsetWidth : e.offsetHeight;
  const rest = others[kind].reduce((sum, selector) => sum + (host.querySelector<HTMLElement>(selector) ? size(host.querySelector<HTMLElement>(selector)!) : 0), 0);
  const total = (axis === "x" ? host.clientWidth : host.clientHeight) - rest - 40;
  return { host, current: size(element), available: total };
}

/**
 * Draggable, keyboard-operable divider between workspace regions (decision 0006 refinement R3).
 * Sets a CSS variable on the layout and remembers the size on this browser. Presentation only.
 */
export function PanelSplitter({ kind, label }: { kind: PanelKind; label: string }) {
  const self = useRef<HTMLDivElement>(null);
  const [now, setNow] = useState<number | undefined>(undefined);
  const { axis, sign, variable } = config[kind];
  const apply = (requested: number, save: boolean) => {
    const found = self.current && measure(kind, self.current); if (!found) return;
    const value = clampPanelSize(kind, requested, found.available);
    found.host.style.setProperty(variable, `${value}px`); setNow(value);
    if (save) try { localStorage.setItem(layoutStorageKey, JSON.stringify({ ...readPanelSizes(localStorage.getItem(layoutStorageKey)), [kind]: value })); } catch { /* optional */ }
  };
  const reset = () => {
    const host = self.current?.closest<HTMLElement>(config[kind].container); host?.style.removeProperty(variable); setNow(undefined);
    try { const sizes = readPanelSizes(localStorage.getItem(layoutStorageKey)); delete sizes[kind]; localStorage.setItem(layoutStorageKey, JSON.stringify(sizes)); } catch { /* optional */ }
  };
  useEffect(() => {
    let stored: number | undefined;
    try { stored = readPanelSizes(localStorage.getItem(layoutStorageKey))[kind]; } catch { /* defaults */ }
    const host = self.current?.closest<HTMLElement>(config[kind].container);
    if (host && stored !== undefined) host.style.setProperty(variable, `${stored}px`);
  }, [kind, variable]);
  const current = () => (self.current && measure(kind, self.current)?.current) ?? panelLimits[kind].min;
  const [less, more] = axis === "x" ? ["ArrowLeft", "ArrowRight"] : ["ArrowUp", "ArrowDown"];
  return <div ref={self} className={`panel-splitter splitter-${axis} splitter-${kind}`} role="separator" aria-orientation={axis === "x" ? "vertical" : "horizontal"} aria-label={label} tabIndex={0}
    aria-valuemin={panelLimits[kind].min} aria-valuemax={panelLimits[kind].max} aria-valuenow={now} data-testid={`splitter-${kind}`}
    title="Drag to resize · double-click to reset"
    onFocus={() => setNow(current())}
    onKeyDown={(event) => {
      const delta = event.key === less ? -keyboardStep * sign : event.key === more ? keyboardStep * sign : 0;
      if (delta) { event.preventDefault(); apply(current() + delta, true); }
      else if (event.key === "Home") { event.preventDefault(); apply(panelLimits[kind].min, true); }
      else if (event.key === "End") { event.preventDefault(); apply(panelLimits[kind].max, true); }
    }}
    onDoubleClick={reset}
    onMouseDown={(event) => event.preventDefault() /* no text selection while dragging */}
    onPointerDown={(event) => {
      if (event.button !== 0) return;
      event.preventDefault();
      const target = event.currentTarget, start = axis === "x" ? event.clientX : event.clientY, origin = current();
      target.setPointerCapture(event.pointerId); target.dataset.dragging = "true";
      let latest = origin;
      const move = (e: PointerEvent) => { latest = origin + ((axis === "x" ? e.clientX : e.clientY) - start) * sign; apply(latest, false); };
      const end = () => { target.removeEventListener("pointermove", move); target.removeEventListener("pointerup", end); target.removeEventListener("pointercancel", end); delete target.dataset.dragging; apply(latest, true); };
      target.addEventListener("pointermove", move); target.addEventListener("pointerup", end); target.addEventListener("pointercancel", end);
    }}>
    <span aria-hidden="true" />
  </div>;
}
