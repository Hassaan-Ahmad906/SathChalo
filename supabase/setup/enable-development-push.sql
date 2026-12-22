-- Controlled synthetic Android acceptance; not a release approval.
begin;
do $enable$
begin
  perform 1 from sathchalo_private.push_control where id=1 for update;
  if not exists(select 1 from sathchalo_private.push_control c
    join cron.job j on j.jobid=c.scheduler_job_id and j.active and j.schedule='5 seconds'
    where c.id=1 and c.worker_url is not null and c.worker_secret_id is not null
      and c.scheduler_last_tick>clock_timestamp()-interval '20 seconds'
      and c.worker_last_success>clock_timestamp()-interval '90 seconds'
      and c.dispatch_count<1600 and c.delivery_total<12000) then
    raise exception 'A healthy bounded push scheduler and authenticated worker are required';end if;
  update sathchalo_private.push_control set enabled=true where id=1;
  insert into public.audit_logs(action,target_type,reason)
    values('push.development_enabled','push_control','Development operator enabled controlled synthetic Android delivery after zero-send authenticated warmup.');
end;
$enable$;
commit;
