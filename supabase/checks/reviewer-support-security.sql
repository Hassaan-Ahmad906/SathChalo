-- Metadata only: no contact/account records or secrets.
with contact_table as (select c.oid,c.relrowsecurity from pg_class c join pg_namespace n on n.oid=c.relnamespace
  where n.nspname='sathchalo_private' and c.relname='reviewer_support_contacts')
select
  (select relrowsecurity from contact_table) as private_rls,
  not has_table_privilege('authenticated',(select oid from contact_table),'select') as no_direct_student_read,
  not has_table_privilege('service_role',(select oid from contact_table),'insert,update,delete') as no_direct_service_write,
  has_function_privilege('authenticated','public.get_my_verification_support()','execute') as student_own_support,
  not has_function_privilege('anon','public.get_my_verification_support()','execute') as no_anonymous_contacts,
  not has_function_privilege('authenticated','public.get_reviewer_support_contacts(uuid,boolean)','execute') as staff_list_service_only,
  not has_function_privilege('authenticated','public.set_reviewer_support_contact(uuid,boolean,uuid,text,text,text,text,text,boolean)','execute') as staff_write_service_only,
  has_function_privilege('service_role','public.get_reviewer_support_contacts(uuid,boolean)','execute') as service_can_list,
  has_function_privilege('service_role','public.set_reviewer_support_contact(uuid,boolean,uuid,text,text,text,text,text,boolean)','execute') as service_can_write,
  (select bool_and(prosecdef and proconfig @> array['search_path=pg_catalog']) from pg_proc
    where oid in('public.get_my_verification_support()'::regprocedure,'public.get_reviewer_support_contacts(uuid,boolean)'::regprocedure,
      'public.set_reviewer_support_contact(uuid,boolean,uuid,text,text,text,text,text,boolean)'::regprocedure)) as locked_definer_paths;
