"use client";
import type { ReactNode } from "react";
import type { LearnerPresentation } from "../../content/schema/learner-presentation";
import { Chevron } from "../ui/chevron";
type FlowNode = LearnerPresentation["flow"][number];
export function AverageFlow({presentation,node}:{presentation:LearnerPresentation;node:(item:FlowNode) => ReactNode}) {
  return <ol className="logic-flow" aria-label="Programming logic"><li>{node(presentation.flow[0])}</li><li><span className="flow-arrow" aria-hidden="true"><Chevron direction="right" /></span><div className="flow-branch">{node(presentation.flow[1])}{node(presentation.flow[2])}<p className="note">SUM and COUNT independently use the same collection.</p></div></li>{presentation.flow.slice(3).map((item) => <li key={item.id}><span className="flow-arrow" aria-hidden="true"><Chevron direction="right" /></span>{node(item)}</li>)}</ol>;
}
