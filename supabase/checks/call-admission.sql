select
  (select count(*)=7 from pg_proc p where p.pronamespace='public'::regnamespace and p.proname in
    ('prepare_call_ticket','confirm_call_ticket','verify_call_worker_key','claim_call_work','record_call_work','finish_call_work','warm_call_worker')) as server_rpcs,
  (select bool_and(has_function_privilege('service_role',p.oid,'execute') and not has_function_privilege('anon',p.oid,'execute')
    and not has_function_privilege('authenticated',p.oid,'execute')) from pg_proc p where p.pronamespace='public'::regnamespace and p.proname in
    ('prepare_call_ticket','confirm_call_ticket','verify_call_worker_key','claim_call_work','record_call_work','finish_call_work','warm_call_worker')) as server_role_boundaries,
  (select relrowsecurity from pg_class where oid='sathchalo_private.call_tickets'::regclass) as tickets_rls,
  not has_table_privilege('authenticated','sathchalo_private.call_tickets','SELECT,INSERT,UPDATE,DELETE') as client_tickets_denied,
  not has_table_privilege('service_role','sathchalo_private.call_tickets','SELECT,INSERT,UPDATE,DELETE') as direct_server_tickets_denied,
  pg_get_functiondef('sathchalo_private.call_worker_ready()'::regprocedure) like '%scheduler_last_tick%' as scheduler_required,
  exists(select 1 from pg_trigger where tgname='call_concurrency') as concurrency_guard,
  (select not enabled from sathchalo_private.media_control where id=1) as disabled_before_media_test;
