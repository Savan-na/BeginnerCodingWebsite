"use client";
import { useState, type DragEvent, type ReactNode } from "react";
import { checkArrangement, moveCard, placeCard, type ArrangeCard, type ArrangeFinding, type Arrangement, type WrongArrangeCard } from "../../lib/practice/arrange-check";
import { Chevron } from "../ui/chevron";

type Card = ArrangeCard;
type Wrong = WrongArrangeCard;
const depthLabel = ["main line", "inside loop", "inside if / Otherwise"];

/**
 * Ordering supplied cards (decision 0008 §3). Buttons do everything; dragging is an optional
 * shortcut. Check order explains the first problem and never moves a card. When `onRestore` is
 * given, Show the correct order restores the authored order in one action, as the learner's choice.
 */
export function ArrangeBoard({ name, cards, wrong, withDepth, state, onChange, render, onRestore }: {
  name: string;
  cards: readonly Card[];
  wrong: readonly Wrong[];
  withDepth: boolean;
  state: Arrangement;
  onChange: (next: Arrangement) => void;
  render?: (card: Card | Wrong) => ReactNode;
  onRestore?: () => void;
}) {
  const [finding, setFinding] = useState<ArrangeFinding | null>(null);
  const [dragged, setDragged] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const all = [...cards, ...wrong], cardOf = (id: string) => all.find((c) => c.id === id)!;
  const content = (id: string) => render ? render(cardOf(id)) : cardOf(id).text;
  const change = (next: Arrangement, message: string) => { onChange(next); setFinding(null); setAnnouncement(message); };
  const act = (id: string, action: Parameters<typeof moveCard>[2]) => {
    const next = moveCard(state, id, action);
    const at = next.order.indexOf(id);
    change(next, action === "aside" ? "Moved to Not needed." : action === "back" ? `Moved back, to position ${next.order.length}.`
      : action === "indent" || action === "outdent" ? `Depth: ${depthLabel[next.depths[id] ?? 0]}.` : `Position ${at + 1} of ${next.order.length}.`);
  };
  const drop = (beforeId: string | null) => (event: DragEvent) => {
    event.preventDefault();
    if (dragged) change(placeCard(state, dragged, beforeId), "Card moved.");
    setDragged(null);
  };
  const toAside = (event: DragEvent) => { event.preventDefault(); if (dragged && state.order.includes(dragged)) act(dragged, "aside"); setDragged(null); };
  const allow = (event: DragEvent) => event.preventDefault();

  return <div className="arrange-board" data-testid={`arrange-${name}`}>
    <ol className="arrange-list" aria-label="Your order" onDragOver={allow} onDrop={drop(null)}>
      {state.order.map((id, index) => {
        const depth = state.depths[id] ?? 0, text = cardOf(id).text;
        return <li key={id} className="arrange-item" data-card-id={id} data-depth={withDepth ? depth : undefined} data-flagged={finding?.cardId === id || undefined}
          style={withDepth ? { marginLeft: `${depth * 22}px` } : undefined}
          draggable onDragStart={() => setDragged(id)} onDragEnd={() => setDragged(null)} onDragOver={allow} onDrop={(e) => { e.stopPropagation(); drop(id)(e); }}>
          <span className="arrange-grip" aria-hidden="true">⋮⋮</span>
          <span className="arrange-text">{content(id)}{withDepth && <span className="arrange-depth"> · {depthLabel[depth]}</span>}</span>
          <span className="arrange-controls">
            <button aria-label={`Move up: ${text}`} disabled={index === 0} onClick={() => act(id, "up")}><Chevron direction="up" /></button>
            <button aria-label={`Move down: ${text}`} disabled={index === state.order.length - 1} onClick={() => act(id, "down")}><Chevron direction="down" /></button>
            {withDepth && <>
              <button aria-label={`Outdent: ${text}`} disabled={depth === 0} onClick={() => act(id, "outdent")}><Chevron direction="left" /></button>
              <button aria-label={`Indent: ${text}`} disabled={depth === 2} onClick={() => act(id, "indent")}><Chevron direction="right" /></button>
            </>}
            {wrong.length > 0 && <button aria-label={`Not needed: ${text}`} onClick={() => act(id, "aside")}>✕</button>}
          </span>
        </li>;
      })}
    </ol>
    {wrong.length > 0 && <div className="arrange-aside" onDragOver={allow} onDrop={toAside} data-testid={`arrange-${name}-aside`}>
      <p className="rule-label">Not needed</p>
      {state.unused.length === 0 ? <p className="note">Some cards are tempting but not needed. Put them here with ✕ or by dragging.</p>
        : <ul>{state.unused.map((id) => <li key={id} className="arrange-item" data-card-id={id} draggable onDragStart={() => setDragged(id)} onDragEnd={() => setDragged(null)}>
          <span className="arrange-text">{content(id)}</span>
          <span className="arrange-controls"><button aria-label={`Use again: ${cardOf(id).text}`} onClick={() => act(id, "back")}>Use again</button></span>
        </li>)}</ul>}
    </div>}
    <div className="arrange-check">
      <button onClick={() => setFinding(checkArrangement(cards, wrong, state, withDepth))}>Check order</button>
      {onRestore && <button onClick={() => { onRestore(); setFinding(null); setAnnouncement("The correct order is shown."); }}>Show the correct order</button>}
      {finding && <p role="status" className="arrange-finding" data-testid={`arrange-${name}-finding`} data-status={finding.status}>{finding.status === "pass" ? "✓ " : ""}{finding.message}</p>}
    </div>
    <span className="sr-only" role="status" aria-live="polite">{announcement}</span>
  </div>;
}
