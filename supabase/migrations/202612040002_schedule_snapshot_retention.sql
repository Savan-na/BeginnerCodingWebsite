-- Supabase Cron runs this database-only job daily at 02:15 UTC. Verify the
-- deployed job and its run log before public release.
create extension if not exists pg_cron with schema pg_catalog;
select cron.schedule('purge-expired-code-snapshots-v1', '15 2 * * *', 'select public.purge_expired_code_snapshots()');
