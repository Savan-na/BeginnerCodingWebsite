import type { ExecutionResult } from "../contracts/runtime";
import type { SceneDefinition } from "../../content/interactions/twelve-scenes";

/** Tracing tasks open only after the actual worker trace agrees with the authored path. */
export function verifiedSceneTrace(scene:SceneDefinition,result:ExecutionResult|null):boolean {
  if(!result||result.source!==scene.source||result.status!=="finished"||result.traceTruncated||result.error)return false;
  const lines=result.trace.filter(event=>event.event==="line");
  if(scene.method==="flow-tree")return result.stdout==="1\n"&&lines.map(event=>event.line).join(",")==="1,2,3,4,3,4,5,3,6";
  if(scene.method==="value-tree"){
    if(result.stdout!=="5\n"||lines.map(event=>event.line).join(",")!=="1,2,3,2,3,2,4")return false;
    const after=lines.map((_,i)=>result.trace.find((event,index)=>index>result.trace.indexOf(lines[i])&&(event.event==="line"||event.event==="return"))?.locals.total?.display);
    return after.join(",")==="0,0,2,2,5,5,5";
  }
  return false;
}
