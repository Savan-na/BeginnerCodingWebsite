-- M3.1: content remains in Git; learner Python never executes here.
begin;
do $migration$
declare t text;
begin
  foreach t in array array['sessions','attempts','interaction_events','code_snapshots','hint_usage','next_step_usage','execution_runs','misconception_observations','skill_evidence','skill_states'] loop
    execute format('create table public.%I (
      user_id uuid not null references auth.users(id) on delete cascade,
      id text not null check (length(id) between 1 and 500),
      schema_version integer not null check (schema_version = 1),
      policy_version text not null check (length(policy_version) between 1 and 100),
      content_version text not null check (length(content_version) between 1 and 100),
      session_id text null, attempt_id text null,
      occurred_at timestamptz not null,
      payload jsonb not null check (jsonb_typeof(payload) = ''object'' and octet_length(payload::text) <= 262144),
      primary key (user_id,id)
    )',t);
    execute format('alter table public.%I enable row level security',t);
    execute format('alter table public.%I force row level security',t);
    execute format('revoke all on public.%I from public, anon, authenticated',t);
    execute format('grant select, insert on public.%I to authenticated',t);
    execute format('create policy own_read on public.%I for select to authenticated using ((select auth.uid()) = user_id)',t);
    execute format('create policy own_insert on public.%I for insert to authenticated with check ((select auth.uid()) = user_id)',t);
    if t in ('sessions','attempts','skill_states') then
      execute format('grant update on public.%I to authenticated',t);
      execute format('create policy own_update on public.%I for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)',t);
    end if;
    -- Client deletion is intentionally not granted in M3.1. M3.2 owns deletion.
    if t <> 'sessions' then
      execute format('alter table public.%I add foreign key (user_id,session_id) references public.sessions(user_id,id) on delete cascade',t);
    end if;
    if t not in ('sessions','attempts') then
      execute format('alter table public.%I add foreign key (user_id,attempt_id) references public.attempts(user_id,id) on delete cascade',t);
    end if;
    execute format('create index on public.%I (user_id,session_id)',t);
  end loop;
end $migration$;

create function public.validate_learning_record() returns trigger
language plpgsql set search_path = '' as $function$
begin
  if tg_table_name not in ('skill_evidence','skill_states','misconception_observations') and new.policy_version <> 'private-learning-records-v1' then raise exception 'Unsupported record policy'; end if;
  if tg_table_name <> 'code_snapshots' and new.payload ?| array['source','trace','keystrokes','access_token','refresh_token'] then raise exception 'Private or unbounded payload'; end if;
  if tg_op = 'UPDATE' and (new.user_id <> old.user_id or new.id <> old.id) then
    raise exception 'Learning identity is immutable';
  end if;
  if tg_table_name = 'sessions' then
    if new.payload->>'id' is distinct from new.id or new.payload->>'schemaVersion' is distinct from '1'
       or new.payload->'plan'->>'policyVersion' is distinct from 'session-orchestration-v1'
       or new.payload->'plan'->>'bundleVersion' is distinct from new.content_version
       or jsonb_typeof(new.payload->'plan'->'tasks') is distinct from 'array'
       or jsonb_typeof(new.payload->'tasks') is distinct from 'array'
       or jsonb_typeof(new.payload->'events') is distinct from 'array'
       or jsonb_array_length(new.payload->'plan'->'tasks') not between 10 and 15
       or jsonb_array_length(new.payload->'events') > 256 then raise exception 'Invalid session'; end if;
    if not (new.payload ?& array['id','schemaVersion','revision','plan','tasks','events','startedAt']) then raise exception 'Missing session fields'; end if;
    if tg_op = 'UPDATE' and (new.payload->>'revision')::integer < (old.payload->>'revision')::integer then raise exception 'Stale session revision'; end if;
  elsif tg_table_name = 'attempts' then
    if not (new.payload ?& array['attemptId','problemId','contentVersion','patternId','contextId','classificationPolicy','startedAt','updatedAt'])
       or new.payload->>'attemptId' is distinct from new.id or new.payload->>'classificationPolicy' is distinct from 'attempt-assistance-v1'
       or new.payload->>'contentVersion' is distinct from new.content_version or new.payload ? 'source' then raise exception 'Invalid attempt'; end if;
    if tg_op = 'UPDATE' and (new.payload->>'updatedAt')::timestamptz < (old.payload->>'updatedAt')::timestamptz then raise exception 'Stale attempt revision'; end if;
  elsif tg_table_name = 'interaction_events' then
    if coalesce(new.payload->>'type','') not in ('session_started','interaction_started','interaction_answered','interaction_finished','workspace_attempt_linked','session_completed')
       or not (new.payload ?& array['id','type','occurredAt']) then raise exception 'Unsupported event'; end if;
  elsif tg_table_name = 'code_snapshots' then
    if not (new.payload ?& array['source','sourceHash','trigger','retentionDays']) or octet_length(new.payload->>'source') > 51200
       or coalesce(new.payload->>'sourceHash','') !~ '^[a-f0-9]{64}$' or new.payload->>'retentionDays' is distinct from '90'
       or jsonb_typeof(new.payload->'source') is distinct from 'string' then raise exception 'Invalid snapshot'; end if;
  elsif tg_table_name = 'hint_usage' then
    if coalesce(new.payload->>'category','') not in ('tools','variables','logic','pseudocode','structure') or not (new.payload ?& array['hintId','category','strength','band','codeRevealing']) then raise exception 'Invalid Hint'; end if;
  elsif tg_table_name = 'next_step_usage' then
    if coalesce(new.payload->>'kind','') not in ('next_step_requested','proposal_resolved','code_revealed','next_step_applied','repair_accepted','repair_cancelled','next_step_undone','next_step_redone','application_rejected') or new.payload ?| array['sourceSnapshot','resultSnapshot','edit'] then raise exception 'Invalid Next Step'; end if;
  elsif tg_table_name = 'execution_runs' then
    if new.payload ?| array['trace','source'] or not (new.payload ?& array['runId','sourceSnapshotId','mode','status'])
       or length(new.payload->>'stdoutExcerpt') > 2048 or length(new.payload->>'stderrExcerpt') > 2048
       or length(new.payload->'error'->>'message') > 2048 then raise exception 'Invalid execution summary'; end if;
    if not exists (select 1 from public.code_snapshots s where s.user_id = new.user_id and s.id = new.payload->>'sourceSnapshotId' and s.attempt_id = new.attempt_id) then raise exception 'Unrelated source snapshot'; end if;
  elsif tg_table_name in ('skill_evidence','skill_states','misconception_observations') then
    if new.policy_version <> 'bounded-learning-evidence-v1' or new.payload ?| array['source','trace'] then raise exception 'Unsupported evidence policy'; end if;
    if tg_table_name = 'skill_evidence' and (not (new.payload ?& array['id','skillId','dimension','outcome','assistance','patternId','contextId','policyVersion'])
       or coalesce(new.payload->>'dimension','') not in ('concept','execution','decomposition','implementation','debugging/transfer')
       or new.payload->>'policyVersion' is distinct from new.policy_version) then raise exception 'Invalid evidence'; end if;
  end if;
  return new;
end $function$;
revoke all on function public.validate_learning_record() from public, anon, authenticated;
do $triggers$
declare t text;
begin
  foreach t in array array['sessions','attempts','interaction_events','code_snapshots','hint_usage','next_step_usage','execution_runs','misconception_observations','skill_evidence','skill_states'] loop
    execute format('create trigger validate_record before insert or update on public.%I for each row execute function public.validate_learning_record()',t);
  end loop;
end $triggers$;
commit;
