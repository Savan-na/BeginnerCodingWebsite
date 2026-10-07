import {describe,it,expect,vi} from "vitest";
import {bindOwnership,type CloudOwnership} from "../../lib/persistence/cloud/ownership";
import {CloudCoordinator} from "../../lib/persistence/cloud/coordinator";
import {CloudIdentityController,type IdentityPort} from "../../lib/persistence/cloud/identity";
import {sessionWrites} from "../../lib/persistence/cloud/project";
import {planSession} from "../../lib/session/planner";
import {startSession} from "../../lib/session/state";
const A="aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",B="bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",sid="10000000-0000-4000-8000-000000000001";
const empty=():CloudOwnership=>({schemaVersion:1,identity:null,owners:{}});
function rows(){const p=planSession("first-session-v1");if(p.kind!=="plan")throw Error(p.message);return sessionWrites(startSession(p.plan,sid,"2026-10-07T00:00:00.000Z"));}
describe("durable cloud-association policy; not a mocked RLS test",()=>{
  it("first identity binds existing semantic IDs without mutating local data",()=>{const input=rows(),before=structuredClone(input),previous=empty(),next=bindOwnership(previous,A,input)!;expect(Object.values(next.owners).every(id=>id===A)).toBe(true);expect(input).toEqual(before);expect(previous).toEqual(empty());});
  it("same uid upgrade and retries preserve association",()=>{const first=bindOwnership(empty(),A,rows())!;expect(bindOwnership(first,A,rows())).toEqual(first);});
  it("another identity cannot claim earlier records after serialised reload",()=>{const first=bindOwnership(empty(),A,rows())!,restored=JSON.parse(JSON.stringify(first));expect(bindOwnership(restored,B,rows())).toBeNull();expect(restored).toEqual(first);});
  it("a mixed old/new batch rejects atomically without claiming its new rows",()=>{const input=rows(),first=bindOwnership(empty(),A,input)!;expect(bindOwnership(first,B,[{...input[0],record:{...input[0].record,id:"new-session"}},...input])).toBeNull();expect(Object.keys(first.owners)).not.toContain("sessions:new-session");});
  it("unsupported ownership metadata is rejected, never cleared",()=>{const input={...empty(),schemaVersion:2};expect(()=>bindOwnership(input,A,rows())).toThrow();expect(input.schemaVersion).toBe(2);});
  it("invalid user identity cannot claim records",()=>expect(()=>bindOwnership(empty(),"not-a-uid",rows())).toThrow());
  it("an existing linked account on an empty device can own new records",()=>{expect(Object.values(bindOwnership(empty(),B,rows())!.owners).every(id=>id===B)).toBe(true);});
  it("a fresh coordinator after reload cannot migrate previously associated records",async()=>{let metadata=bindOwnership(empty(),A,rows())!;const port:IdentityPort={current:async()=>({id:B,anonymous:false}),anonymous:async()=>({id:B,anonymous:true}),linkEmail:async()=>{},verifyEmail:async()=>({id:B,anonymous:false}),signInEmail:async()=>{},verifySignIn:async()=>({id:B,anonymous:false})},identity=new CloudIdentityController(port,{read:()=>A,remember:()=>{}}),write=vi.fn(async()=>{}),states:string[]=[];
    const coordinator=new CloudCoordinator(identity,{write},state=>states.push(state),async(owner,records)=>{const next=bindOwnership(metadata,owner,records);if(next)metadata=next;return !!next;});coordinator.capture(rows());await coordinator.flush();expect(write).not.toHaveBeenCalled();expect(states.at(-1)).toBe("failed-retryable");expect(Object.values(metadata.owners).every(id=>id===A)).toBe(true);
  });
});
