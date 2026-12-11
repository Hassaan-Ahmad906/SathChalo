select
  to_regclass('sathchalo_private.push_devices') is not null as private_devices,
  to_regprocedure('public.register_push_device(uuid,text)') is not null as registration_rpc,
  (select not enabled from sathchalo_private.push_control where id=1) as disabled_until_dispatch_ready,
  not has_table_privilege('authenticated','sathchalo_private.push_devices','select') as app_tokens_denied,
  not has_table_privilege('service_role','sathchalo_private.push_devices','select') as direct_service_tokens_denied,
  not has_function_privilege('anon','public.register_push_device(uuid,text)','execute') as anonymous_registration_denied,
  not has_function_privilege('service_role','public.register_push_device(uuid,text)','execute') as service_registration_denied,
  has_function_privilege('authenticated','public.unregister_push_device(uuid)','execute') as owner_opt_out,
  exists(select 1 from pg_class where oid='sathchalo_private.push_devices'::regclass and relrowsecurity) as rls_enabled;
