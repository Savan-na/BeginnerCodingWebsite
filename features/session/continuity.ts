import { openSessionStore,type SessionStore } from "../../lib/persistence/session-store";
import { startSession,validateSession } from "../../lib/session/state";
import { planTwelve } from "../../lib/session/planner";
import { nextScenePack } from "../../content/interactions/twelve-scenes";
import type { SessionRecord } from "../../lib/contracts/session";
import { openLearningEvidenceStore } from "../../lib/persistence/learning-evidence-store";
import { recommendExperience, evidenceEligibility } from "../../lib/evidence/recommend-experience";
import { planQuickPractice, DEFAULT_QUICK, type QuickOptions } from "../../lib/session/quick-options";
import { firstEligibility } from "../../lib/session/planner";
import { cloudSessionChanged, cloudSessionLinked } from "../../lib/persistence/cloud/browser-session";
import {registerLearnerMemory} from "../../lib/persistence/learner-memory";

const visitSessions=new Map<string,SessionRecord>();
let visitActive:string|null=null;
const visitOnly=new Set<string>();
const visitPersisted=new Set<string>();
export class SessionContinuity {
  private store:SessionStore|null=null;
  private record:SessionRecord|null=null;
  private persistedRevision:number|null=null;
  private paused=false;
  private dirty=false;
  private timer:ReturnType<typeof setTimeout>|null=null;
  private queue:Promise<void>=Promise.resolve();
  private disposed=false;
  /** A meaningful change waits for its local save, so the cloud queue sees each revision once (never two different versions of one revision). */
  private cloudDue=false;
  constructor(private readonly publish:(record:SessionRecord|null,status:string)=>void,private readonly open:()=>Promise<SessionStore>=openSessionStore){}
  async load(start=false,id?:string,fresh=false,from?:string,quick:QuickOptions=DEFAULT_QUICK){
    await this.flush();this.store?.close();this.store=null;this.paused=false;this.dirty=false;
    let status="Saved on this device.";
    try{this.store=await this.open();this.record=fresh?null:await this.store.read(id);this.persistedRevision=this.record?.revision??null;const key=id??this.record?.id;if(this.record)visitPersisted.add(this.record.id);if(key&&!this.record&&visitPersisted.has(key)){visitSessions.delete(key);visitOnly.delete(key);visitPersisted.delete(key);}if(key&&visitOnly.has(key)&&visitSessions.has(key)){this.record=visitSessions.get(key)!;this.paused=true;status="Session is in this visit only; local saving is paused.";}}
    catch{this.record=visitSessions.get(id??visitActive??"")??null;this.paused=true;status="Local session saving unavailable or incompatible. Stored data has not been overwritten.";}
    if(!this.record&&start&&!id){let result=planTwelve("first-session-v1");
      // Start Quick Practice (decision 0011): always a new practice. The first one on this device keeps
      // the safe authored order; later ones get a new seed. The learner's own evidence decides what is oriented.
      if(fresh&&!from){
        const previous=await this.store?.read().catch(()=>null)??null;
        let fromEvidence=firstEligibility,evidence:Awaited<ReturnType<typeof openLearningEvidenceStore>>|null=null;
        try{evidence=await openLearningEvidenceStore();fromEvidence=evidenceEligibility((await evidence.read()).rows);}catch{/* no evidence: first-session eligibility */}finally{evidence?.close();}
        result=planQuickPractice(quick,fromEvidence,!previous,()=>crypto.randomUUID(),previous?.plan.seed??null);
      }
      if(fresh&&from){let evidence:Awaited<ReturnType<typeof openLearningEvidenceStore>>|null=null;try{
        const prior=await this.store?.read(from);if(!prior?.completedAt)throw Error("No completed source session");
        evidence=await openLearningEvidenceStore();const ledger=await evidence.read(),next=recommendExperience(ledger.rows,`next:${from}`);if(!next)throw Error("No eligible next session");result=prior.plan.policyVersion==="session-orchestration-v3"||prior.plan.policyVersion==="session-orchestration-v4"?planTwelve(`next:r${nextScenePack(prior.plan.seed)}:${from}`,evidenceEligibility(ledger.rows)):{kind:"plan",plan:next.plan};
      }catch{this.publish(null,"Your evidence could not be verified. No new recommended session was created.");return;}finally{evidence?.close();}}
      if(result.kind!=="plan"){this.publish(null,result.message);return;}
      this.record=startSession(result.plan,crypto.randomUUID(),new Date().toISOString());
      if(this.store&&!this.paused)try{await this.store.create(this.record);this.persistedRevision=this.record.revision;visitPersisted.add(this.record.id);}catch{this.paused=true;status="Session is in this visit only. Local saving failed.";}
      else status="Session is in this visit only. Local saving is unavailable.";
    }
    if(this.record){if(this.paused)visitOnly.add(this.record.id);visitSessions.set(this.record.id,this.record);visitActive=this.record.id;}
    if(this.record){cloudSessionChanged(this.record);registerLearnerMemory(`session:${this.record.id}`,()=>this.record?[{key:`session:${this.record.id}`,value:this.record}]:[]);}
    if(!this.disposed)this.publish(this.record,status);
    return this.record;
  }
  current(){return this.record;}
  change(update:(r:SessionRecord)=>SessionRecord,immediate=true){
    if(!this.record||this.disposed)return;
    let next=update(this.record);if(next===this.record)return;
    // Visit-only sessions are never saved, so each meaningful change takes its own revision here.
    if(immediate&&(this.paused||this.persistedRevision===null))next={...next,revision:next.revision+1};
    validateSession(next);this.record=next;this.dirty=true;visitSessions.set(next.id,next);visitActive=next.id;
    if(immediate){if(this.paused||this.persistedRevision===null)cloudSessionChanged(next);else{cloudSessionLinked(next);this.cloudDue=true;}}
    this.publish(next,this.paused?"Session is in this visit only; local saving is paused.":"Saving session on this device…");
    if(this.timer)clearTimeout(this.timer);
    if(immediate)void this.flush();else this.timer=setTimeout(()=>{this.timer=null;void this.flush();},350);
  }
  flush(){
    if(this.timer){clearTimeout(this.timer);this.timer=null;}
    this.queue=this.queue.then(async()=>{
      if(!this.dirty||!this.record||!this.store||this.paused||this.persistedRevision===null)return;
      const captured=this.record,revision=this.persistedRevision+1,next={...captured,revision},due=this.cloudDue;this.cloudDue=false;
      try{const result=await this.store.save(next,this.persistedRevision);if(result==="conflict"){this.paused=true;visitOnly.add(this.record.id);if(!this.disposed)this.publish(this.record,"Another tab changed or deleted this session. Reload before continuing saved work.");return;}
        this.persistedRevision=revision;if(due)cloudSessionChanged(next);this.dirty=this.record!==captured;this.record={...this.record,revision};visitSessions.set(this.record.id,this.record);if(!this.disposed)this.publish(this.record,this.record.tasks===captured.tasks&&this.record.index===captured.index?"Saved on this device.":"Saving session on this device…");
      }catch{this.paused=true;visitOnly.add(this.record.id);if(!this.disposed)this.publish(this.record,"Session is in this visit only. Local saving failed; your current work remains available.");}
    });return this.queue;
  }
  async dispose(){this.disposed=true;await this.flush();this.store?.close();}
}
