select
  to_regclass('sathchalo_private.moderation_decisions') is not null as moderation_present,
  to_regclass('sathchalo_private.moderation_appeals') is not null as appeals_present,
  not has_table_privilege('authenticated','sathchalo_private.moderation_appeals','select') as direct_app_appeals_denied,
  not has_table_privilege('service_role','sathchalo_private.moderation_decisions','select') as direct_service_cases_denied,
  not has_function_privilege('authenticated','public.review_report(uuid,boolean,uuid,uuid,text,text)','execute') as app_moderation_denied,
  not has_function_privilege('authenticated','public.set_campus_staff(uuid,boolean,uuid,uuid,text,uuid,boolean,timestamptz,text)','execute') as app_role_writes_denied,
  not has_function_privilege('anon','public.get_campus_dashboard(uuid,boolean,uuid)','execute') as anonymous_dashboard_denied,
  has_function_privilege('service_role','public.resolve_staff_workflow(uuid,boolean,uuid,text)','execute') as trusted_reconciliation,
  has_function_privilege('authenticated','public.get_my_moderation()','execute') as own_notices_available,
  has_function_privilege('authenticated','public.submit_moderation_appeal(uuid,uuid,text)','execute') as own_appeal_available;
