select
  to_regprocedure('public.publish_mapped_ride(uuid,uuid,text,text,timestamp with time zone,integer,numeric,jsonb,jsonb)') is not null mapped_publish_exists,
  to_regprocedure('public.reserve_map_route()') is not null routing_budget_exists,
  to_regprocedure('public.get_trip_locations(uuid)') is not null location_read_exists,
  to_regprocedure('public.update_trip_location(uuid,uuid,double precision,double precision,double precision,timestamp with time zone)') is not null location_write_exists,
  (select count(*)=4 and bool_and(c.relrowsecurity) from pg_class c join pg_namespace n on n.oid=c.relnamespace
    where n.nspname='sathchalo_private' and c.relname in('ride_route_plans','map_route_budget','trip_locations','trip_location_budget')) private_tables_rls,
  not exists(select 1 from pg_class c join pg_namespace n on n.oid=c.relnamespace cross join (values('anon'),('authenticated'),('service_role')) roles(name)
    where n.nspname='sathchalo_private' and c.relname in('ride_route_plans','map_route_budget','trip_locations','trip_location_budget')
    and (has_table_privilege(roles.name,c.oid,'select') or has_table_privilege(roles.name,c.oid,'insert') or has_table_privilege(roles.name,c.oid,'update') or has_table_privilege(roles.name,c.oid,'delete'))) private_tables_denied,
  (select count(*)=8 from pg_trigger where tgname in('location_booking_revoke','location_ride_revoke','location_profile_revoke','location_driver_revoke','location_vehicle_revoke','location_campus_revoke','location_university_revoke','location_block_revoke')) revocation_triggers_present,
  exists(select 1 from cron.job where jobname='sathchalo-location-expiry' and active and schedule='* * * * *' and command='select sathchalo_private.expire_trip_locations()') expiry_job_active,
  exists(select 1 from cron.job_run_details d join cron.job j on j.jobid=d.jobid where j.jobname='sathchalo-location-expiry' and d.status='succeeded' and d.end_time>clock_timestamp()-interval '5 minutes') expiry_job_recent_success,
  not has_function_privilege('anon','public.get_trip_locations(uuid)','execute') anonymous_location_read_denied,
  not has_function_privilege('service_role','public.get_trip_locations(uuid)','execute') service_location_read_denied,
  has_function_privilege('authenticated','public.get_trip_locations(uuid)','execute') authenticated_location_read_scoped,
  not has_function_privilege('authenticated','sathchalo_private.expire_trip_locations()','execute') cleanup_helper_denied,
  to_regprocedure('public.reserve_map_service(uuid,text)') is not null map_service_budget_exists,
  has_function_privilege('service_role','public.reserve_map_service(uuid,text)','execute')
    and not has_function_privilege('authenticated','public.reserve_map_service(uuid,text)','execute')
    and not has_function_privilege('anon','public.reserve_map_service(uuid,text)','execute') map_service_budget_service_only,
  to_regprocedure('public.get_trip_route(uuid)') is not null shared_trip_read_exists,
  has_function_privilege('authenticated','public.get_trip_route(uuid)','execute') and not has_function_privilege('anon','public.get_trip_route(uuid)','execute') shared_trip_read_scoped,
  has_function_privilege('service_role','public.commit_trip_route(uuid,uuid,uuid,jsonb,jsonb)','execute') and not has_function_privilege('authenticated','public.commit_trip_route(uuid,uuid,uuid,jsonb,jsonb)','execute') shared_trip_commit_service_only,
  (select count(*)=2 and bool_and(c.relrowsecurity) from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='sathchalo_private' and c.relname in('trip_routes','trip_route_jobs')) shared_trip_tables_rls,
  not exists(select 1 from pg_class c join pg_namespace n on n.oid=c.relnamespace cross join (values('anon'),('authenticated'),('service_role')) roles(name) where n.nspname='sathchalo_private' and c.relname in('trip_routes','trip_route_jobs') and has_table_privilege(roles.name,c.oid,'select')) shared_trip_tables_private;
