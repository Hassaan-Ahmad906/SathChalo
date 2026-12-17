begin;
alter table sathchalo_private.student_review_decisions add column evidence_purged_at timestamptz;
alter table sathchalo_private.driver_review_decisions add column evidence_purged_at timestamptz;
create table sathchalo_private.retention_control (
  id smallint primary key check(id=1),enabled boolean not null default false,
  worker_url text,job_id bigint,proof_hash bytea,proof_until timestamptz,
  lease uuid,lease_until timestamptz,last_success timestamptz,last_dispatch timestamptz,
  check(worker_url is null or worker_url ~ '^https://[a-z0-9]{20}\.supabase\.co/functions/v1/evidence-retention$')
);
insert into sathchalo_private.retention_control(id) values(1);
create table sathchalo_private.retention_jobs (
  kind text not null check(kind in('student','driver')),request_id uuid not null,
  lease uuid not null,lease_until timestamptz not null,completed_at timestamptz,
  primary key(kind,request_id)
);
alter table sathchalo_private.retention_control enable row level security;
alter table sathchalo_private.retention_jobs enable row level security;
revoke all on sathchalo_private.retention_control,sathchalo_private.retention_jobs from public,anon,authenticated,service_role;
create view sathchalo_private.retention_due as
  select 'student'::text kind,d.request_id,d.evidence_delete_after,
    (select jsonb_agg(x.private_path order by x.kind) from sathchalo_private.verification_documents x where x.request_id=d.request_id) paths
  from sathchalo_private.student_review_decisions d join public.verification_requests r on r.id=d.request_id
  where not d.retention_hold and d.evidence_purged_at is null and d.evidence_delete_after<=clock_timestamp()
    and d.reviewed_at<=clock_timestamp()-interval '30 days' and r.status in('verified','rejected')
  union all
  select 'driver',d.request_id,d.evidence_delete_after,
    (select jsonb_agg(x.private_path order by x.kind) from sathchalo_private.driver_documents x where x.request_id=d.request_id)
  from sathchalo_private.driver_review_decisions d join public.driver_verification_requests r on r.id=d.request_id
  where not d.retention_hold and d.evidence_purged_at is null and d.evidence_delete_after<=clock_timestamp()
    and d.reviewed_at<=clock_timestamp()-interval '30 days' and r.status in('verified','rejected');
revoke all on sathchalo_private.retention_due from public,anon,authenticated,service_role;
-- Serialize a hold statement before row locks. A claimed deletion cannot be
-- retroactively held while its Storage API operation is already in flight.
create function sathchalo_private.lock_evidence_retention() returns trigger
language plpgsql security definer set search_path=pg_catalog as $$
begin perform pg_advisory_xact_lock(hashtextextended('sathchalo:evidence-retention',0));return null;end;
$$;
create function sathchalo_private.guard_retention_hold() returns trigger
language plpgsql security definer set search_path=pg_catalog as $$
begin
  if new.retention_hold is distinct from old.retention_hold and exists(select 1 from sathchalo_private.retention_jobs
    where kind=tg_argv[0] and request_id=old.request_id and completed_at is null and lease_until>clock_timestamp())
    then raise exception 'Evidence deletion is already in progress; retry after the bounded lease' using errcode='55000';end if;
  return new;
