-- Operator-only aggregate inventory. Never returns users, evidence paths,
-- message bodies, credentials, notification contents or media room names.
select
  (select count(*) from auth.users) accounts,
  (select count(*) from public.profiles) profiles,
  (select count(*) from public.rides) rides,
  (select count(*) from public.bookings) bookings,
  (select count(*) from storage.objects where bucket_id='verification-evidence') evidence_objects,
  (select coalesce(sum(case when metadata->>'size' ~ '^[0-9]{1,16}$' then (metadata->>'size')::numeric else 0 end),0)
    from storage.objects where bucket_id='verification-evidence') evidence_bytes,
  pg_database_size(current_database()) database_bytes,
  (select count(*) from public.calls where status in('ringing','accepted')) active_calls,
  (select enabled from sathchalo_private.media_control where id=1) calling_enabled,
  (select enabled from sathchalo_private.push_control where id=1) push_enabled,
  (select count(*) from sathchalo_private.push_devices where enabled and expires_at>clock_timestamp()) active_push_devices,
  (select enabled from sathchalo_private.retention_control where id=1) evidence_deletion_enabled;
