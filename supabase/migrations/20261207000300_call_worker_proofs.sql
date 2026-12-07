begin;
-- pg_net is platform-owned. Never place the permanent Vault secret in its
-- transient request queue: dispatch carries only a short-lived opaque proof.
alter table sathchalo_private.media_control add column worker_key_expires_at timestamptz;
create or replace function public.verify_call_worker_key(p_key text)
returns boolean language sql security definer set search_path=pg_catalog as $$
  select coalesce(p_key ~ '^[a-f0-9]{64}$' and
    (select worker_key_hash=sha256(convert_to(p_key,'UTF8')) and worker_key_expires_at>clock_timestamp()
      from sathchalo_private.media_control where id=1),false);
$$;
revoke all on function public.verify_call_worker_key(text) from public,anon,authenticated,service_role;
grant execute on function public.verify_call_worker_key(text) to service_role;
commit;
