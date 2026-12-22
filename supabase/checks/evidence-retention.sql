select
  to_regclass('sathchalo_private.retention_jobs') is not null as private_jobs_present,
  not has_table_privilege('authenticated','sathchalo_private.retention_control','select') as control_denied,
  not has_table_privilege('service_role','sathchalo_private.retention_jobs','select') as raw_jobs_denied,
  not has_table_privilege('authenticated','sathchalo_private.retention_due','select') as raw_paths_denied,
  not has_function_privilege('authenticated','public.claim_evidence_retention(text)','execute') as app_claim_denied,
  not has_function_privilege('authenticated','public.prepare_evidence_retention(text,uuid,text,uuid)','execute') as app_removal_denied,
  has_function_privilege('service_role','public.claim_evidence_retention(text)','execute') as trusted_claim_available,
  (select not enabled from sathchalo_private.retention_control where id=1) as deletion_disabled,
  exists(select 1 from cron.job j join sathchalo_private.retention_control c on c.job_id=j.jobid where j.active and j.schedule='0 * * * *') as bounded_job_configured,
  not has_function_privilege('authenticated','sathchalo_private.tick_evidence_retention()','execute') as private_scheduler;
