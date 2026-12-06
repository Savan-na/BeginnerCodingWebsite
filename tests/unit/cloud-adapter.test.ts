import {afterEach,describe,it,expect,vi} from "vitest";
import {createBrowserSupabase,authPort,supabaseStore} from "../../lib/persistence/cloud/supabase-adapter";
import {sessionWrites} from "../../lib/persistence/cloud/project";
import {planSession} from "../../lib/session/planner";
import {startSession} from "../../lib/session/state";
const uid="aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",sid="10000000-0000-4000-8000-000000000001";
const clients:Array<ReturnType<typeof createBrowserSupabase>>=[];
afterEach(async()=>{for(const c of clients.splice(0))await c.auth.stopAutoRefresh();vi.unstubAllGlobals();});
/** Real official SDK against an explicit transport fixture. These tests make
 * no hosted Auth, email-delivery, JWT verification or RLS isolation claim. */
function sdk(permanent=false){
  const user={id:uid,aud:"authenticated",role:"authenticated",email:permanent?"learner@example.test":"",is_anonymous:!permanent,app_metadata:{},user_metadata:{},created_at:"2026-10-07T00:00:00.000Z"};
  const jwt=`${btoa(JSON.stringify({alg:"HS256",typ:"JWT"}))}.${btoa(JSON.stringify({sub:uid,role:"authenticated",exp:Math.floor(Date.now()/1000)+3600,is_anonymous:!permanent}))}.fixture-signature`;
  const token={access_token:jwt,refresh_token:"fixture-refresh",token_type:"bearer",expires_in:3600,user};
  const calls:Array<{url:string;body:Record<string,unknown>|null;headers:Headers}>=[];
  const fetcher=vi.fn(async(input:RequestInfo|URL,init?:RequestInit)=>{const url=String(input),body=init?.body?JSON.parse(String(init.body)):null;calls.push({url,body,headers:new Headers(init?.headers)});return new Response(JSON.stringify(url.includes("/auth/v1/user")?user:url.includes("/auth/v1/")?token:[]),{status:200,headers:{"content-type":"application/json"}});});
  vi.stubGlobal("fetch",fetcher);const client=createBrowserSupabase({url:"https://fixture.supabase.co",key:"sb_publishable_fixture"});clients.push(client);return {client,port:authPort(client),calls,fetcher,jwt};
}
function rows(){const p=planSession("first-session-v1");if(p.kind!=="plan")throw Error(p.message);return sessionWrites(startSession(p.plan,sid,"2026-10-07T00:00:00.000Z"));}
describe("official Supabase SDK adapter contracts",()=>{
  it("uses supported anonymous signup and reuses actual SDK session",async()=>{const s=sdk();expect(await s.port.current()).toBeNull();expect(await s.port.anonymous()).toEqual({id:uid,anonymous:true});expect(await s.port.current()).toEqual({id:uid,anonymous:true});expect(s.calls.filter(c=>c.url.includes("/signup"))).toHaveLength(1);});
  it("writes explicit owner and preserved stable IDs through real PostgREST client",async()=>{const s=sdk();await s.port.anonymous();await supabaseStore(s.client).write(uid,rows());const request=s.calls.find(c=>c.url.includes("/rest/v1/sessions"))!;expect(request.body?.user_id).toBe(uid);expect(request.body?.id).toBe(sid);expect(request.headers.get("authorization")).toBe(`Bearer ${s.jwt}`);expect(request.url).toContain("on_conflict=user_id%2Cid");});
  it("refuses writing with a different active identity",async()=>{const s=sdk();await s.port.anonymous();await expect(supabaseStore(s.client).write(sid,rows())).rejects.toThrow("Identity changed");expect(s.calls.some(c=>c.url.includes("/rest/"))).toBe(false);});
  it("email linking updates existing user, not a new signup",async()=>{const s=sdk();await s.port.anonymous();await s.port.linkEmail("learner@example.test");const request=s.calls.find(c=>c.url.includes("/auth/v1/user")&&c.body)!;expect(request.body).toEqual({email:"learner@example.test",code_challenge:null,code_challenge_method:null});expect(s.calls.filter(c=>c.url.includes("/signup"))).toHaveLength(1);});
  it("permanent verification uses email_change OTP",async()=>{const s=sdk(true);await s.port.anonymous();expect(await s.port.verifyEmail("learner@example.test","123456")).toEqual({id:uid,anonymous:false});expect(s.calls.find(c=>c.url.includes("/verify"))!.body?.type).toBe("email_change");});
  it("existing-account recovery explicitly disables new account creation",async()=>{const s=sdk();await s.port.signInEmail("learner@example.test");expect(s.calls.find(c=>c.url.includes("/otp"))!.body?.create_user).toBe(false);});
  it.each([
    ["email_address_not_authorized",403,"only Supabase team members"],
    ["over_email_send_rate_limit",429,"email limit was reached"],
  ])("explains hosted email delivery error %s without exposing the address",async(code,status,message)=>{
    const s=sdk();s.fetcher.mockImplementation(async()=>new Response(JSON.stringify({error_code:code,message:"Email delivery failed"}),{status,headers:{"content-type":"application/json"}}));
    await expect(s.port.signInEmail("learner@example.test")).rejects.toThrow(message);
  });
  it("failed PostgREST write is an error without modifying input",async()=>{const s=sdk();await s.port.anonymous();s.fetcher.mockImplementation(async()=>new Response(JSON.stringify({message:"offline",code:"unavailable"}),{status:503,headers:{"content-type":"application/json"}}));const input=rows(),before=structuredClone(input);await expect(supabaseStore(s.client).write(uid,input)).rejects.toThrow("Cloud save unavailable");expect(input).toEqual(before);});
});
