"use client";
import { useRef, useState, useSyncExternalStore, type SyntheticEvent } from "react";

/**
 * Guided focus (decision 0008 §4, owner requests PROMPTS 24 and 25). The Problem area is always
 * highlighted. The learner then chooses the areas in `order` one at a time; the area chosen last is
 * highlighted, and the next one in the order shows a short cue. Once chosen, the code area stays
 * highlighted. A control marked data-focus-to (Run) highlights the area it names, such as results.
 * This is presentation only: every area stays readable and usable, nothing is locked, and nothing
 * is recorded. Regions are marked with data-focus-region; the CSS lives in app/practice.css.
 */
export const ALWAYS_LIT = "problem";
export const STAYS_LIT = "code";

/** Pure: which areas are highlighted, and which one shows the "Next" cue. */
export function guidedState(order: readonly string[], active: string | null, codeChosen: boolean) {
  const lit = [ALWAYS_LIT, ...(active && active !== ALWAYS_LIT ? [active] : []), ...(codeChosen && active !== STAYS_LIT ? [STAYS_LIT] : [])];
  const at = active === null ? -1 : order.indexOf(active);
  const next = active !== null && at === -1 ? undefined : order[at + 1];
  return { lit, next };
}

/**
 * "All bright" (owner request PROMPTS 29): the learner can turn the dimming off, so every area is
 * fully bright and no cue is shown. The choice is remembered on this browser.
 */
export const ALL_BRIGHT_KEY = "beginner-coding-all-bright-v1";
const brightListeners = new Set<() => void>();
const readBright = () => { try { return localStorage.getItem(ALL_BRIGHT_KEY) === "on"; } catch { return false; } };
export function useAllBright() {
  const on = useSyncExternalStore((listener) => { brightListeners.add(listener); return () => brightListeners.delete(listener); }, readBright, () => false);
  const set = (next: boolean) => {
    try { if (next) localStorage.setItem(ALL_BRIGHT_KEY, "on"); else localStorage.removeItem(ALL_BRIGHT_KEY); } catch { /* optional */ }
    brightListeners.forEach((listener) => listener());
  };
  return [on, set] as const;
}

export function useGuidedFocus(order: readonly string[], allBright = false) {
  const [active, setActive] = useState<string | null>(null);
  const [codeChosen, setCodeChosen] = useState(false);
  // Only the learner chooses an area: focus moved by the page itself, such as the editor taking
  // focus when it loads, is ignored unless it follows the learner's own pointer or key press.
  const lastInput = useRef(-Infinity);
  const focus = (region: string) => {
    if (region === STAYS_LIT) setCodeChosen(true);
    setActive(region);
  };
  const choose = (event: SyntheticEvent) => {
    if (event.type === "pointerdown" || event.type === "keydown") lastInput.current = event.timeStamp;
    else if (event.timeStamp - lastInput.current > 1000) return;
    if (!(event.target instanceof Element)) return;
    const region = event.target.closest("[data-focus-region]")?.getAttribute("data-focus-region");
    if (region && region !== ALWAYS_LIT && region !== active) focus(region);
  };
  const after = (event: SyntheticEvent) => {
    if (!(event.target instanceof Element)) return;
    const to = event.target.closest("[data-focus-to]")?.getAttribute("data-focus-to");
    if (to) focus(to);
  };
  const { lit, next } = guidedState(order, active, codeChosen);
  return {
    active,
    focus,
    props: {
      ...(allBright ? { "data-all-bright": "" } : { "data-guided": "" }),
      "data-guide-lit": lit.join(" "),
      "data-guide-next": next ?? "",
      onPointerDownCapture: choose,
      onKeyDownCapture: (event: SyntheticEvent) => { lastInput.current = event.timeStamp; },
      onFocusCapture: choose,
      onClick: after,
    },
  };
}
