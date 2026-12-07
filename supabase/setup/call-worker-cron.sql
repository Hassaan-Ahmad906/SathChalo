-- Development project only, after deploying call-worker and applying migration
-- 20261207000300. Set sathchalo.call_worker_url to this project's HTTPS endpoint
-- in the SAME session. Never supply or select a raw scheduler key.
begin;
create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;
do $setup$
declare target text:=current_setting('sathchalo.call_worker_url',true);
  secret_id uuid; worker_key text;
begin
  if target is null or target !~ '^https://[a-z0-9]{20}\.supabase\.co/functions/v1/call-worker$' then
    raise exception 'Set the development project call-worker URL';
  end if;
  if exists(select 1 from sathchalo_private.media_control where id=1 and enabled) then
    raise exception 'Disable calling before changing worker setup';
  end if;
  select worker_secret_id into secret_id from sathchalo_private.media_control where id=1 for update;
  if secret_id is null then
    worker_key:=encode(sha256(convert_to(gen_random_uuid()::text||gen_random_uuid()::text||gen_random_uuid()::text,'UTF8')),'hex');
    select vault.create_secret(worker_key,'sathchalo-call-worker','Private call cleanup scheduler authentication') into secret_id;
    update sathchalo_private.media_control set worker_key_hash=null,worker_key_expires_at=null,worker_secret_id=secret_id where id=1;
  elsif not exists(select 1 from vault.secrets where id=secret_id) then
    raise exception 'Restore the configured encrypted worker secret';
  else
    worker_key:=encode(sha256(convert_to(gen_random_uuid()::text||gen_random_uuid()::text||gen_random_uuid()::text,'UTF8')),'hex');
    perform vault.update_secret(secret_id,worker_key);
    update sathchalo_private.media_control set worker_key_hash=null,worker_key_expires_at=null where id=1;
  end if;
  update sathchalo_private.media_control set worker_url=target,wake_until=clock_timestamp()+interval '15 seconds' where id=1;
end;
$setup$;
create or replace function sathchalo_private.tick_call_worker()
returns void language plpgsql security definer set search_path=pg_catalog as $tick$
declare control sathchalo_private.media_control%rowtype; worker_key text; proof text;
begin
  -- Never take the control row and then wait for the call mutex: user actions
  -- take that mutex before updating the pilot budget row.
  if not pg_try_advisory_xact_lock(hashtextextended('sathchalo:calls',0)) then return;end if;
  update sathchalo_private.media_control set scheduler_last_tick=clock_timestamp() where id=1;
  perform sathchalo_private.refresh_call_states();
  select * into strict control from sathchalo_private.media_control where id=1 for update;
  if control.maintenance_at is null or control.maintenance_at<clock_timestamp()-interval '1 minute' then
    -- Prune only this job's noisy one-second run history, never other jobs.
    delete from cron.job_run_details where jobid=control.scheduler_job_id and start_time<clock_timestamp()-interval '1 hour';
    update sathchalo_private.media_control set maintenance_at=clock_timestamp() where id=1;
  end if;
  if control.worker_url is null or control.worker_secret_id is null
    or control.worker_lease_until>clock_timestamp()
    or control.last_dispatch_at>clock_timestamp()-interval '5 seconds' then return;end if;
  if not (coalesce(control.wake_until>clock_timestamp(),false)
    or exists(select 1 from public.calls where status in('ringing','accepted'))
    or exists(select 1 from sathchalo_private.call_cleanup where completed_at is null and available_at<=clock_timestamp())) then return;end if;
  select decrypted_secret into strict worker_key from vault.decrypted_secrets where id=control.worker_secret_id;
  proof:=encode(sha256(convert_to(worker_key||gen_random_uuid()::text||gen_random_uuid()::text,'UTF8')),'hex');
  update sathchalo_private.media_control set worker_key_hash=sha256(convert_to(proof,'UTF8')),
    worker_key_expires_at=clock_timestamp()+interval '30 seconds' where id=1;
  perform net.http_post(url:=control.worker_url,
    headers:=jsonb_build_object('Content-Type','application/json','x-call-worker-key',proof),
    body:='{}'::jsonb,timeout_milliseconds:=20000);
  update sathchalo_private.media_control set last_dispatch_at=clock_timestamp() where id=1;
end;
$tick$;
revoke all on function sathchalo_private.tick_call_worker() from public,anon,authenticated,service_role;
do $job$
declare configured_job bigint;
begin
  select cron.schedule('sathchalo-call-worker','1 second','select sathchalo_private.tick_call_worker();') into configured_job;
  update sathchalo_private.media_control set scheduler_job_id=configured_job where id=1;
end;
$job$;
insert into public.audit_logs(action,target_type,reason)
  values('calls.worker_configured','media_control','Development operator configured the encrypted scheduler seed, expiring dispatch proofs and cleanup job.');
commit;
