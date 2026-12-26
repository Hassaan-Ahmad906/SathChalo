-- Bookkeeping only AFTER an independent full deployed-schema comparison passes.
begin;
do $$
begin
 if to_regprocedure('public.get_trip_route(uuid)') is null
  or not has_function_privilege('authenticated','public.get_trip_route(uuid)','execute')
  or has_function_privilege('anon','public.get_trip_route(uuid)','execute')
  or not has_function_privilege('service_role','public.commit_trip_route(uuid,uuid,uuid,jsonb,jsonb)','execute')
  or has_function_privilege('authenticated','public.commit_trip_route(uuid,uuid,uuid,jsonb,jsonb)','execute')
  or (select count(*) from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='sathchalo_private' and c.relname in('trip_routes','trip_route_jobs') and c.relrowsecurity)<>2
  or position('purge_trip_routes' in pg_get_functiondef('sathchalo_private.expire_trip_locations()'::regprocedure))=0
 then raise exception 'Shared route schema must be independently verified';end if;
 if (select count(*) from supabase_migrations.schema_migrations where version<>'20261226000100')<>34 then raise exception 'Review migration history first';end if;
 insert into supabase_migrations.schema_migrations(version,name) values('20261226000100','shared_trip_routes') on conflict(version) do nothing;
end;
$$;
commit;
