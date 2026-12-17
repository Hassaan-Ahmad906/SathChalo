-- Read-only metadata flags only; no ride, student or preference data.
select
  has_function_privilege('authenticated','public.recommend_rides(timestamptz,timestamptz,text,text,timestamptz,numeric,numeric,numeric,integer)','execute') as authenticated_recommendations,
  not has_function_privilege('anon','public.recommend_rides(timestamptz,timestamptz,text,text,timestamptz,numeric,numeric,numeric,integer)','execute')
    and not has_function_privilege('service_role','public.recommend_rides(timestamptz,timestamptz,text,text,timestamptz,numeric,numeric,numeric,integer)','execute') as other_roles_denied,
  not exists(select 1 from (values('anon'),('authenticated'),('service_role')) r(name) cross join (values
    ('sathchalo_private.discoverable_rides(uuid,timestamptz,timestamptz,text)'),('sathchalo_private.ride_discovery_dto(public.rides)'),
    ('sathchalo_private.landmark_similarity(text,text)'),('sathchalo_private.public_point_distance_km(numeric,numeric,numeric,numeric)'),
    ('sathchalo_private.ride_match_score(numeric,numeric,numeric,numeric)')) f(signature)
    where has_function_privilege(r.name,signature,'execute')) as helpers_private,
  (select bool_and(p.prosecdef and p.proconfig @> array['search_path=pg_catalog']) from pg_proc p
    where p.oid in ('public.recommend_rides(timestamptz,timestamptz,text,text,timestamptz,numeric,numeric,numeric,integer)'::regprocedure,
    'public.search_rides(timestamptz,timestamptz,text,integer)'::regprocedure)) as discovery_fixed_path,
  has_function_privilege('authenticated','public.search_rides(timestamptz,timestamptz,text,integer)','execute')
    and not has_function_privilege('anon','public.search_rides(timestamptz,timestamptz,text,integer)','execute') as list_fallback_preserved;
