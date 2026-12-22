-- Trusted development operator only. Cleanup must keep running after disable.
begin;
select pg_advisory_xact_lock(hashtextextended('sathchalo:calls',0));
update sathchalo_private.media_control set enabled=false where id=1;
select sathchalo_private.refresh_call_states();
insert into public.audit_logs(action,target_type,reason)
  values('calls.development_disabled','media_control','Development operator disabled admissions; scheduled cleanup remains active.');
commit;
