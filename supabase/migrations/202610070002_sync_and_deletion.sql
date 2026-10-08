-- M3.2: narrow owner-bound operations; no Python execution or browser admin key.
begin;
create table public.learning_data_control (
  user_id uuid primary key references auth.users(id) on delete cascade,
  generation uuid not null default gen_random_uuid(),
  deletion_receipts uuid[] not null default '{}',
  check (cardinality(deletion_receipts) <= 1000)
);
alter table public.learning_data_control enable row level security;
alter table public.learning_data_control force row level security;
revoke all on public.learning_data_control from public,anon,authenticated;
grant select on public.learning_data_control to authenticated;
create policy own_read on public.learning_data_control for select to authenticated using ((select auth.uid()) = user_id);
-- Direct writes cannot bypass deletion generations or conflict detection.
do $migration$ declare t text; begin
  foreach t in array array['sessions','attempts','interaction_events','code_snapshots','hint_usage','next_step_usage','execution_runs','misconception_observations','skill_evidence','skill_states'] loop
    execute format('revoke insert,update,delete on public.%I from authenticated',t);
  end loop;
end $migration$;

create function public.learning_data_generation() returns uuid
language plpgsql security definer set search_path = '' as $function$
declare u uuid := auth.uid(); g uuid;
begin
  if u is null then raise exception 'Authenticated learner required'; end if;
  insert into public.learning_data_control(user_id) values(u) on conflict do nothing;
  select generation into g from public.learning_data_control where user_id=u;
  return g;
end $function$;

create function public.sync_learning_record(expected_generation uuid, record_table text, record_value jsonb) returns text
language plpgsql security definer set search_path = '' as $function$
declare u uuid := auth.uid(); g uuid; old jsonb; candidate jsonb; rev text; mutable boolean; proceed boolean := false;
begin
  if u is null then raise exception 'Authenticated learner required'; end if;
  if record_table is null or record_table not in ('sessions','attempts','interaction_events','code_snapshots','hint_usage','next_step_usage','execution_runs','misconception_observations','skill_evidence','skill_states') then raise exception 'Unsupported table'; end if;
  if record_value is null or jsonb_typeof(record_value) <> 'object' or octet_length(record_value::text)>263500
     or record_value ? 'user_id' then raise exception 'Invalid record'; end if;
  select generation into g from public.learning_data_control where user_id=u for update;
  if g is null or expected_generation is distinct from g then raise exception 'Deleted or incompatible generation'; end if;
  -- Cast through the real table type to normalise timestamps; caller cannot supply ownership.
  execute format('select to_jsonb(r)-''user_id'' from jsonb_populate_record(null::public.%I,$1) r',record_table) into candidate using record_value;
  execute format('select to_jsonb(r)-''user_id'' from public.%I r where user_id=$1 and id=$2',record_table) into old using u,candidate->>'id';
  if old is not null then
    if old=candidate then return 'identical'; end if;
    if old->'schema_version' is distinct from candidate->'schema_version' or old->'policy_version' is distinct from candidate->'policy_version'
       or old->'content_version' is distinct from candidate->'content_version' then return 'version-conflict'; end if;
    if record_table='code_snapshots' and old->'attempt_id'=candidate->'attempt_id' and old->'payload'->'source'=candidate->'payload'->'source' and old->'payload'->'sourceHash'=candidate->'payload'->'sourceHash' then return 'identical'; end if;
    mutable := record_table in ('sessions','attempts','skill_states');
    if not mutable then return 'version-conflict'; end if;
    rev := case record_table when 'sessions' then 'revision' when 'attempts' then 'sourceRevision' else null end;
    if rev is not null then
      if (candidate->'payload'->>rev)::bigint > (old->'payload'->>rev)::bigint then proceed:=true;
      elsif (candidate->'payload'->>rev)::bigint < (old->'payload'->>rev)::bigint then return 'remote-newer'; end if;
    elsif (candidate->>'occurred_at')::timestamptz > (old->>'occurred_at')::timestamptz then proceed:=true;
    elsif (candidate->>'occurred_at')::timestamptz < (old->>'occurred_at')::timestamptz then return 'remote-newer'; end if;
    if not proceed and record_table='attempts' and ((candidate->'payload')-'final'-'completion')=((old->'payload')-'final'-'completion') then
      if coalesce(old->'payload'->'final','null'::jsonb)='null'::jsonb and coalesce(candidate->'payload'->'final','null'::jsonb)<>'null'::jsonb then proceed:=true;
      elsif coalesce(candidate->'payload'->'final','null'::jsonb)='null'::jsonb and coalesce(old->'payload'->'final','null'::jsonb)<>'null'::jsonb then return 'remote-newer';
      elsif old->'payload'->'final'=candidate->'payload'->'final' then
        if coalesce(old->'payload'->'completion','null'::jsonb)='null'::jsonb and coalesce(candidate->'payload'->'completion','null'::jsonb)<>'null'::jsonb then proceed:=true;
        elsif coalesce(candidate->'payload'->'completion','null'::jsonb)='null'::jsonb and coalesce(old->'payload'->'completion','null'::jsonb)<>'null'::jsonb then return 'remote-newer'; end if;
      end if;
    end if;
    if not proceed then return 'version-conflict'; end if;
    execute format('update public.%I set schema_version=r.schema_version,policy_version=r.policy_version,content_version=r.content_version,session_id=r.session_id,attempt_id=r.attempt_id,occurred_at=r.occurred_at,payload=r.payload from jsonb_populate_record(null::public.%I,$1) r where %I.user_id=$2 and %I.id=r.id',record_table,record_table,record_table,record_table) using candidate,u;
  else
    execute format('insert into public.%I(user_id,id,schema_version,policy_version,content_version,session_id,attempt_id,occurred_at,payload) select $2,r.id,r.schema_version,r.policy_version,r.content_version,r.session_id,r.attempt_id,r.occurred_at,r.payload from jsonb_populate_record(null::public.%I,$1) r',record_table,record_table) using candidate,u;
  end if;
  return 'written';
end $function$;

create function public.delete_learning_data(request_id uuid) returns uuid
language plpgsql security definer set search_path = '' as $function$
declare u uuid:=auth.uid(); g uuid; receipts uuid[]; t text;
begin
  if u is null or request_id is null then raise exception 'Authenticated learner and deletion ID required'; end if;
  insert into public.learning_data_control(user_id) values(u) on conflict do nothing;
  select generation,deletion_receipts into g,receipts from public.learning_data_control where user_id=u for update;
  if request_id=any(receipts) then return g; end if;
  if cardinality(receipts)>=1000 then raise exception 'Deletion receipt capacity reached'; end if;
  -- Explicitly include standalone evidence/attempts as well as cascaded children.
  foreach t in array array['interaction_events','hint_usage','next_step_usage','execution_runs','misconception_observations','skill_evidence','skill_states','code_snapshots','attempts','sessions'] loop
    execute format('delete from public.%I where user_id=$1',t) using u;
  end loop;
  g:=gen_random_uuid();
  update public.learning_data_control set generation=g,deletion_receipts=array_append(receipts,request_id) where user_id=u;
  return g;
end $function$;
revoke all on function public.learning_data_generation(),public.sync_learning_record(uuid,text,jsonb),public.delete_learning_data(uuid) from public,anon;
grant execute on function public.learning_data_generation(),public.sync_learning_record(uuid,text,jsonb),public.delete_learning_data(uuid) to authenticated;
commit;
