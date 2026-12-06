import {beforeAll,afterAll,describe,it,expect} from "vitest";
import {PGlite} from "@electric-sql/pglite";
import {readFile} from "node:fs/promises";
import {cloudTables,type CloudTable,type CloudRecord} from "../../lib/contracts/cloud";
import {sessionWrites,attemptWrites,sourceSnapshot,executionWrites} from "../../lib/persistence/cloud/project";
import {planSession} from "../../lib/session/planner";
import {startSession} from "../../lib/session/state";
import {freshLocalAttempt} from "../../lib/persistence/local-lifecycle-policy";
import {addTwoNumbers} from "../../content/variables/add-two-numbers";
const A="aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",B="bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",sid="10000000-0000-4000-8000-000000000001",aid="20000000-0000-4000-8000-000000000001",now="2026-10-08T00:00:00.000Z";
let db:PGlite;const fixtures=new Map<CloudTable,CloudRecord>(),generations=new Map<string,string>();
async function asUser(id:string|null,anonymous=true){await db.exec("reset role");await db.query("select set_config('request.jwt.claim.sub',$1,false),set_config('request.jwt.claims',$2,false)",[id??"",JSON.stringify({sub:id,is_anonymous:anonymous})]);await db.exec(`set role ${id?"authenticated":"anon"}`);}
async function generation(){return (await db.query<{g:string}>("select public.learning_data_generation() as g")).rows[0].g;}
async function save(table:CloudTable,g:string,r=fixtures.get(table)!){return (await db.query<{result:string}>("select public.sync_learning_record($1,$2,$3) as result",[g,table,JSON.stringify(r)])).rows[0].result;}
async function remove(id:string){return (await db.query<{g:string}>("select public.delete_learning_data($1) as g",[id])).rows[0].g;}
beforeAll(async()=>{
  db=new PGlite();await db.exec(`create role anon nologin;create role authenticated nologin;create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;grant usage on schema auth,public to anon,authenticated;grant execute on function auth.uid() to anon,authenticated;insert into auth.users values('${A}'),('${B}');`);
  // Actual SQL/migrations/grants/functions/policies; only the Auth gateway claims are fixtures.
  for(const path of ["supabase/migrations/202610070001_private_learning_records.sql","supabase/migrations/202610070002_sync_and_deletion.sql","supabase/migrations/202612060001_quick_practice_v2.sql","supabase/migrations/202612060002_quick_practice_v3.sql"])await db.exec(await readFile(path,"utf8"));
  const plan=planSession("first-session-v1");if(plan.kind!=="plan")throw Error(plan.message);const s=startSession(plan.plan,sid,now),a=freshLocalAttempt(addTwoNumbers,aid,now,[]),snapshot=await sourceSnapshot(a,a.source,"run",now,sid);
  const run=await executionWrites(a,{runId:"run",source:a.source,mode:"run",status:"finished",stdout:"15\n",stderr:"",error:null,trace:[],traceTruncated:false},now,sid,null);
  for(const r of [...sessionWrites(s),...attemptWrites(a,addTwoNumbers,sid),snapshot,...run])fixtures.set(r.table,r.record);
  const base={...snapshot.record,id:"fixture",payload:{}};
  fixtures.set("hint_usage",{...base,payload:{hintId:"hint",category:"logic",strength:3,band:"reasoning",codeRevealing:false}});
  fixtures.set("next_step_usage",{...base,payload:{kind:"code_revealed",stepId:"step",codeRevealing:true}});
  fixtures.set("skill_evidence",{...base,policy_version:"bounded-learning-evidence-v1",payload:{id:"fixture",skillId:"store_calculated_result",dimension:"concept",outcome:"pass",assistance:"none",patternId:"combine_store_display",contextId:"fixed_numbers",policyVersion:"bounded-learning-evidence-v1"}});
  fixtures.set("skill_states",{...base,policy_version:"bounded-learning-evidence-v1",payload:{state:"exploring",evidenceWindow:["fixture"]}});
  fixtures.set("misconception_observations",{...base,policy_version:"bounded-learning-evidence-v1",payload:{ruleId:"off_by_one_boundary",skillId:"detect_boundary_error",evidenceId:"fixture"}});
  for(const user of [A,B]){await asUser(user,user===A);const g=await generation();generations.set(user,g);for(const table of cloudTables)await save(table,g);}
},60000);
afterAll(async()=>{await db?.close();});
describe.each(cloudTables)("M3.2 database isolation %s",table=>{
  it.each([A,B])("own RPC retry is idempotent and cross-owner reads remain excluded: %s",async user=>{await asUser(user,user===A);expect(await save(table,generations.get(user)!)).toBe("identical");const rows=await db.query<{user_id:string}>(`select user_id from public.${table}`);expect(rows.rows).toHaveLength(1);expect(rows.rows[0].user_id).toBe(user);});
  it.each([A,B])("direct write/update/delete cannot bypass generation checks: %s",async user=>{await asUser(user);await expect(db.query(`delete from public.${table} where user_id=$1`,[user])).rejects.toThrow();await expect(db.query(`update public.${table} set payload=payload where user_id=$1`,[user])).rejects.toThrow();await expect(db.query(`insert into public.${table}(user_id,id) values($1,'bypass')`,[user])).rejects.toThrow();});
  it("public unauthenticated reads and RPC writes are denied",async()=>{await asUser(null);await expect(db.query(`select * from public.${table}`)).rejects.toThrow();await expect(save(table,generations.get(A)!)).rejects.toThrow();});
  it("owner spoofing and unsupported schema are rejected",async()=>{await asUser(A);await expect(save(table,generations.get(A)!,{...fixtures.get(table)!,user_id:B} as never)).rejects.toThrow();await expect(save(table,generations.get(A)!,{...fixtures.get(table)!,id:"unsupported",schema_version:2} as never)).rejects.toThrow();});
});
describe("transactional owner-bound conflict and deletion functions",()=>{
  it("all exposed learner tables and controls retain forced RLS",async()=>{await db.exec("reset role");for(const table of [...cloudTables,"learning_data_control"]){const q=await db.query<{relrowsecurity:boolean;relforcerowsecurity:boolean}>("select relrowsecurity,relforcerowsecurity from pg_class where oid=$1::regclass",[`public.${table}`]);expect(q.rows[0]).toEqual({relrowsecurity:true,relforcerowsecurity:true});}});
  it("authenticated cannot mutate controls; cross-owner generation is unreadable",async()=>{await asUser(A);await expect(db.query("update public.learning_data_control set generation=gen_random_uuid() where user_id=$1",[A])).rejects.toThrow();expect((await db.query("select user_id from public.learning_data_control where user_id=$1",[B])).rows).toHaveLength(0);});
  it("public cannot get generation or request deletion",async()=>{await asUser(null);await expect(generation()).rejects.toThrow();await expect(remove(A)).rejects.toThrow();});
  it("whitelisted function rejects dynamic table injection",async()=>{await asUser(A);await expect(db.query("select public.sync_learning_record($1,$2,$3)",[generations.get(A),"sessions;delete from auth.users",JSON.stringify(fixtures.get("sessions"))])).rejects.toThrow();expect((await db.query("select id from public.sessions")).rows).toHaveLength(1);});
  it("immutable same-ID differing history is an explicit conflict",async()=>{await asUser(A);const row=fixtures.get("hint_usage")!;expect(await save("hint_usage",generations.get(A)!,{...row,payload:{...row.payload,strength:4}})).toBe("version-conflict");});
  it("newer mutable session advances, older state cannot overwrite",async()=>{await asUser(A);const row=fixtures.get("sessions")!,newer={...row,payload:{...row.payload,revision:2}};expect(await save("sessions",generations.get(A)!,newer)).toBe("written");expect(await save("sessions",generations.get(A)!,row)).toBe("remote-newer");expect(await save("sessions",generations.get(A)!,{...newer,payload:{...newer.payload,index:1}})).toBe("version-conflict");});
  it("repeated source hashes deduplicate Run/Debug trigger metadata",async()=>{await asUser(A);const row=fixtures.get("code_snapshots")!;expect(await save("code_snapshots",generations.get(A)!,{...row,occurred_at:"2026-10-08T00:01:00.000Z",payload:{...row.payload,trigger:"debug"}})).toBe("identical");});
  it("same UID keeps owned records after permanent upgrade",async()=>{await asUser(B,true);const before=(await db.query("select id from public.attempts")).rows;await asUser(B,false);expect((await db.query("select id from public.attempts")).rows).toEqual(before);expect(await generation()).toBe(generations.get(B));});
  it.each([A,B])("confirmed own deletion removes all ten tables, preserves the other owner: %s",async user=>{await asUser(user);const other=user===A?B:A;await remove(user);for(const table of cloudTables)expect((await db.query(`select id from public.${table}`)).rows).toHaveLength(0);await db.exec("reset role");for(const table of cloudTables){const expected=user===A?1:0;expect((await db.query(`select id from public.${table} where user_id=$1`,[other])).rows).toHaveLength(expected);}});
  it.each(cloudTables)("old-generation delayed %s cannot resurrect deleted history",async table=>{await asUser(A);await expect(save(table,generations.get(A)!)).rejects.toThrow(/generation/);expect((await db.query(`select id from public.${table}`)).rows).toHaveLength(0);});
  it("ambiguous delete response retry does not delete fresh post-deletion learning",async()=>{await asUser(A);const g=await generation();await save("sessions",g);expect(await remove(A)).toBe(g);expect((await db.query("select id from public.sessions")).rows).toHaveLength(1);});
  it("deletion receipt remains private and idempotent after another later delete",async()=>{await asUser(A);const fresh=await remove(aid);await save("sessions",fresh);expect(await remove(A)).toBe(fresh);expect((await db.query("select id from public.sessions")).rows).toHaveLength(1);await asUser(B);expect((await db.query("select * from public.learning_data_control where user_id=$1",[A])).rows).toHaveLength(0);});
});
