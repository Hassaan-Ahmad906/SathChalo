select has_function_privilege('authenticated','public.get_ride_map(uuid)','execute')
  and has_function_privilege('authenticated','public.get_discovery_map(timestamptz,timestamptz,text,uuid[])','execute') as authenticated_maps,
  not exists(select 1 from (values('anon'),('service_role')) r(name) cross join (values('public.get_ride_map(uuid)'),
    ('public.get_discovery_map(timestamptz,timestamptz,text,uuid[])')) f(signature) where has_function_privilege(r.name,signature,'execute')) as other_roles_denied,
  not exists(select 1 from (values('anon'),('authenticated'),('service_role')) r(name)
    where has_function_privilege(r.name,'sathchalo_private.public_ride_map(uuid)','execute')) as helper_private,
  (select bool_and(prosecdef and proconfig @> array['search_path=pg_catalog']) from pg_proc where oid in
    ('public.get_ride_map(uuid)'::regprocedure,'public.get_discovery_map(timestamptz,timestamptz,text,uuid[])'::regprocedure)) as map_fixed_path;
