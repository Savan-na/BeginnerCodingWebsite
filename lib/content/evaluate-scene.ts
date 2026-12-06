import type { SceneDefinition } from "../../content/interactions/twelve-scenes";

export type SceneResponse = string[] | Record<string,string>;
/** The authored answer contract is independent of the visual scene renderer. */
export function evaluateScene(scene:SceneDefinition,response:SceneResponse):boolean {
  if(scene.orderedIds){
    if(!Array.isArray(response)||response.length!==scene.orderedIds.length||new Set(response).size!==response.length||response.some(id=>!scene.orderedIds!.includes(id)))return false;
    return scene.orderingBefore?scene.orderingBefore.every(([a,b])=>response.indexOf(a)<response.indexOf(b)):response.every((id,i)=>id===scene.orderedIds![i]);
  }
  if(Array.isArray(response))return false;
  if(scene.steps)return scene.steps.length===Object.keys(response).length&&scene.steps.every(step=>response[step.id]===step.answer);
  if(scene.pieces&&scene.groups)return scene.pieces.length===Object.keys(response).length&&scene.pieces.every(piece=>response[piece.id]===(piece.role??scene.groups![piece.depth??0]));
  return Object.keys(response).length===1&&response.answer===scene.answer;
}
