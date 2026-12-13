-- Development maintenance only. Set sathchalo.retention_worker_url before use.
-- Configuration leaves deletion disabled; inspect the due/held inventory first.
begin;
do $setup$
declare endpoint text:=current_setting('sathchalo.retention_worker_url',true); job bigint;
begin
  if endpoint is null or endpoint!~'^https://[a-z0-9]{20}\.supabase\.co/functions/v1/evidence-retention$'
    then raise exception 'A valid development retention endpoint is required';end if;
  if exists(select 1 from sathchalo_private.retention_control where enabled or lease_until>clock_timestamp())
    then raise exception 'Pause retention and finish its lease before configuration';end if;
  if exists(select 1 from cron.job where jobname='sathchalo-evidence-retention') then perform cron.unschedule('sathchalo-evidence-retention');end if;
  job:=cron.schedule('sathchalo-evidence-retention','0 * * * *','select sathchalo_private.tick_evidence_retention();');
  update sathchalo_private.retention_control set worker_url=endpoint,job_id=job where id=1;
end;
$setup$;
create or replace function sathchalo_private.tick_evidence_retention() returns void
language plpgsql security definer set search_path=pg_catalog as $$
declare c sathchalo_private.retention_control%rowtype; proof text;
begin
  if not pg_try_advisory_xact_lock(hashtextextended('sathchalo:evidence-retention',0)) then return;end if;
  select * into strict c from sathchalo_private.retention_control where id=1 for update;
  if not c.enabled or c.worker_url is null or c.lease_until>clock_timestamp() or c.proof_until>clock_timestamp()
    or c.last_dispatch>clock_timestamp()-interval '10 minutes'
    or not exists(select 1 from sathchalo_private.retention_due where paths is not null) then return;end if;
  proof:=replace(gen_random_uuid()::text||gen_random_uuid()::text,'-','');
  update sathchalo_private.retention_control set proof_hash=sha256(convert_to(proof,'UTF8')),proof_until=clock_timestamp()+interval '30 seconds',last_dispatch=clock_timestamp() where id=1;
  perform net.http_post(url:=c.worker_url,headers:=jsonb_build_object('Content-Type','application/json','x-retention-key',proof),body:='{}'::jsonb,timeout_milliseconds:=60000);
end;
$$;
revoke all on function sathchalo_private.tick_evidence_retention() from public,anon,authenticated,service_role;
commit;
