import type { ExecutionResult } from "../contracts/runtime";
import type { SceneDefinition } from "../../content/interactions/twelve-scenes";

/**
 * Tracing tasks open only after the actual worker trace agrees with the authored path. Each scene
 * records the route that real Python produced (line numbers, output and, for a value tree, the traced
 * variable after each line), so a different authored context is checked in exactly the same way.
 */
export function verifiedSceneTrace(scene:SceneDefinition,result:ExecutionResult|null):boolean {
  const expected=scene.trace;
  if(!expected||!result||result.source!==scene.source||result.status!=="finished"||result.traceTruncated||result.error)return false;
  if(scene.method!=="flow-tree"&&scene.method!=="value-tree")return false;
  const lines=result.trace.filter(event=>event.event==="line");
  if(result.stdout!==expected.stdout||lines.map(event=>event.line).join(",")!==expected.lines)return false;
  if(scene.method==="flow-tree")return true;
  if(!expected.name||expected.values===undefined)return false;
  const after=lines.map((_,i)=>result.trace.find((event,index)=>index>result.trace.indexOf(lines[i])&&(event.event==="line"||event.event==="return"))?.locals[expected.name!]?.display);
  return after.join(",")===expected.values;
}
