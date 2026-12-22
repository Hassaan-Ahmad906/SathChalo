select
  exists(select 1 from pg_extension where extname='pg_cron') as cron_installed,
  exists(select 1 from pg_extension where extname='pg_net') as net_installed,
  (select worker_secret_id is not null and octet_length(worker_key_hash)=32 and worker_url is not null
    from sathchalo_private.media_control where id=1) as worker_configured,
  (select exists(select 1 from cron.job j where j.jobid=c.scheduler_job_id and j.active and j.schedule='1 second')
    from sathchalo_private.media_control c where id=1) as job_active,
  (select scheduler_last_tick>clock_timestamp()-interval '15 seconds' from sathchalo_private.media_control where id=1) as scheduler_healthy,
  (select worker_last_success>clock_timestamp()-interval '15 seconds' from sathchalo_private.media_control where id=1) as worker_healthy,
  pg_get_functiondef('sathchalo_private.tick_call_worker()'::regprocedure) like '%x-call-worker-key'',proof%' as dispatch_uses_proof,
  pg_get_functiondef('public.verify_call_worker_key(text)'::regprocedure) like '%worker_key_expires_at>clock_timestamp()%' as proof_expiry_required,
  not has_function_privilege('authenticated','sathchalo_private.tick_call_worker()','EXECUTE') as tick_private,
  (select not enabled from sathchalo_private.media_control where id=1) as disabled_before_media_test;
