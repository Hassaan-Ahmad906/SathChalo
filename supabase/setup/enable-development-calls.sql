-- Controlled synthetic development acceptance only, never a release approval.
-- Deploy both endpoints, run scheduler setup and verify CALLING_SETUP first.
begin;
do $enable$
begin
  perform pg_advisory_xact_lock(hashtextextended('sathchalo:calls',0));
  if exists(select 1 from public.calls where status in('ringing','accepted')) then
    raise exception 'Finish the existing synthetic call before enabling';
  end if;
  if not exists(select 1 from sathchalo_private.media_control c
    join cron.job j on j.jobid=c.scheduler_job_id and j.active and j.schedule='1 second'
    where c.id=1 and c.worker_url is not null and c.worker_secret_id is not null
      and c.worker_key_hash is not null and c.worker_key_expires_at>clock_timestamp()
      and c.scheduler_last_tick>clock_timestamp()-interval '15 seconds'
      and c.worker_last_success>clock_timestamp()-interval '15 seconds') then
    raise exception 'A healthy real scheduler and cleanup worker are required';
  end if;
  update sathchalo_private.media_control set enabled=true where id=1;
  insert into public.audit_logs(action,target_type,reason)
    values('calls.development_enabled','media_control','Development operator enabled controlled synthetic acceptance after scheduler and worker health checks.');
end;
$enable$;
commit;
