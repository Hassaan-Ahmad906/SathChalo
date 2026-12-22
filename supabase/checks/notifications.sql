select
  to_regprocedure('public.list_my_notifications(timestamp with time zone,uuid,integer)') is not null as inbox_rpc,
  to_regprocedure('public.read_notification(uuid,bigint)') is not null as acknowledgment_rpc,
  has_function_privilege('authenticated','public.list_my_notifications(timestamp with time zone,uuid,integer)','execute') as authenticated_inbox,
  not has_function_privilege('anon','public.list_my_notifications(timestamp with time zone,uuid,integer)','execute') as anonymous_denied,
  not has_function_privilege('service_role','public.read_notification(uuid,bigint)','execute') as service_ack_denied,
  exists(select 1 from pg_trigger where tgname='booking_notification_hint' and not tgisinternal) as private_booking_hints;
