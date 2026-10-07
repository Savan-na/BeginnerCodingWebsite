import type { CodeArrangeDefinition } from "../../content/schema/code-arrange";
import { ARRANGEMENT_POLICY, type ArrangementSnapshot, type CardPosition, type GeneratedLine } from "../contracts/code-arrange";

export function validPositions(d: CodeArrangeDefinition, cards: readonly CardPosition[]) {
  return cards.length === d.cards.length && new Set(cards.map(c => c.id)).size===cards.length && cards.every(c => d.cards.some(a => a.id===c.id) && Number.isInteger(c.depth) && c.depth>=0 && c.depth<=d.maxDepth);
}
export function generateSource(d: CodeArrangeDefinition, cards: readonly CardPosition[]) {
  if (!validPositions(d,cards)) throw new Error("Invalid arrangement snapshot");
  let source=""; const lines: GeneratedLine[]=[];
  cards.forEach((card,index) => { const text="    ".repeat(card.depth)+d.cards.find(c => c.id===card.id)!.text; const start=source.length; source+=text+"\n";lines.push({cardId:card.id,line:index+1,start,end:start+text.length}); });
  return {source,lines};
}
export function changeArrangement(d: CodeArrangeDefinition, cards: readonly CardPosition[], id: string, action: "up"|"down"|"indent"|"outdent") {
  if (!validPositions(d,cards)) throw new Error("Invalid arrangement");
  const next=cards.map(c => ({...c})), index=next.findIndex(c => c.id===id); if(index<0) return next;
  if(action==="up" || action==="down") {const target=index+(action==="up"?-1:1);if(target>=0&&target<next.length) [next[index],next[target]]=[next[target],next[index]];}
  else next[index].depth=Math.max(0,Math.min(d.maxDepth,next[index].depth+(action==="indent"?1:-1)));
  return next;
}
export function evaluateArrangement(d: CodeArrangeDefinition,cards: readonly CardPosition[]) {
  const valid=validPositions(d,cards),order=valid&&d.before.every(([a,b]) => cards.findIndex(c => c.id===a)<cards.findIndex(c => c.id===b)),indentation=valid&&cards.every(c => c.depth===d.cards.find(a => a.id===c.id)!.depth);
  return {order:{pass:order,message:order?"The dependencies are in order.":"Check which values must exist before a line can use them."},indentation:{pass:indentation,message:indentation?"The lines are at their intended block depth.":"Check which actions repeat inside the loop and which happen once outside it."},syntaxRecall:"not-assessed-syntax-supplied" as const};
}
export function snapshot(d: CodeArrangeDefinition,cards: readonly CardPosition[],revision: number): ArrangementSnapshot {
  return {policyVersion:ARRANGEMENT_POLICY,contentId:d.contentId,contentVersion:d.contentVersion,presentationVersion:d.version,revision,cards:cards.map(c => ({...c})),source:generateSource(d,cards).source};
}
export function sameArrangement(a: ArrangementSnapshot,b: ArrangementSnapshot) {
  return a.policyVersion===ARRANGEMENT_POLICY&&b.policyVersion===ARRANGEMENT_POLICY&&a.contentId===b.contentId&&a.contentVersion===b.contentVersion&&a.presentationVersion===b.presentationVersion&&a.revision===b.revision&&a.source===b.source&&JSON.stringify(a.cards)===JSON.stringify(b.cards);
}
