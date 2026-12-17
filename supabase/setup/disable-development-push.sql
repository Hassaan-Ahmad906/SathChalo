begin;
update sathchalo_private.push_control set enabled=false,wake_until=null where id=1;
insert into public.audit_logs(action,target_type,reason)
  values('push.development_disabled','push_control','Development operator disabled push; in-app notifications remain available.');
commit;
