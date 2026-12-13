select
  to_regclass('sathchalo_private.push_deliveries') is not null as private_delivery_ledger,
  not has_table_privilege('authenticated','sathchalo_private.push_deliveries','select') as app_receipts_denied,
  not has_table_privilege('service_role','sathchalo_private.push_devices','select') as direct_tokens_denied,
  not has_function_privilege('authenticated','public.prepare_push_delivery(text,uuid,uuid,bigint,uuid)','execute') as app_send_denied,
  not has_function_privilege('anon','public.claim_push_work(text)','execute') as anonymous_claim_denied,
  has_function_privilege('service_role','public.claim_push_work(text)','execute') as restricted_worker_rpc,
  exists(select 1 from sathchalo_private.push_control c join cron.job j on j.jobid=c.scheduler_job_id
    where c.id=1 and j.active and j.schedule='5 seconds' and c.worker_secret_id is not null
      and c.worker_url ~ '^https://[a-z0-9]{20}\.supabase\.co/functions/v1/push-worker$') as bounded_scheduler,
  (select scheduler_last_tick>clock_timestamp()-interval '20 seconds' from sathchalo_private.push_control where id=1) as scheduler_healthy,
  (select worker_last_success is not null from sathchalo_private.push_control where id=1) as authenticated_worker_observed,
  (select dispatch_count<=1600 and delivery_total<=12000 from sathchalo_private.push_control where id=1) as pilot_caps_intact;
