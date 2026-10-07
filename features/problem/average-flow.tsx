"use client";
import type { LearnerPresentation } from "../../content/schema/learner-presentation";
export function AverageFlow({presentation,pressed,onSelect}:{presentation:LearnerPresentation;pressed:(id:string) => boolean;onSelect:(id:string) => void}) {
  const button=(node:LearnerPresentation["flow"][number]) => <button className={`flow-node flow-${node.role}`} data-testid={node.id} aria-pressed={pressed(node.logicNodeId)} onFocus={() => onSelect(node.logicNodeId)} onClick={() => onSelect(node.logicNodeId)}><span className="flow-role">{node.role}</span><span>{node.label}</span></button>;
  return <ol className="logic-flow" aria-label="Programming logic"><li>{button(presentation.flow[0])}</li><li><span className="flow-arrow" aria-hidden="true">↓</span><div className="controls">{button(presentation.flow[1])}{button(presentation.flow[2])}</div><p>SUM and COUNT independently use the same collection.</p></li>{presentation.flow.slice(3).map((node) => <li key={node.id}><span className="flow-arrow" aria-hidden="true">↓</span>{button(node)}</li>)}</ol>;
}
