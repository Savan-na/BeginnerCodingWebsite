import {beforeAll,afterAll,describe,it,expect} from "vitest";
import {PGlite} from "@electric-sql/pglite";
import {readFile} from "node:fs/promises";
import {cloudTables,type CloudTable,type CloudRecord} from "../../lib/contracts/cloud";
import {sessionWrites,attemptWrites,sourceSnapshot,executionWrites} from "../../lib/persistence/cloud/project";
import {planSession} from "../../lib/session/planner";
import {startSession} from "../../lib/session/state";
import {addTwoNumbers} from "../../content/variables/add-two-numbers";
import type {LocalAttemptRecord} from "../../lib/contracts/local-attempt";
const A="aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",B="bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",sid="10000000-0000-4000-8000-000000000001",aid="20000000-0000-4000-8000-000000000001",now="2026-10-07T00:00:00.000Z";
let db:PGlite;
const fixtures=new Map<CloudTable,CloudRecord>();
async function asUser(id:string|null,anonymous=true){await db.exec("reset role");await db.query("select set_config('request.jwt.claim.sub',$1,false),set_config('request.jwt.claims',$2,false)",[id??"",JSON.stringify({sub:id,is_anonymous:anonymous})]);await db.exec(`set role ${id?"authenticated":"anon"}`);}
function insert(table:CloudTable,user:string,r:CloudRecord,ignore=false){return db.query(`insert into public.${table}(user_id,id,schema_version,policy_version,content_version,session_id,attempt_id,occurred_at,payload) values ($1,$2,$3,$4,$5,$6,$7,$8,$9) ${ignore?"on conflict (user_id,id) do nothing":""}`,[user,r.id,r.schema_version,r.policy_version,r.content_version,r.session_id,r.attempt_id,r.occurred_at,JSON.stringify(r.payload)]);}
beforeAll(async()=>{
  db=new PGlite();
  // Auth schema/claims are a test gateway fixture, not a mocked RLS decision.
  // The actual migration, grants, constraints, triggers and policies run in PostgreSQL.
  await db.exec(`create role anon nologin; create role authenticated nologin; create schema auth; create table auth.users(id uuid primary key); create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$; grant usage on schema auth,public to anon,authenticated; grant execute on function auth.uid() to anon,authenticated; insert into auth.users values ('${A}'),('${B}');`);
  await db.exec(await readFile("supabase/migrations/202610070001_private_learning_records.sql","utf8"));
  await db.exec(await readFile("supabase/migrations/202612060001_quick_practice_v2.sql","utf8"));
  await db.exec(await readFile("supabase/migrations/202612060002_quick_practice_v3.sql","utf8"));
  const plan=planSession("first-session-v1");if(plan.kind!=="plan")throw Error(plan.message);
  const session=startSession(plan.plan,sid,now),record:LocalAttemptRecord={schemaVersion:1,classificationPolicyVersion:"attempt-assistance-v1",attemptId:aid,problemId:addTwoNumbers.id,contentVersion:1,source:"print(15)\n",sourceRevision:1,revision:1,startedAt:now,updatedAt:now,hints:[],nextSteps:[]};
  const snap=await sourceSnapshot(record,record.source,"run",now,sid),execution=(await executionWrites(record,{runId:"run",source:record.source,mode:"run",status:"finished",stdout:"15\n",stderr:"",error:null,trace:[],traceTruncated:false},now,sid,null))[1];
  for(const r of [...sessionWrites(session),...attemptWrites(record,addTwoNumbers,sid),snap,execution])fixtures.set(r.table,r.record);
  const base={...snap.record,payload:{},id:"fixture"};
  fixtures.set("hint_usage",{...base,payload:{hintId:"hint",category:"logic",strength:3,band:"reasoning",codeRevealing:false}});
  fixtures.set("next_step_usage",{...base,payload:{kind:"code_revealed",stepId:"step",codeRevealing:true}});
  fixtures.set("skill_evidence",{...base,policy_version:"bounded-learning-evidence-v1",payload:{id:"fixture",skillId:"store_calculated_result",dimension:"concept",outcome:"pass",assistance:"none",patternId:"combine_store_display",contextId:"fixed_numbers",policyVersion:"bounded-learning-evidence-v1"}});
  fixtures.set("skill_states",{...base,policy_version:"bounded-learning-evidence-v1",payload:{state:"exploring",evidenceWindow:["fixture"]}});
  fixtures.set("misconception_observations",{...base,policy_version:"bounded-learning-evidence-v1",payload:{ruleId:"off_by_one_boundary",evidenceId:"fixture",skillId:"detect_boundary_error"}});
  for(const user of [A,B]){await asUser(user,user===A);for(const table of cloudTables)await insert(table,user,fixtures.get(table)!);}
},60000);
afterAll(async()=>{await db?.close();});
describe.each(cloudTables)("real PostgreSQL RLS: %s",table=>{
  it("RLS is enabled and forced; unauthenticated grants are absent",async()=>{await db.exec("reset role");const rows=await db.query<{relrowsecurity:boolean;relforcerowsecurity:boolean}>("select relrowsecurity,relforcerowsecurity from pg_class where oid=$1::regclass",[`public.${table}`]);expect(rows.rows[0]).toEqual({relrowsecurity:true,relforcerowsecurity:true});const grants=await db.query<{allowed:boolean}>("select has_table_privilege('anon',$1,'SELECT,INSERT,UPDATE,DELETE') as allowed",[`public.${table}`]);expect(grants.rows[0].allowed).toBe(false);});
  it.each([A,B])("own records readable, other identity excluded: %s",async user=>{await asUser(user,user===A);const result=await db.query<{user_id:string}>(`select user_id from public.${table}`);expect(result.rows.length).toBeGreaterThan(0);expect(result.rows.every(r=>r.user_id===user)).toBe(true);});
  it.each([A,B])("foreign-owned insertion and overwrite denied: %s",async user=>{await asUser(user,user===A);const other=user===A?B:A;await expect(insert(table,other,fixtures.get(table)!,true)).rejects.toThrow();});
  it.each([A,B])("cannot update or delete another identity's records: %s",async user=>{await asUser(user,user===A);const other=user===A?B:A;
    if(["sessions","attempts","skill_states"].includes(table)){expect((await db.query(`update public.${table} set occurred_at=occurred_at where user_id=$1 returning id`,[other])).rows).toHaveLength(0);expect((await db.query(`update public.${table} set occurred_at=occurred_at where user_id=$1 returning id`,[user])).rows.length).toBeGreaterThan(0);await expect(db.query(`update public.${table} set user_id=$1 where user_id=$2`,[other,user])).rejects.toThrow();}
    else await expect(db.query(`update public.${table} set occurred_at=occurred_at where user_id=$1`,[other])).rejects.toThrow();
    await expect(db.query(`delete from public.${table} where user_id=$1`,[other])).rejects.toThrow();await expect(db.query(`delete from public.${table} where user_id=$1`,[user])).rejects.toThrow();
  });
  it("same owned insert retry produces exactly one logical row",async()=>{await asUser(A);const r=fixtures.get(table)!;await insert(table,A,r,true);await insert(table,A,r,true);expect((await db.query(`select id from public.${table} where id=$1`,[r.id])).rows).toHaveLength(1);});
  it("unauthenticated read/write denied",async()=>{await asUser(null);await expect(db.query(`select * from public.${table}`)).rejects.toThrow();await expect(insert(table,A,fixtures.get(table)!)).rejects.toThrow();});
  it("unsupported schema version rejected in database",async()=>{await asUser(A);await expect(insert(table,A,{...fixtures.get(table)!,schema_version:2} as never)).rejects.toThrow();});
});
describe("database structural ownership and minimisation",()=>{
  it("same-owner composite foreign key prevents referencing foreign parents",async()=>{await asUser(B,false);const p={...fixtures.get("sessions")!,id:"30000000-0000-4000-8000-000000000001",payload:{...fixtures.get("sessions")!.payload,id:"30000000-0000-4000-8000-000000000001"}};await insert("sessions",B,p);await asUser(A);await expect(insert("attempts",A,{...fixtures.get("attempts")!,id:"40000000-0000-4000-8000-000000000001",session_id:p.id,payload:{...fixtures.get("attempts")!.payload,attemptId:"40000000-0000-4000-8000-000000000001"}})).rejects.toThrow();});
  it("database refuses raw trace in execution records",async()=>{await asUser(A);const r=fixtures.get("execution_runs")!;await expect(insert("execution_runs",A,{...r,id:"another-run",payload:{...r.payload,trace:[]}})).rejects.toThrow();});
  it("database rejects unsupported interaction events",async()=>{await asUser(A);const r=fixtures.get("interaction_events")!;await expect(insert("interaction_events",A,{...r,id:"keystroke",payload:{...r.payload,id:"keystroke",type:"keystroke"}})).rejects.toThrow();});
  it("null session policy cannot bypass SQL validation",async()=>{await asUser(A);const r=fixtures.get("sessions")!;await expect(insert("sessions",A,{...r,id:"50000000-0000-4000-8000-000000000001",payload:{...r.payload,id:"50000000-0000-4000-8000-000000000001",plan:{policyVersion:null}}})).rejects.toThrow();});
  it("accepts v1, v2 and v3 session policies and refuses an unknown one",async()=>{await asUser(A);const r=fixtures.get("sessions")!;const make=(n:number,policyVersion:string)=>{const id=`5000000${n}-0000-4000-8000-000000000001`;return {...r,id,payload:{...r.payload,id,plan:{...(r.payload.plan as object),policyVersion}}};};expect((r.payload.plan as {policyVersion:string}).policyVersion).toBe("session-orchestration-v2");await insert("sessions",A,make(2,"session-orchestration-v1"));await insert("sessions",A,make(3,"session-orchestration-v2"));await insert("sessions",A,make(4,"session-orchestration-v3"));await expect(insert("sessions",A,make(5,"session-orchestration-v4"))).rejects.toThrow();});
  it("null event type cannot bypass SQL validation",async()=>{await asUser(A);const r=fixtures.get("interaction_events")!;await expect(insert("interaction_events",A,{...r,id:"null-event",payload:{...r.payload,type:null}})).rejects.toThrow();});
  it("same uid retains records after anonymous claim becomes permanent",async()=>{await asUser(A,true);const before=await db.query("select id from public.attempts");await asUser(A,false);expect((await db.query("select id from public.attempts")).rows).toEqual(before.rows);});
});
