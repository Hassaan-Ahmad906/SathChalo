-- Read-only configuration checks. No account, identity or document rows returned.
select
  (select count(*) = 6 and bool_and(rowsecurity) from pg_tables where schemaname = 'public'
    and tablename in ('universities','campuses','profiles','staff_assignments','audit_logs','verification_requests')) as public_rls_enabled,
  (select count(*) = 3 and bool_and(rowsecurity) from pg_tables where schemaname = 'sathchalo_private'
    and tablename in ('private_identities','verification_documents','verification_upload_attempts')) as private_rls_enabled,
  (select not public and file_size_limit = 500000 and allowed_mime_types = array['image/jpeg','image/png']
    from storage.buckets where id = 'verification-evidence') as evidence_bucket_private_and_limited,
  to_regprocedure('public.begin_student_verification_upload(uuid)') is not null as upload_admission_exists,
  to_regprocedure('public.abort_student_verification_upload(uuid,uuid)') is not null as safe_abort_exists,
  not has_schema_privilege('authenticated', 'sathchalo_private', 'usage') as client_private_schema_denied,
  not has_column_privilege('authenticated', 'public.profiles', 'verification_status', 'update') as client_approval_denied,
  not has_column_privilege('authenticated', 'public.profiles', 'verified_by', 'update') as client_reviewer_assignment_denied,
  not has_function_privilege('authenticated', 'public.submit_student_verification(uuid,uuid,bytea,bytea,smallint)', 'execute') as client_submission_rpc_denied,
  not has_function_privilege('anon', 'public.submit_student_verification(uuid,uuid,bytea,bytea,smallint)', 'execute') as anonymous_submission_rpc_denied,
  has_function_privilege('service_role', 'public.submit_student_verification(uuid,uuid,bytea,bytea,smallint)', 'execute') as server_submission_rpc_available,
  (select count(*) = 2 from pg_policies where schemaname = 'storage' and permissive = 'RESTRICTIVE'
    and policyname in ('verification_evidence_server_only','verification_bucket_server_only')) as restrictive_storage_policies_present;
