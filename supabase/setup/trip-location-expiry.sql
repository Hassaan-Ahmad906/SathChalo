-- Existing FREE development pg_cron only; no extension/billing provisioning.
-- A minute job removes expired last-point rows even when no client reconnects.
do $$
begin
  if not exists(select 1 from pg_extension where extname='pg_cron') then raise exception 'Existing pg_cron required'; end if;
  if exists(select 1 from cron.job where jobname='sathchalo-location-expiry') then raise exception 'Inspect existing expiry job before changing it'; end if;
  perform cron.schedule('sathchalo-location-expiry','* * * * *','select sathchalo_private.expire_trip_locations()');
end;
$$;
