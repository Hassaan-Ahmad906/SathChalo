select
  (select count(*)=6 from pg_proc where pronamespace='public'::regnamespace and proname in
    ('get_call_availability','request_call','respond_to_call','end_call','list_my_calls','resolve_call_operation')) as signaling_rpcs,
  (select relrowsecurity from pg_class where oid='public.calls'::regclass) as calls_rls,
  not has_table_privilege('authenticated','public.calls','SELECT,INSERT,UPDATE,DELETE') as direct_calls_denied,
  not has_table_privilege('service_role','public.calls','SELECT,INSERT,UPDATE,DELETE') as direct_service_denied,
  not has_table_privilege('authenticated','sathchalo_private.media_control','SELECT,INSERT,UPDATE,DELETE') as private_control_sealed,
  (select count(*)=8 from pg_trigger where not tgisinternal and tgname like 'calls_%') as revocation_sources,
  (select bool_and(has_function_privilege('authenticated',p.oid,'execute') and not has_function_privilege('anon',p.oid,'execute')
    and not has_function_privilege('service_role',p.oid,'execute')) from pg_proc p where p.pronamespace='public'::regnamespace and p.proname in
    ('get_call_availability','request_call','respond_to_call','end_call','list_my_calls','resolve_call_operation')) as rpc_role_boundaries,
  pg_get_functiondef('public.request_call(uuid,uuid,text)'::regprocedure) like '%call_worker_ready%' as worker_readiness_required;
