select
 (select bool_and(relrowsecurity) from pg_class where oid in ('public.messages'::regclass,'public.chat_reads'::regclass,
   'public.user_blocks'::regclass,'sathchalo_private.chat_budget'::regclass,'sathchalo_private.chat_block_operations'::regclass)) as chat_rls,
 not exists(select 1 from (values('anon'),('authenticated'),('service_role')) r(name) cross join
   (values('public.messages'),('public.chat_reads'),('public.user_blocks'),('sathchalo_private.chat_budget'),('sathchalo_private.chat_block_operations')) t(name)
   where has_table_privilege(r.name,t.name,'select') or has_table_privilege(r.name,t.name,'insert') or has_table_privilege(r.name,t.name,'update') or has_table_privilege(r.name,t.name,'delete')) as direct_tables_denied,
 (select bool_and(has_function_privilege('authenticated',signature,'execute')) from (values
   ('public.can_receive_chat_hint(text)'),('public.get_chat_context(uuid)'),('public.list_chat_messages(uuid,bigint,integer)'),
   ('public.list_my_chats(integer)'),('public.send_chat_message(uuid,uuid,text)'),('public.mark_chat_read(uuid,bigint)'),('public.set_chat_block(uuid,uuid,boolean)')) f(signature)) as authenticated_rpcs,
 not exists(select 1 from (values('anon'),('service_role')) r(name) cross join (values
   ('public.can_receive_chat_hint(text)'),('public.get_chat_context(uuid)'),('public.list_chat_messages(uuid,bigint,integer)'),
   ('public.list_my_chats(integer)'),('public.send_chat_message(uuid,uuid,text)'),('public.mark_chat_read(uuid,bigint)'),('public.set_chat_block(uuid,uuid,boolean)')) f(signature)
   where has_function_privilege(r.name,signature,'execute')) as other_roles_denied,
 not exists(select 1 from (values('anon'),('authenticated'),('service_role')) r(name) cross join (values
   ('sathchalo_private.chat_context(uuid,uuid)'),('sathchalo_private.chat_can_send(uuid,uuid)'),('sathchalo_private.lock_chat_reader(uuid)'),
   ('sathchalo_private.chat_hint(uuid)'),('sathchalo_private.refresh_chat_access()')) f(signature) where has_function_privilege(r.name,signature,'execute')) as helpers_private,
 exists(select 1 from pg_policy where polrelid='realtime.messages'::regclass and polname='sathchalo_private_chat_hints' and polcmd='r') as private_hint_policy,
 has_table_privilege('authenticated','realtime.messages','select') as realtime_receive_grant,
 exists(select 1 from pg_constraint where conrelid='public.messages'::regclass and conname='messages_sender_id_client_id_key' and convalidated) as client_deduplication,
 exists(select 1 from information_schema.columns where table_schema='sathchalo_private' and table_name='notification_outbox' and column_name='revision') as versioned_outbox;
