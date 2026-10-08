import type {CloudWrite,CloudStatus,IdentityState} from "../../contracts/cloud";
import type {SyncStorage,SyncRemote,SyncState} from "../../contracts/sync";
import {enqueue,writeKey,canonical,uploadOrder,backoff} from "./sync-policy";
/** Network work is outside IDB transactions. A browser-wide lock serializes deletion and uploads. */
export class DurableSync {
  private serial:Promise<void>=Promise.resolve();
  private captureSerial:Promise<void>=Promise.resolve();
  private paused=false;
  private epoch:string|null=null;
  constructor(private storage:SyncStorage,private remote:SyncRemote,private identity:()=>Promise<IdentityState>,private claim:(owner:string,rows:readonly CloudWrite[])=>Promise<boolean>,private publish:(status:CloudStatus)=>void,private exclusive:<T>(work:()=>Promise<T>)=>Promise<T>=work=>work(),private clock=()=>Date.now()){}
  async init(){this.epoch=(await this.storage.read()).epoch;}
  capture(rows:readonly CloudWrite[]){this.captureSerial=this.captureSerial.then(async()=>{if(!this.epoch)await this.init();await this.storage.change(s=>enqueue(s,this.epoch!,rows));this.publish("pending-cloud");}).catch(()=>{this.publish("failed-retryable");});return this.captureSerial;}
  async quiesce(){this.paused=true;await this.serial;await this.captureSerial;}
  resume(){this.paused=false;}
  flush(force=false){this.serial=this.serial.then(()=>this.exclusive(async()=>{
    await this.captureSerial;if(this.paused)return;
    const identity=await this.identity();if(identity.kind!=="ready"){this.publish("local-only");return;}
    const owner=identity.user.id;let state=await this.storage.read();
    if(state.deletion&&state.deletion.state!=="synced"){
      const intent=state.deletion;if(!intent.deviceCleared){this.publish("pending-cloud");return;}if(intent.owner!==owner){this.publish("failed-retryable");return;}
      if(!force&&(intent.state==="blocked"||intent.nextAt>this.clock())){this.publish(syncStatus(state));return;}
      try{await this.remote.deleteAll(owner,intent.id);state=await this.storage.change(s=>{if(s.deletion?.id===intent.id)s.deletion.state="synced";return s;});}
      catch{await this.storage.change(s=>{if(s.deletion?.id===intent.id){s.deletion.attempts=Math.min(30,s.deletion.attempts+1);s.deletion.state=s.deletion.attempts>=30?"blocked":"pending";s.deletion.nextAt=this.clock()+backoff(s.deletion.attempts);}return s;});this.publish("failed-retryable");return;}
    }
    if(state.epoch!==this.epoch){this.publish("local-only");return;}
    if(!Object.values(state.items).some(item=>item.state!=="synced"&&(item.state!=="blocked"||(force&&item.reason==="network"))&&(force||item.nextAt<=this.clock()))){this.publish(syncStatus(state));return;}
    const generation=await this.remote.generation(owner);
    for(const candidate of uploadOrder(Object.values(state.items))){if(this.paused)return;const key=writeKey(candidate.write);let item=(await this.storage.read()).items[key];if(!item||item.state==="synced"||(item.state==="blocked"&&!(force&&item.reason==="network"))||(!force&&item.nextAt>this.clock()))continue;
      if(item.owner&&item.owner!==owner){await this.block(key,"identity");continue;}
      if(item.remoteGeneration&&item.remoteGeneration!==generation){await this.block(key,"deleted-generation");continue;}
      if(!await this.claim(owner,[item.write])){await this.block(key,"identity");continue;}
      const captured=canonical(item.write);
      await this.storage.change(s=>{const current=s.items[key];if(current&&canonical(current.write)===captured){current.owner=owner;current.remoteGeneration=generation;current.state="syncing";}return s;});
      item=(await this.storage.read()).items[key];
      try {const result=await this.remote.write(owner,generation,item.write);await this.storage.change(s=>{const current=s.items[key];if(current&&canonical(current.write)===captured){current.state=result==="version-conflict"?"blocked":"synced";current.reason=result==="version-conflict"?"version-conflict":"none";}return s;});}
      catch {await this.storage.change(s=>{const current=s.items[key];if(current&&canonical(current.write)===captured){current.reason="network";current.attempts=Math.min(30,current.attempts+1);current.state=current.attempts>=30?"blocked":"retryable-failure";current.nextAt=this.clock()+backoff(current.attempts);}return s;});break;}
    }
    state=await this.storage.read();this.publish(syncStatus(state));
  })).catch(()=>{this.publish("failed-retryable");});return this.serial;}
  private async block(key:string,reason:"identity"|"deleted-generation"){await this.storage.change(s=>{s.items[key].state="blocked";s.items[key].reason=reason;return s;});}
}
export function syncStatus(state:SyncState):CloudStatus {if(state.deletion?.state==="blocked")return "failed-retryable";if(state.deletion?.state==="pending")return "pending-cloud";const rows=Object.values(state.items);if(rows.some(r=>r.state==="blocked"||r.state==="retryable-failure"))return "failed-retryable";if(rows.some(r=>r.state!=="synced"))return "pending-cloud";return rows.length||state.deletion?.state==="synced"?"synced":"local-only";}
