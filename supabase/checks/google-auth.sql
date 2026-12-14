select
  to_regclass('sathchalo_private.google_auth_control') is not null control_exists,
  (select relrowsecurity from pg_class where oid='sathchalo_private.google_auth_control'::regclass) control_rls,
  not has_table_privilege('anon','sathchalo_private.google_auth_control','select,insert,update,delete') anonymous_control_denied,
  not has_table_privilege('authenticated','sathchalo_private.google_auth_control','select,insert,update,delete') user_control_denied,
  not has_function_privilege('anon','public.before_university_google_user_created(jsonb)','execute') before_hook_private,
  not has_function_privilege('authenticated','public.university_google_access_token(jsonb)','execute') token_hook_private,
  not has_function_privilege('service_role','public.university_google_access_token(jsonb)','execute') server_cannot_forge_hook,
  has_function_privilege('supabase_auth_admin','public.before_university_google_user_created(jsonb)','execute') auth_before_hook,
  has_function_privilege('supabase_auth_admin','public.university_google_access_token(jsonb)','execute') auth_token_hook,
  has_function_privilege('anon','public.get_google_sign_in_setup()','execute') public_safe_setup,
  (select relrowsecurity from pg_class where oid='sathchalo_private.google_signup_reservations'::regclass) reservations_rls,
  not has_table_privilege('authenticated','sathchalo_private.google_signup_reservations','select,insert,update,delete') user_reservations_denied,
  not has_function_privilege('anon','sathchalo_private.university_google_email(text)','execute') helper_private;
