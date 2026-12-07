import type { CloudIdentity, IdentityState } from "../../contracts/cloud";
/** Small auth port; the official SDK is isolated in its adapter. */
export interface IdentityPort {
  current():Promise<CloudIdentity|null>; anonymous():Promise<CloudIdentity>;
  linkEmail(email:string):Promise<void>; verifyEmail(email:string,token:string):Promise<CloudIdentity>;
  signInEmail(email:string):Promise<void>; verifySignIn(email:string,token:string):Promise<CloudIdentity>;
}
export interface IdentityMemory { read():string|null|Promise<string|null>; remember(id:string):void|Promise<void> }
export class CloudIdentityController {
  private pending:Promise<IdentityState>|null=null;
  private state:IdentityState={kind:"local-only",user:null};
  constructor(private port:IdentityPort|null,private memory:IdentityMemory,private online:()=>boolean=()=>true,private exclusive:(work:()=>Promise<IdentityState>)=>Promise<IdentityState>=work=>work()){}
  current(){return structuredClone(this.state);}
  /**
   * Resolves the identity. An existing session is always used. A new guest identity is created only when
   * `create` is true, i.e. after a real learning action; otherwise a first visit stays `waiting`.
   */
  ensure(create=true):Promise<IdentityState>{
    if(this.pending)return this.pending.then(state=>create&&state.kind==="waiting"?this.ensure(true):state);
    this.pending=this.exclusive(()=>this.resolve(create)).finally(()=>{this.pending=null;});return this.pending;
  }
  private async resolve(create:boolean):Promise<IdentityState>{
    if(!this.port)return this.state={kind:"local-only",user:null};
    try{const existing=await this.port.current();
      if(existing){await this.memory.remember(existing.id);return this.state={kind:"ready",user:existing};}
      if(await this.memory.read())return this.state={kind:"lost",user:null};
      if(!this.online())return this.state={kind:"unavailable",user:null};
      if(!create)return this.state={kind:"waiting",user:null};
      // Record uncertainty before the network request: an interrupted creation
      // must not create another owner on the next visit.
      await this.memory.remember("creation-pending");
      const user=await this.port.anonymous();await this.memory.remember(user.id);return this.state={kind:"ready",user};
    }catch{return this.state={kind:"unavailable",user:null};}
  }
  async requestLink(email:string){if(this.state.kind!=="ready"||!this.state.user.anonymous||!this.port)throw Error("Guest identity unavailable");await this.port.linkEmail(email);}
  async confirmLink(email:string,token:string){
    if(this.state.kind!=="ready"||!this.port)throw Error("Guest identity unavailable");const id=this.state.user.id;
    const user=await this.port.verifyEmail(email,token);if(user.id!==id||user.anonymous){this.state={kind:"lost",user:null};throw Error("Identity continuity could not be verified");}
    await this.memory.remember(user.id);return this.state={kind:"ready",user};
  }
  async requestRecovery(email:string){if(!this.port)throw Error("Cloud unavailable");await this.port.signInEmail(email);}
  async confirmRecovery(email:string,token:string){if(!this.port)throw Error("Cloud unavailable");const user=await this.port.verifySignIn(email,token);if(user.anonymous)throw Error("Linked account required");await this.memory.remember(user.id);return this.state={kind:"ready",user};}
}
