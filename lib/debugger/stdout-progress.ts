import type { ExecutionResult } from "../contracts/runtime";
/** Unicode code-point offsets captured in Python, never inferred from print text. */
export function capturedStdout(result: ExecutionResult,index:number): string|null {
  if(result.mode!=="trace"||result.stdoutCaptureVersion!==1||!Number.isInteger(index)||index<0||index>=result.trace.length) return null;
  const points=Array.from(result.stdout);let previous=0;
  for(const event of result.trace){const end=event.stdoutCodePointEnd;if(!Number.isSafeInteger(end)||end!<previous||end!>points.length) return null;previous=end!;}
  return points.slice(0,result.trace[index].stdoutCodePointEnd).join("");
}
