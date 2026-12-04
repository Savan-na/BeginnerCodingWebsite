-- Raw cloud source snapshots expire after 90 days. Runs may retain a historical
-- snapshot ID, but no source text is retained in the execution summary.
begin;
create index if not exists code_snapshots_retention_due on public.code_snapshots (occurred_at);

create function public.purge_expired_code_snapshots() returns bigint
language plpgsql security definer set search_path = '' as $function$
declare removed bigint;
begin
  delete from public.code_snapshots where occurred_at < now() - interval '90 days';
  get diagnostics removed = row_count;
  return removed;
end $function$;
revoke all on function public.purge_expired_code_snapshots() from public, anon, authenticated;
commit;
