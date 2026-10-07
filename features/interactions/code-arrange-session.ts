import type { CodeArrangeDefinition } from "../../content/schema/code-arrange";
import type { CardPosition, ArrangementSnapshot } from "../../lib/contracts/code-arrange";
import type { ExecutionResult, RuntimeState } from "../../lib/contracts/runtime";
import type { ReplayState } from "../../lib/contracts/trace-replay";
import { generateSource, sameArrangement, snapshot } from "../../lib/content/code-arrange";
import { TraceReplayController, initialReplayState } from "../../lib/debugger/replay";
import { PythonWorkerClient, initialRuntimeState, type WorkerPort } from "../runtime/worker-client";

export interface LabExecution { runtime:RuntimeState; replay:ReplayState; result:ExecutionResult|null }
export class CodeArrangeSession {
  private current:ArrangementSnapshot;
  private pending:ArrangementSnapshot|null=null;
  private view:LabExecution={runtime:initialRuntimeState,replay:initialReplayState,result:null};
  private replay:TraceReplayController;
  private worker:PythonWorkerClient;
  private disposed=false;
  constructor(private readonly definition:CodeArrangeDefinition,cards:CardPosition[],private readonly publish:(state:LabExecution)=>void,createWorker?:()=>WorkerPort,private readonly autoReplay=true) {
    this.current=snapshot(definition,cards,0);
    this.replay=new TraceReplayController({attemptId:crypto.randomUUID(),problemId:definition.contentId,contentVersion:definition.contentVersion,source:this.current.source},replay=>{this.view={...this.view,replay};this.emit();});
    this.worker=new PythonWorkerClient(runtime=>{
      if(this.disposed) return;
      const matching=!!this.pending&&sameArrangement(this.pending,this.current);
      this.view={...this.view,runtime,result:matching&&runtime.result?.source===this.current.source&&runtime.result.runId===runtime.runId&&runtime.result.mode==="trace"&&runtime.result.status===runtime.status?runtime.result:null};
      this.replay.runtimeChanged(runtime);if(matching&&runtime.result&&this.autoReplay)this.replay.play();this.emit();
    },createWorker);
  }
  private emit(){if(!this.disposed)this.publish(this.view);}
  state(){return this.view;}
  context(){return this.current;}
  rearrange(cards:CardPosition[]) {
    const next=snapshot(this.definition,cards,this.current.revision+1);
    this.current=next;this.pending=null;this.replay.sourceChanged(next.source);this.worker.stop();
    this.view={runtime:initialRuntimeState,replay:this.replay.current(),result:null};this.emit();
  }
  play(){
    if(this.disposed||["loading","running"].includes(this.view.runtime.status))return;
    if(this.view.replay.status==="ready"){this.replay.play();return;}
    this.pending=this.current;this.view={...this.view,result:null};this.replay.begin("trace");this.worker.run(this.current.source,"trace");
  }
  action(action:"previous"|"next"|"pause"|"restart"|"tick",runId?:string){
    if(action==="previous")this.replay.navigate(-1);else if(action==="next")this.replay.navigate(1);else if(action==="pause")this.replay.pause();else if(action==="tick")this.replay.tick(runId??"");else {this.replay.pause();while(this.replay.current().index>0)this.replay.navigate(-1);}
  }
  stop(){this.worker.stop();}
  blockFor(line:number|null){return Number.isSafeInteger(line)?generateSource(this.definition,this.current.cards).lines.find(l=>l.line===line)??null:null;}
  dispose(){this.disposed=true;this.pending=null;this.worker.dispose();}
}
