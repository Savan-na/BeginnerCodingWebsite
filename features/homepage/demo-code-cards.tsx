import type { DemoExample } from "../../lib/homepage/demo";
import type { CardPosition } from "../../lib/contracts/code-arrange";

export function DemoCodeCards({ example, cards, highlighted = [], currentCard, onSelect, onMove }: {
  example: DemoExample; cards: CardPosition[]; highlighted?: string[]; currentCard?: string;
  onSelect?: (id: string) => void; onMove?: (id: string, action: "up" | "down" | "indent" | "outdent") => void;
}) {
  return <ol className="demo-code-stack" aria-label="Demo Python lines">{cards.map((card, index) => <li key={card.id} data-demo-card={card.id} data-depth={card.depth} data-linked={highlighted.includes(card.id)} data-current={currentCard === card.id} style={{ paddingLeft: `${12 + card.depth * 24}px` }}>
    <span className="demo-line-number">{index + 1}</span>
    {onSelect ? <button className="demo-code-link" aria-label={`Show meaning of ${card.id} line`} aria-pressed={highlighted.includes(card.id)} onFocus={() => onSelect(card.id)} onClick={() => onSelect(card.id)}><code>{example.arrangement.cards.find(c => c.id === card.id)!.text}</code></button> : <code>{example.arrangement.cards.find(c => c.id === card.id)!.text}</code>}
    {currentCard === card.id && <span className="demo-location">← Current recorded line</span>}
    {onMove && <><span className="demo-depth">Indentation {card.depth === 0 ? "outside the loop" : "inside the loop"}</span><div className="demo-card-controls">{(["up", "down", "indent", "outdent"] as const).map(action => {
      const label = action === "up" ? "Move up" : action === "down" ? "Move down" : action === "indent" ? "Indent" : "Outdent";
      return <button key={action} aria-label={`${label} ${card.id}`} disabled={action === "up" ? index === 0 : action === "down" ? index === cards.length - 1 : action === "indent" ? card.depth === example.arrangement.maxDepth : card.depth === 0} onClick={() => onMove(card.id, action)}><span aria-hidden="true">{action === "up" ? "↑ " : action === "down" ? "↓ " : action === "indent" ? "→ " : "← "}</span>{label}</button>;
    })}</div></>}
  </li>)}</ol>;
}
