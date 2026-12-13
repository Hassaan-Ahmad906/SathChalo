-- Development only, after migration 20261213000100 and worker deployment.
-- Set sathchalo.push_worker_url in this same session. Never select a raw seed.
begin;
create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;
do $setup$
declare target text:=current_setting('sathchalo.push_worker_url',true); secret_id uuid; seed text;
begin
  if target is null or target !~ '^https://[a-z0-9]{20}\.supabase\.co/functions/v1/push-worker$' then
    raise exception 'Set the development push-worker URL';end if;
  perform 1 from sathchalo_private.push_control where id=1 for update;
  if exists(select 1 from sathchalo_private.push_control where enabled or worker_lease_until>clock_timestamp()) then
    raise exception 'Disable push and finish its worker lease before configuration';end if;
  select worker_secret_id into secret_id from sathchalo_private.push_control where id=1;
  seed:=encode(sha256(convert_to(gen_random_uuid()::text||gen_random_uuid()::text,'UTF8')),'hex');
  if secret_id is null then
    select vault.create_secret(seed,'sathchalo-push-worker','Private bounded push scheduler authentication') into secret_id;
  elsif not exists(select 1 from vault.secrets where id=secret_id) then
    raise exception 'Restore the encrypted push scheduler seed';
  else perform vault.update_secret(secret_id,seed);end if;
  update sathchalo_private.push_control set worker_secret_id=secret_id,worker_url=target,
    worker_key_hash=null,worker_key_expires_at=null,wake_until=clock_timestamp()+interval '15 seconds' where id=1;
end;
$setup$;
create or replace function sathchalo_private.tick_push_worker()
returns void language plpgsql security definer set search_path=pg_catalog as $tick$
declare control sathchalo_private.push_control%rowtype; seed text; proof text;
begin
  select * into strict control from sathchalo_private.push_control where id=1 for update;
  update sathchalo_private.push_control set scheduler_last_tick=clock_timestamp() where id=1;
  if control.budget_month<>(date_trunc('month',clock_timestamp() at time zone 'UTC'))::date then
    control.dispatch_count:=0;
    update sathchalo_private.push_control set budget_month=(date_trunc('month',clock_timestamp() at time zone 'UTC'))::date,
      dispatch_count=0 where id=1;
  end if;
  if control.maintenance_at is null or control.maintenance_at<clock_timestamp()-interval '1 minute' then
    delete from cron.job_run_details where jobid=control.scheduler_job_id and start_time<clock_timestamp()-interval '1 hour';
    update sathchalo_private.push_control set maintenance_at=clock_timestamp() where id=1;
  end if;
  if control.worker_url is null or control.worker_secret_id is null or control.dispatch_count>=1600
    or control.worker_lease_until>clock_timestamp() or control.last_dispatch_at>clock_timestamp()-interval '5 seconds'
    or (control.worker_key_hash is not null and control.worker_key_expires_at>clock_timestamp())
    then return;end if;
  -- No idle HTTP. Expired/unreadable/revoked work never justifies a dispatch.
  if not (coalesce(control.wake_until>clock_timestamp(),false) or (control.enabled and control.delivery_total<12000 and exists(
    select 1 from sathchalo_private.notification_outbox o join public.notifications n on n.id=o.notification_id
    where o.dispatched_at is null and o.attempts<5 and o.available_at<=clock_timestamp()
      and sathchalo_private.push_notification_eligible(n.id)
      and exists(select 1 from sathchalo_private.push_devices d where d.user_id=n.user_id and d.enabled and d.expires_at>clock_timestamp())
  ))) then return;end if;
  select decrypted_secret into strict seed from vault.decrypted_secrets where id=control.worker_secret_id;
  proof:=encode(sha256(convert_to(seed||gen_random_uuid()::text||gen_random_uuid()::text,'UTF8')),'hex');
  update sathchalo_private.push_control set worker_key_hash=sha256(convert_to(proof,'UTF8')),
    worker_key_expires_at=clock_timestamp()+interval '30 seconds',dispatch_count=dispatch_count+1,
    last_dispatch_at=clock_timestamp() where id=1;
  perform net.http_post(url:=control.worker_url,headers:=jsonb_build_object('Content-Type','application/json','x-push-worker-key',proof),
    body:='{}'::jsonb,timeout_milliseconds:=25000);
end;
$tick$;
revoke all on function sathchalo_private.tick_push_worker() from public,anon,authenticated,service_role;
create or replace function public.warm_push_worker()
returns boolean language plpgsql security definer set search_path=pg_catalog as $$
begin
  update sathchalo_private.push_control set wake_until=clock_timestamp()+interval '15 seconds' where id=1 and not enabled;
  return found;
end;
$$;
revoke all on function public.warm_push_worker() from public,anon,authenticated,service_role;
grant execute on function public.warm_push_worker() to service_role;
do $job$
declare configured_job bigint;
begin
  select cron.schedule('sathchalo-push-worker','5 seconds','select sathchalo_private.tick_push_worker();') into configured_job;
  update sathchalo_private.push_control set scheduler_job_id=configured_job where id=1;
end;
$job$;
insert into public.audit_logs(action,target_type,reason)
  values('push.worker_configured','push_control','Development operator configured encrypted seed, one-use proofs and bounded no-idle-HTTP scheduling.');
commit;
