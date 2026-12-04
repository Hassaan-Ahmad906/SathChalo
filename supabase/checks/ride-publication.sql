-- Read-only development post-deployment checks. Outputs booleans, no user data.
select
  (select count(*)=3 and bool_and(relrowsecurity) from pg_class
    where oid in ('public.rides'::regclass,'public.pickup_points'::regclass,'sathchalo_private.ride_publications'::regclass)) as rls_enabled,
  not exists(select 1 from information_schema.role_table_grants
    where table_name in ('rides','pickup_points','ride_publications') and table_schema in ('public','sathchalo_private')
    and grantee in ('PUBLIC','anon','authenticated','service_role')) as direct_tables_denied,
  has_function_privilege('authenticated','public.publish_ride(uuid,uuid,text,text,timestamptz,integer,numeric,jsonb)','execute')
    and has_function_privilege('authenticated','public.search_rides(timestamptz,timestamptz,text,integer)','execute') as authenticated_rpcs,
  not has_function_privilege('anon','public.publish_ride(uuid,uuid,text,text,timestamptz,integer,numeric,jsonb)','execute')
    and not has_function_privilege('anon','public.search_rides(timestamptz,timestamptz,text,integer)','execute')
    and not has_function_privilege('service_role','public.publish_ride(uuid,uuid,text,text,timestamptz,integer,numeric,jsonb)','execute')
    and not has_function_privilege('service_role','public.search_rides(timestamptz,timestamptz,text,integer)','execute') as other_roles_denied,
  not has_function_privilege('authenticated','sathchalo_private.current_student(uuid)','execute')
    and not has_function_privilege('authenticated','sathchalo_private.valid_public_waypoint(jsonb)','execute') as helpers_private,
  exists(select 1 from pg_indexes where schemaname='public' and indexname='rides_discovery') as discovery_index;
