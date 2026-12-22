select
  to_regprocedure('public.search_filtered_rides(timestamptz,timestamptz,text,text,timestamptz,numeric,numeric,numeric,integer,text,integer,numeric,numeric,numeric)') is not null as filters_present,
  has_function_privilege('authenticated','public.search_filtered_rides(timestamptz,timestamptz,text,text,timestamptz,numeric,numeric,numeric,integer,text,integer,numeric,numeric,numeric)','execute') as student_filters_available,
  not has_function_privilege('anon','public.search_filtered_rides(timestamptz,timestamptz,text,text,timestamptz,numeric,numeric,numeric,integer,text,integer,numeric,numeric,numeric)','execute') as anonymous_filters_denied,
  not has_function_privilege('service_role','public.search_filtered_rides(timestamptz,timestamptz,text,text,timestamptz,numeric,numeric,numeric,integer,text,integer,numeric,numeric,numeric)','execute') as service_impersonation_denied,
  not has_function_privilege('authenticated','sathchalo_private.eligible_rating(uuid)','execute') as private_aggregate_denied;
