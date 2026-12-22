select
  to_regclass('public.ratings') is not null as ratings_present,
  to_regclass('public.reports') is not null as reports_present,
  exists(select 1 from pg_class where oid='public.ratings'::regclass and relrowsecurity) as rating_rls,
  not has_table_privilege('authenticated','public.ratings','select') as raw_ratings_denied,
  not has_table_privilege('authenticated','public.reports','select') as raw_reports_denied,
  not has_table_privilege('service_role','public.reports','select') as direct_service_reports_denied,
  has_function_privilege('authenticated','public.submit_rating(uuid,uuid,integer,text)','execute') as student_rating_rpc,
  not has_function_privilege('anon','public.submit_report(uuid,uuid,text,text)','execute') as anonymous_report_denied,
  not has_function_privilege('service_role','public.submit_rating(uuid,uuid,integer,text)','execute') as service_impersonation_denied,
  to_regprocedure('public.recommend_rides_with_feedback(timestamptz,timestamptz,text,text,timestamptz,numeric,numeric,numeric,integer)') is not null as feedback_ranking_present;
