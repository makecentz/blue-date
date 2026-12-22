-- Blue Date beta only. Run as the Supabase project owner after the app is
-- deployed. First enable Cron, pg_net and Vault in the dashboard, then save
-- the beta's CRON_SECRET as blue_date_beta_cron_secret in Vault. Keep its
-- value out of the SQL editor. Rotation requires updating Vault and Vercel.
-- Confirm the branch alias below belongs to Blue Date and is publicly reachable.
--
-- Run again as the same owner to replace only these two named schedules.
-- The jobs perform no work until the next scheduled time.
begin;
do $check$
begin
  if to_regprocedure('cron.schedule(text,text,text)') is null
    or to_regnamespace('net') is null or to_regclass('vault.decrypted_secrets') is null then
    raise exception 'Enable Cron, pg_net and Vault before scheduling Blue Date';
  end if;
  if to_regprocedure('public.blue_date_push_queue()') is null
    or to_regprocedure('public.blue_date_digest_queue()') is null then
    raise exception 'Apply the Blue Date push and digest migrations first';
  end if;
  if not exists (
    select 1 from vault.decrypted_secrets
    where name = 'blue_date_beta_cron_secret' and decrypted_secret ~ '^[!-~]{32,}$'
  ) then
    raise exception 'Save a 32+ character Blue Date beta token in Vault first';
  end if;
  if exists (
    select 1 from cron.job
    where jobname in ('blue-date-beta-push','blue-date-beta-digest') and username <> current_user
  ) then
    raise exception 'A Blue Date schedule belongs to another database user';
  end if;
end;
$check$;

-- Resolve the token only in the running query. Never embed it in cron.job.
select cron.schedule('blue-date-beta-push', '*/5 * * * *', $job$
  select net.http_get(
    url := 'https://blue-date-git-beta-ecomexperts.vercel.app/api/blue-date-push',
    headers := jsonb_build_object('Authorization', 'Bearer ' || decrypted_secret),
    timeout_milliseconds := 55000
  )
  from vault.decrypted_secrets
  where name = 'blue_date_beta_cron_secret' and decrypted_secret ~ '^[!-~]{32,}$';
$job$);

select cron.schedule('blue-date-beta-digest', '17 * * * *', $job$
  select net.http_get(
    url := 'https://blue-date-git-beta-ecomexperts.vercel.app/api/blue-date-digest',
    headers := jsonb_build_object('Authorization', 'Bearer ' || decrypted_secret),
    timeout_milliseconds := 55000
  )
  from vault.decrypted_secrets
  where name = 'blue_date_beta_cron_secret' and decrypted_secret ~ '^[!-~]{32,}$';
$job$);
commit;

-- cron.job_run_details only confirms dispatch. Check the two API routes in
-- Vercel logs for HTTP outcomes. A 404 means missing/invalid auth or settings.
-- To stop these jobs, run only the statements below without the comment marks.
-- select cron.unschedule('blue-date-beta-push');
-- select cron.unschedule('blue-date-beta-digest');
