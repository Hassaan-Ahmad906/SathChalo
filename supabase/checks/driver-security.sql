select
 (select count(*)=2 and bool_and(relrowsecurity) from pg_class where oid in ('public.driver_credentials'::regclass,'public.vehicles'::regclass)) as driver_tables_have_rls,
 not has_table_privilege('anon','public.driver_credentials','select') and not has_table_privilege('anon','public.vehicles','select') as anonymous_driver_reads_denied,
 not exists(select 1 from unnest(array['authenticated','service_role']) r(role_name)
   cross join unnest(array['public.driver_credentials','public.vehicles']) t(table_name)
   where has_table_privilege(r.role_name,t.table_name,'insert') or has_table_privilege(r.role_name,t.table_name,'update') or has_table_privilege(r.role_name,t.table_name,'delete')) as direct_driver_writes_denied,
 has_function_privilege('authenticated','public.save_driver_draft(text,date)','execute')
   and has_function_privilege('authenticated','public.save_vehicle_draft(uuid,text,text,text,integer)','execute')
   and not has_function_privilege('anon','public.save_driver_draft(text,date)','execute')
   and not has_function_privilege('anon','public.save_vehicle_draft(uuid,text,text,text,integer)','execute') as authenticated_draft_rpcs,
 not has_function_privilege('anon','sathchalo_private.driver_is_eligible(uuid,uuid)','execute')
   and not has_function_privilege('authenticated','sathchalo_private.driver_is_eligible(uuid,uuid)','execute')
   and not has_function_privilege('service_role','sathchalo_private.driver_is_eligible(uuid,uuid)','execute') as private_driver_guard_denied,
 (select count(*)=2 from pg_policies where schemaname='public' and tablename in ('driver_credentials','vehicles') and cmd='SELECT') as driver_owner_policies_present;
