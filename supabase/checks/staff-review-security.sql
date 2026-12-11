-- Configuration only: no applications, reviewer identities or decisions returned.
select
  (select rowsecurity from pg_tables where schemaname = 'sathchalo_private' and tablename = 'student_review_decisions') as review_decisions_rls_enabled,
  not has_schema_privilege('authenticated','sathchalo_private','usage') as client_private_review_denied,
  not has_function_privilege('authenticated','public.review_student_verification(uuid,uuid,uuid,boolean,text,text,jsonb,boolean,timestamptz)','execute') as client_review_rpc_denied,
  not has_function_privilege('anon','public.review_student_verification(uuid,uuid,uuid,boolean,text,text,jsonb,boolean,timestamptz)','execute') as anonymous_review_rpc_denied,
  has_function_privilege('service_role','public.review_student_verification(uuid,uuid,uuid,boolean,text,text,jsonb,boolean,timestamptz)','execute') as trusted_review_rpc_available;
