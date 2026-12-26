-- Bookkeeping only, AFTER scripts/check-deployed-schema.mjs reports1122/1122.
-- The normal migration-repair connection failed; use the authorized SQL API.
-- Never use this to apply or skip application DDL.
begin;
do $$
begin
 if to_regprocedure('public.reserve_map_service(uuid,text)') is null
    or not has_function_privilege('service_role','public.reserve_map_service(uuid,text)','execute')
    or has_function_privilege('authenticated','public.reserve_map_service(uuid,text)','execute')
    or has_function_privilege('anon','public.reserve_map_service(uuid,text)','execute')
    or (select count(*) from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='sathchalo_private' and c.relname in('map_service_day','map_service_user_day','map_service_window') and c.relrowsecurity)<>3
    or not exists(select 1 from pg_constraint where conrelid='sathchalo_private.map_route_budget'::regclass and conname='map_route_budget_requests_check' and pg_get_constraintdef(oid) like '%40%')
 then raise exception 'Integrated map schema must be independently verified first'; end if;
 if (select count(*) from supabase_migrations.schema_migrations where version<>'20261225000300')<>33
 then raise exception 'Review migration history before recording this version'; end if;
 insert into supabase_migrations.schema_migrations(version,name)
 values('20261225000300','integrated_map_requests') on conflict(version) do nothing;
end;
$$;
commit;
