import {afterAll,beforeAll,expect,it} from "vitest";
import {PGlite} from "@electric-sql/pglite";
import {readFile} from "node:fs/promises";
import {addTwoNumbers} from "../../content/variables/add-two-numbers";
import {freshLocalAttempt} from "../../lib/persistence/local-lifecycle-policy";
import {attemptWrites,sourceSnapshot} from "../../lib/persistence/cloud/project";
import type {CloudWrite} from "../../lib/contracts/cloud";

const owner="aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
let db:PGlite;
async function insert(write:CloudWrite){const r=write.record;await db.query(`insert into public.${write.table}(user_id,id,schema_version,policy_version,content_version,session_id,attempt_id,occurred_at,payload) values($1,$2,$3,$4,$5,$6,$7,$8,$9)`,[owner,r.id,r.schema_version,r.policy_version,r.content_version,r.session_id,r.attempt_id,r.occurred_at,JSON.stringify(r.payload)]);}
beforeAll(async()=>{
  db=new PGlite();
  await db.exec(`create role anon nologin;create role authenticated nologin;create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;grant usage on schema auth,public to anon,authenticated;grant execute on function auth.uid() to anon,authenticated;insert into auth.users values('${owner}');`);
  for(const name of ["202610070001_private_learning_records.sql","202612040001_snapshot_retention.sql"])await db.exec(await readFile(`supabase/migrations/${name}`,"utf8"));
  const attempt=freshLocalAttempt(addTwoNumbers,"20000000-0000-4000-8000-000000000001",new Date().toISOString(),[]);
  await insert(attemptWrites(attempt,addTwoNumbers,null)[0]);
  await insert(await sourceSnapshot(attempt,"old = 1\n","run",new Date(Date.now()-91*86400000).toISOString(),null));
  await insert(await sourceSnapshot(attempt,"recent = 2\n","run",new Date().toISOString(),null));
},60000);
afterAll(async()=>{await db?.close();});
it("purges only expired raw source and does not expose the maintenance function to learners",async()=>{
  expect((await db.query<{allowed:boolean}>("select has_function_privilege('authenticated','public.purge_expired_code_snapshots()','EXECUTE') as allowed")).rows[0].allowed).toBe(false);
  await db.query("select set_config('request.jwt.claim.sub',$1,false)",[owner]);await db.exec("set role authenticated");
  await expect(db.query("select public.purge_expired_code_snapshots()")).rejects.toThrow();
  await db.exec("reset role");
  const deleted=await db.query<{removed:string}>("select public.purge_expired_code_snapshots() as removed");
  expect(Number(deleted.rows[0].removed)).toBe(1);
  const rows=await db.query<{source:string}>("select payload->>'source' as source from public.code_snapshots");
  expect(rows.rows.map(r=>r.source)).toEqual(["recent = 2\n"]);
  expect(Number((await db.query<{removed:string}>("select public.purge_expired_code_snapshots() as removed")).rows[0].removed)).toBe(0);
});
