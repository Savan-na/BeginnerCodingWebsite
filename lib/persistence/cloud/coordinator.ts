import { cloudRecordSchema,type CloudWrite,type CloudStatus,type LearningCloudStore } from "../../contracts/cloud";
import type { CloudIdentityController } from "./identity";
/** Visit-only current records, not a durable sync queue or conflict engine. */
export class CloudCoordinator {
  private records=new Map<string,CloudWrite>();
  private queue:Promise<void>=Promise.resolve();
  private owner:string|null=null;
  constructor(private identity:CloudIdentityController,private store:LearningCloudStore|null,private publish:(status:CloudStatus)=>void,private claim:(user:string,rows:readonly CloudWrite[])=>Promise<boolean>=async()=>true){}
  capture(input:readonly CloudWrite[]){
    for(const r of input){cloudRecordSchema.parse(r.record);const key=`${r.table}:${r.record.id}`;if(!this.records.has(key)&&this.records.size>=4000){this.publish("failed-retryable");return;}this.records.set(key,structuredClone(r));}
    void this.flush();
  }
  flush(){this.queue=this.queue.then(async()=>{
    if(!this.records.size)return;
    this.publish("pending-cloud");const identity=await this.identity.ensure();
    if(identity.kind!=="ready"||!this.store){this.publish("local-only");return;}
    if(this.owner&&this.owner!==identity.user.id){this.publish("failed-retryable");return;}
    this.owner=identity.user.id;const rows=[...this.records.values()];
    // Parents precede owned children, regardless of capture order.
    rows.sort((a,b)=>priority(a.table)-priority(b.table));
    try{if(!await this.claim(this.owner,rows))throw Error("Existing record belongs to another identity");await this.store.write(this.owner,rows);this.publish("synced");}catch{this.publish("failed-retryable");}
  }).catch(()=>{this.publish("failed-retryable");});return this.queue;}
}
const priority=(table:string)=>table==="sessions"?0:table==="attempts"?1:table==="code_snapshots"?2:3;