end;
$$;
create trigger student_hold_lock before update of retention_hold on sathchalo_private.student_review_decisions for each statement execute function sathchalo_private.lock_evidence_retention();
create trigger driver_hold_lock before update of retention_hold on sathchalo_private.driver_review_decisions for each statement execute function sathchalo_private.lock_evidence_retention();
create trigger student_hold_guard before update of retention_hold on sathchalo_private.student_review_decisions for each row execute function sathchalo_private.guard_retention_hold('student');
create trigger driver_hold_guard before update of retention_hold on sathchalo_private.driver_review_decisions for each row execute function sathchalo_private.guard_retention_hold('driver');
create function public.claim_evidence_retention(p_key text) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare c sathchalo_private.retention_control%rowtype; chosen record; jobs jsonb:='[]'; token uuid;
begin
  perform pg_advisory_xact_lock(hashtextextended('sathchalo:evidence-retention',0));
  select * into strict c from sathchalo_private.retention_control where id=1 for update;
  if not c.enabled or p_key is null or p_key!~'^[a-f0-9]{64}$' or c.proof_until is null or c.proof_until<=clock_timestamp()
    or c.proof_hash is distinct from sha256(convert_to(p_key,'UTF8')) then raise exception 'Worker unavailable' using errcode='42501';end if;
  if c.lease_until>clock_timestamp() then return jsonb_build_object('lease',null,'jobs','[]'::jsonb);end if;
  token:=gen_random_uuid();
  update sathchalo_private.retention_control set proof_until=null,lease=token,lease_until=clock_timestamp()+interval '120 seconds' where id=1;
  for chosen in select * from sathchalo_private.retention_due where paths is not null order by evidence_delete_after,kind,request_id limit 5 loop
    insert into sathchalo_private.retention_jobs(kind,request_id,lease,lease_until) values(chosen.kind,chosen.request_id,token,clock_timestamp()+interval '120 seconds')
      on conflict(kind,request_id) do update set lease=excluded.lease,lease_until=excluded.lease_until where sathchalo_private.retention_jobs.completed_at is null;
    if found then jobs:=jobs||jsonb_build_array(jsonb_build_object('kind',chosen.kind,'requestId',chosen.request_id,'paths',chosen.paths));end if;
  end loop;
  return jsonb_build_object('lease',token,'jobs',jobs);
end;
$$;
create function public.finish_evidence_retention(p_key text,p_lease uuid,p_kind text,p_request uuid) returns boolean
language plpgsql security definer set search_path=pg_catalog as $$
declare c sathchalo_private.retention_control%rowtype; paths text[];
begin
  perform pg_advisory_xact_lock(hashtextextended('sathchalo:evidence-retention',0));
  select * into strict c from sathchalo_private.retention_control where id=1 for update;
  if not c.enabled or p_key is null or c.proof_hash is distinct from sha256(convert_to(p_key,'UTF8')) or c.lease is distinct from p_lease
    or c.lease_until<=clock_timestamp() or not exists(select 1 from sathchalo_private.retention_jobs where kind=p_kind and request_id=p_request and lease=p_lease and completed_at is null)
    then return false;end if;
  select array_agg(value) into paths from sathchalo_private.retention_due d,jsonb_array_elements_text(d.paths) value where d.kind=p_kind and d.request_id=p_request;
  if paths is null or exists(select 1 from storage.objects where bucket_id='verification-evidence' and name=any(paths)) then return false;end if;
  if p_kind='student' then update sathchalo_private.student_review_decisions set evidence_purged_at=clock_timestamp() where request_id=p_request and not retention_hold;
  elsif p_kind='driver' then update sathchalo_private.driver_review_decisions set evidence_purged_at=clock_timestamp() where request_id=p_request and not retention_hold;
  else return false;end if;
  update sathchalo_private.retention_jobs set completed_at=clock_timestamp() where kind=p_kind and request_id=p_request and lease=p_lease;
  update sathchalo_private.retention_control set last_success=clock_timestamp() where id=1;
  insert into public.audit_logs(action,target_type,target_id,reason) values('verification.evidence_purged',p_kind||'_verification',p_request,'Final-review raw evidence removed after 30 days; metadata retained.');
  return true;
end;
$$;
create function public.release_evidence_retention(p_key text,p_lease uuid) returns boolean
language plpgsql security definer set search_path=pg_catalog as $$
begin
  perform pg_advisory_xact_lock(hashtextextended('sathchalo:evidence-retention',0));
  update sathchalo_private.retention_control set lease=null,lease_until=null,proof_hash=null
    where id=1 and lease=p_lease and proof_hash=sha256(convert_to(p_key,'UTF8'));
  if not found then return false;end if;
  update sathchalo_private.retention_jobs set lease_until=clock_timestamp() where lease=p_lease and completed_at is null;
  return true;
end;
$$;
revoke all on function sathchalo_private.lock_evidence_retention(),sathchalo_private.guard_retention_hold(),
  public.claim_evidence_retention(text),public.finish_evidence_retention(text,uuid,text,uuid),public.release_evidence_retention(text,uuid) from public,anon,authenticated,service_role;
grant execute on function public.claim_evidence_retention(text),public.finish_evidence_retention(text,uuid,text,uuid),public.release_evidence_retention(text,uuid) to service_role;
commit;
