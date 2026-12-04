select
 to_regprocedure('public.get_driver_review_queue(uuid,boolean)') is not null
  and to_regprocedure('public.open_driver_review(uuid,boolean,uuid)') is not null
  and to_regprocedure('public.open_driver_review_document(uuid,boolean,uuid,text)') is not null as driver_access_functions_exist,
 not exists(select 1 from unnest(array['public.get_driver_review_queue(uuid,boolean)','public.open_driver_review(uuid,boolean,uuid)','public.open_driver_review_document(uuid,boolean,uuid,text)']) f(signature)
  where has_function_privilege('anon',f.signature,'execute') or has_function_privilege('authenticated',f.signature,'execute')) as client_driver_private_reads_denied,
 not exists(select 1 from unnest(array['public.get_driver_review_queue(uuid,boolean)','public.open_driver_review(uuid,boolean,uuid)','public.open_driver_review_document(uuid,boolean,uuid,text)']) f(signature)
  where not has_function_privilege('service_role',f.signature,'execute')) as trusted_driver_private_reads_allowed,
 not exists(select 1 from unnest(array['anon','authenticated','service_role']) r(role_name)
  cross join unnest(array['sathchalo_private.driver_review_accessible(uuid,boolean,uuid)','sathchalo_private.audit_driver_review_access(uuid,uuid,text,text)']) f(signature)
  where has_function_privilege(r.role_name,f.signature,'execute')) as private_driver_access_helpers_denied;
