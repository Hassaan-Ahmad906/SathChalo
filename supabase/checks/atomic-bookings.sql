-- Read-only post-deployment checks; no user/booking/private data is selected.
select
  (select count(*)=4 and bool_and(relrowsecurity) from pg_class where oid in ('public.bookings'::regclass,'public.notifications'::regclass,
    'sathchalo_private.booking_operations'::regclass,'sathchalo_private.notification_outbox'::regclass)) as rls_enabled,
  not exists(select 1 from information_schema.role_table_grants where table_name in ('bookings','booking_operations','notification_outbox')
    and table_schema in ('public','sathchalo_private') and grantee in ('PUBLIC','anon','authenticated','service_role')) as direct_tables_denied,
  not exists(select 1 from (values('anon'),('authenticated'),('service_role')) roles(name)
    where has_table_privilege(roles.name,'public.notifications','INSERT,UPDATE,DELETE')) as notification_writes_denied,
  has_column_privilege('authenticated','public.notifications','id','SELECT')
    and not has_column_privilege('authenticated','public.notifications','user_id','SELECT')
    and exists(select 1 from pg_policies where schemaname='public' and tablename='notifications' and policyname='notifications_read_own') as notification_owner_reads,
  (select bool_and(has_function_privilege('authenticated',signature,'execute')) from (values
    ('public.request_booking(uuid,uuid,uuid)'),('public.accept_booking(uuid,uuid)'),('public.reject_booking(uuid,uuid)'),('public.cancel_booking(uuid,uuid)')) functions(signature)) as authenticated_rpcs,
  not exists(select 1 from (values('anon'),('service_role')) roles(name) cross join (values
    ('public.request_booking(uuid,uuid,uuid)'),('public.accept_booking(uuid,uuid)'),('public.reject_booking(uuid,uuid)'),('public.cancel_booking(uuid,uuid)')) functions(signature)
    where has_function_privilege(roles.name,signature,'execute')) as other_roles_denied,
  not exists(select 1 from (values('anon'),('authenticated'),('service_role')) roles(name) cross join (values
    ('sathchalo_private.lock_booking_ride(uuid,uuid,boolean)'),('sathchalo_private.booking_receipt(uuid,uuid,text,uuid,jsonb)'),
    ('sathchalo_private.booking_result(uuid,uuid)'),('sathchalo_private.enqueue_booking_notification(uuid,text)'),('sathchalo_private.change_booking(uuid,uuid,text)')) functions(signature)
    where has_function_privilege(roles.name,signature,'execute')) as helpers_private,
  exists(select 1 from pg_index where indexrelid='public.bookings_one_active_passenger'::regclass and indisunique and indpred is not null) as active_booking_unique;
