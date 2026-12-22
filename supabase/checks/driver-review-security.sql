select
 to_regprocedure('public.review_driver_verification(uuid,uuid,uuid,boolean,text,text,jsonb,text[],integer)') is not null as driver_review_function_exists,
 not has_function_privilege('anon','public.review_driver_verification(uuid,uuid,uuid,boolean,text,text,jsonb,text[],integer)','execute')
   and not has_function_privilege('authenticated','public.review_driver_verification(uuid,uuid,uuid,boolean,text,text,jsonb,text[],integer)','execute') as client_driver_decisions_denied,
 has_function_privilege('service_role','public.review_driver_verification(uuid,uuid,uuid,boolean,text,text,jsonb,text[],integer)','execute') as trusted_driver_decisions_allowed,
 (select relrowsecurity from pg_class where oid='sathchalo_private.driver_review_decisions'::regclass) as driver_decisions_have_rls,
 not exists(select 1 from unnest(array['anon','authenticated','service_role']) r(role_name)
   where has_table_privilege(r.role_name,'sathchalo_private.driver_review_decisions','select')
     or has_table_privilege(r.role_name,'sathchalo_private.driver_review_decisions','insert')
     or has_table_privilege(r.role_name,'sathchalo_private.driver_review_decisions','update')
     or has_table_privilege(r.role_name,'sathchalo_private.driver_review_decisions','delete')) as private_driver_decisions_denied;
