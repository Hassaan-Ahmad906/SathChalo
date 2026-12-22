-- Read-only flags; no participant, route, booking or notification values.
select
  (select relrowsecurity from pg_class where oid='sathchalo_private.ride_operations'::regclass) as receipt_rls,
  not exists(select 1 from information_schema.role_table_grants where table_schema='sathchalo_private'
    and table_name='ride_operations' and grantee in ('PUBLIC','anon','authenticated','service_role')) as receipts_denied,
  (select bool_and(has_function_privilege('authenticated',signature,'execute')) from (values
    ('public.start_ride(uuid,uuid)'),('public.complete_ride(uuid,uuid)'),('public.cancel_ride(uuid,uuid)'),
    ('public.list_my_trips(boolean,integer)'),('public.get_ride(uuid)'),('public.resolve_ride_operation(uuid,text)')) f(signature)) as authenticated_rpcs,
  not exists(select 1 from (values('anon'),('service_role')) r(name) cross join (values
    ('public.start_ride(uuid,uuid)'),('public.complete_ride(uuid,uuid)'),('public.cancel_ride(uuid,uuid)'),
    ('public.list_my_trips(boolean,integer)'),('public.get_ride(uuid)'),('public.resolve_ride_operation(uuid,text)')) f(signature)
    where has_function_privilege(r.name,signature,'execute')) as other_roles_denied,
  not has_function_privilege('authenticated','sathchalo_private.change_ride(uuid,uuid,text)','execute')
    and not has_function_privilege('service_role','sathchalo_private.change_ride(uuid,uuid,text)','execute') as helper_private,
  exists(select 1 from pg_constraint where conrelid='public.rides'::regclass and conname='rides_trip_times' and convalidated) as trip_time_constraint,
  exists(select 1 from pg_constraint where conrelid='public.notifications'::regclass and conname='notifications_recipient_event_key' and convalidated) as event_deduplication;
