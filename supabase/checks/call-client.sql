select
  has_function_privilege('authenticated','public.get_call_setup(uuid)','execute') as setup_authenticated,
  not has_function_privilege('anon','public.get_call_setup(uuid)','execute') as setup_anonymous_denied,
  not has_function_privilege('service_role','public.get_call_setup(uuid)','execute') as setup_server_direct_denied,
  pg_get_functiondef('sathchalo_private.call_dto(uuid,uuid)'::regprocedure) like '%serverTime%' as server_clock,
  pg_get_functiondef('sathchalo_private.call_dto(uuid,uuid)'::regprocedure) like '%connectedAt%' as connected_timestamp,
  pg_get_functiondef('sathchalo_private.call_dto(uuid,uuid)'::regprocedure) like '%departureAt%' as public_trip_context;
