select
 (select relrowsecurity from pg_class where oid='public.driver_verification_requests'::regclass) as driver_requests_have_rls,
 not exists(select 1 from unnest(array['anon','authenticated','service_role']) r(role_name)
   where has_table_privilege(r.role_name,'public.driver_verification_requests','insert')
     or has_table_privilege(r.role_name,'public.driver_verification_requests','update')
     or has_table_privilege(r.role_name,'public.driver_verification_requests','delete')) as direct_driver_request_writes_denied,
 not exists(select 1 from unnest(array['anon','authenticated','service_role']) r(role_name)
   cross join unnest(array['sathchalo_private.driver_upload_attempts','sathchalo_private.driver_private_details','sathchalo_private.driver_documents']) t(table_name)
   where has_table_privilege(r.role_name,t.table_name,'select') or has_table_privilege(r.role_name,t.table_name,'insert')
     or has_table_privilege(r.role_name,t.table_name,'update') or has_table_privilege(r.role_name,t.table_name,'delete')) as private_driver_data_denied,
 not exists(select 1 from unnest(array['public.begin_driver_verification_upload(uuid,uuid)','public.submit_driver_verification(uuid,uuid,uuid,bytea,smallint)','public.abort_driver_verification_upload(uuid,uuid)']) f(function_name)
   where has_function_privilege('anon',f.function_name,'execute') or has_function_privilege('authenticated',f.function_name,'execute')
     or not has_function_privilege('service_role',f.function_name,'execute')) as driver_upload_service_only,
 exists(select 1 from storage.buckets where id='verification-evidence' and not public and file_size_limit=500000 and allowed_mime_types @> array['image/jpeg','image/png']) as private_driver_bucket_limits,
 not exists(select 1 from information_schema.columns where table_schema='public' and table_name='driver_verification_requests'
   and column_name in ('licence_number','plate','registered_owner','sealed_details','private_path')) as readable_requests_have_no_private_identifiers;
