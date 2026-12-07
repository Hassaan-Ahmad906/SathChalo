begin;
-- Portable application DDL. Vault/pg_net/pg_cron provisioning is deliberately
-- separate; the application remains disabled until the scheduler is healthy.
alter table sathchalo_private.media_control
  add column scheduler_last_tick timestamptz,
  add column worker_key_hash bytea,
  add column worker_url text,
  add column worker_secret_id uuid,
  add column scheduler_job_id bigint,
  add column last_dispatch_at timestamptz,
  add column wake_until timestamptz,
  add column worker_lease uuid,
  add column worker_lease_until timestamptz,
  add column maintenance_at timestamptz;
alter table public.calls add column connected_at timestamptz,
  add column provider_checked_at timestamptz;
alter table public.calls add constraint calls_connected_time
  check(connected_at is null or (isfinite(connected_at) and accepted_at is not null and connected_at>=accepted_at));
create table sathchalo_private.call_tickets (
  id uuid primary key default gen_random_uuid(),
  call_id uuid not null references public.calls(id) on delete restrict,
  actor_id uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default clock_timestamp(),
  expires_at timestamptz not null,
  issued_at timestamptz,
  check(isfinite(expires_at) and expires_at>created_at and expires_at<=created_at+interval '20 seconds')
);
create index call_tickets_actor_time on sathchalo_private.call_tickets(actor_id,created_at desc);
alter table sathchalo_private.call_tickets enable row level security;
revoke all on sathchalo_private.call_tickets from public,anon,authenticated,service_role;

create or replace function sathchalo_private.call_worker_ready()
returns boolean language sql security definer set search_path=pg_catalog as $$
  select coalesce((select enabled
    and worker_last_success between clock_timestamp()-interval '15 seconds' and clock_timestamp()+interval '1 second'
    and scheduler_last_tick between clock_timestamp()-interval '15 seconds' and clock_timestamp()+interval '1 second'
    from sathchalo_private.media_control where id=1),false);
$$;
create function sathchalo_private.limit_concurrent_calls()
returns trigger language plpgsql security definer set search_path=pg_catalog as $$
begin
  perform pg_advisory_xact_lock(hashtextextended('sathchalo:calls',0));
  if (select count(*) from public.calls where status in ('ringing','accepted'))>=2 then
    raise exception 'Calling is busy. Try again shortly' using errcode='54000';
  end if;
  return new;
end;
$$;
create trigger call_concurrency before insert on public.calls
  for each row execute function sathchalo_private.limit_concurrent_calls();

create function sathchalo_private.lock_call_admission(p_actor uuid,p_call uuid)
returns public.calls language plpgsql security definer set search_path=pg_catalog as $$
declare c public.calls%rowtype; b public.bookings%rowtype;
begin
  select * into c from public.calls where id=p_call;
  if p_actor is null or not found or p_actor not in(c.caller_id,c.callee_id) then
    raise exception 'This call is unavailable' using errcode='42501';
  end if;
  select * into strict b from public.bookings where id=c.booking_id;
  perform sathchalo_private.lock_booking_ride(b.ride_id,b.passenger_id,true);
  perform 1 from public.bookings where id=b.id for update;
  perform sathchalo_private.refresh_call_states();
  select * into strict c from public.calls where id=p_call for update;
  return c;
end;
$$;
create function public.prepare_call_ticket(p_actor uuid,p_call_id uuid)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare c public.calls%rowtype; ticket uuid; stamp timestamptz:=clock_timestamp(); expires timestamptz;
begin
  c:=sathchalo_private.lock_call_admission(p_actor,p_call_id);
  stamp:=clock_timestamp();
  if c.status<>'accepted' or not sathchalo_private.call_worker_ready()
    or not sathchalo_private.call_eligible(c.booking_id) or c.deadline<=stamp+interval '35 seconds' then
    raise exception 'This call is unavailable' using errcode='42501';
  end if;
  if (select count(*) from sathchalo_private.call_tickets where actor_id=p_actor and created_at>stamp-interval '1 minute')>=12
    or (select count(*) from sathchalo_private.call_tickets)>=6000 then
    raise exception 'Please wait before reconnecting' using errcode='54000';
  end if;
  expires:=least(stamp+interval '20 seconds',c.deadline-interval '30 seconds');
  insert into sathchalo_private.call_tickets(call_id,actor_id,created_at,expires_at)
    values(c.id,p_actor,stamp,expires) returning id into ticket;
  return jsonb_build_object('ticketId',ticket,'callId',c.id,'room','sc-'||c.id,
    'identity',case when p_actor=c.caller_id then 'p0' else 'p1' end,
    'kind',c.kind,'expiresAt',expires,'deadline',c.deadline);
end;
$$;
create function public.confirm_call_ticket(p_actor uuid,p_ticket_id uuid)
returns boolean language plpgsql security definer set search_path=pg_catalog as $$
declare t sathchalo_private.call_tickets%rowtype; c public.calls%rowtype;
begin
  select * into t from sathchalo_private.call_tickets where id=p_ticket_id and actor_id=p_actor;
  if not found then return false;end if;
  c:=sathchalo_private.lock_call_admission(p_actor,t.call_id);
  select * into strict t from sathchalo_private.call_tickets where id=t.id for update;
  if t.issued_at is not null or t.expires_at<=clock_timestamp() or c.status<>'accepted'
    or not sathchalo_private.call_eligible(c.booking_id) or not sathchalo_private.call_worker_ready()
    or c.deadline<=clock_timestamp()+interval '30 seconds' then
    -- A provider room may have been created after an earlier cleanup completed.
    if c.status not in('ringing','accepted') then
      insert into sathchalo_private.call_cleanup(call_id) values(c.id) on conflict(call_id)
        do update set revision=sathchalo_private.call_cleanup.revision+1,available_at=clock_timestamp(),completed_at=null;
    end if;
    return false;
  end if;
  update sathchalo_private.call_tickets set issued_at=clock_timestamp() where id=t.id;
  return true;
end;
$$;

create function public.verify_call_worker_key(p_key text)
returns boolean language sql security definer set search_path=pg_catalog as $$
  select coalesce(p_key ~ '^[a-f0-9]{64}$' and
    (select worker_key_hash=sha256(convert_to(p_key,'UTF8')) from sathchalo_private.media_control where id=1),false);
$$;
create function public.claim_call_work(p_key text)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare lease uuid:=gen_random_uuid(); jobs jsonb;
begin
  if not public.verify_call_worker_key(p_key) then raise exception 'Worker authorization required' using errcode='42501';end if;
  perform pg_advisory_xact_lock(hashtextextended('sathchalo:calls',0));
  if exists(select 1 from sathchalo_private.media_control where id=1 and worker_lease_until>clock_timestamp()) then
    return jsonb_build_object('lease',null,'jobs','[]'::jsonb);
  end if;
  update sathchalo_private.media_control set worker_lease=lease,worker_lease_until=clock_timestamp()+interval '30 seconds' where id=1;
  perform sathchalo_private.refresh_call_states();
  -- Leave bounded provider cleanup headroom inside the five-minute hard limit.
  update public.calls set status='ended',ended_at=clock_timestamp(),end_reason='limit'
    where status='accepted' and deadline<=clock_timestamp()+interval '30 seconds';
  with due as (
    select q.call_id,q.revision,c.ended_at from sathchalo_private.call_cleanup q join public.calls c on c.id=q.call_id
    where q.completed_at is null and q.available_at<=clock_timestamp()
    order by case when q.attempts=0 then 0 else 1 end,q.available_at,q.call_id limit 2
  ), claimed as (
    update sathchalo_private.call_cleanup q set attempts=q.attempts+1,available_at=clock_timestamp()+interval '10 seconds'
    from due d where q.call_id=d.call_id returning q.call_id,q.revision
  )
  select coalesce(jsonb_agg(jsonb_build_object('callId',call_id,'room','sc-'||call_id,
    'revision',revision::text,'cleanup',true)),'[]') into jobs from claimed;
  if jsonb_array_length(jobs)<2 then
    select jobs||coalesce(jsonb_agg(jsonb_build_object('callId',q.id,'room','sc-'||q.id,
      'cleanup',false)),'[]') into jobs from (
      select id from public.calls where status='accepted'
        order by provider_checked_at nulls first,created_at,id limit (2-jsonb_array_length(jobs))
    ) q;
  end if;
  return jsonb_build_object('lease',lease,'jobs',jobs);
end;
$$;
create function public.record_call_work(p_key text,p_lease uuid,p_call_id uuid,p_revision bigint,p_present text[] default null)
returns boolean language plpgsql security definer set search_path=pg_catalog as $$
declare c public.calls%rowtype;
begin
  if not public.verify_call_worker_key(p_key) then raise exception 'Worker authorization required' using errcode='42501';end if;
  perform pg_advisory_xact_lock(hashtextextended('sathchalo:calls',0));
  if not exists(select 1 from sathchalo_private.media_control where id=1 and worker_lease=p_lease and worker_lease_until>clock_timestamp()) then return false;end if;
  select * into c from public.calls where id=p_call_id for update;
  if not found then return false;end if;
  if p_revision is not null then
    update sathchalo_private.call_cleanup set
      available_at=clock_timestamp()+interval '30 seconds',
      completed_at=case when c.ended_at+interval '12 minutes'<=clock_timestamp() then clock_timestamp() else null end
      where call_id=c.id and revision=p_revision and c.status not in('ringing','accepted');
    return found;
  end if;
  if p_present is null or cardinality(p_present)>2 or exists(select 1 from unnest(p_present) v where v is null or v not in('p0','p1'))
    or cardinality(p_present)<>(select count(distinct v) from unnest(p_present) v) then
    raise exception 'Invalid participant observation' using errcode='22023';
  end if;
  if c.status<>'accepted' then return false;end if;
  if cardinality(p_present)=2 then
    update public.calls set connected_at=coalesce(connected_at,clock_timestamp()),provider_checked_at=clock_timestamp() where id=c.id;
  elsif c.connected_at is not null or c.accepted_at<clock_timestamp()-interval '20 seconds' then
    update public.calls set status='ended',ended_at=clock_timestamp(),end_reason='ended',provider_checked_at=clock_timestamp() where id=c.id;
  else
    update public.calls set provider_checked_at=clock_timestamp() where id=c.id;
  end if;
  return true;
end;
$$;
create function public.finish_call_work(p_key text,p_lease uuid,p_success boolean)
returns boolean language plpgsql security definer set search_path=pg_catalog as $$
begin
  if not public.verify_call_worker_key(p_key) then raise exception 'Worker authorization required' using errcode='42501';end if;
  perform pg_advisory_xact_lock(hashtextextended('sathchalo:calls',0));
  update sathchalo_private.media_control set worker_lease=null,worker_lease_until=null,
    worker_last_success=case when p_success is true then clock_timestamp() else worker_last_success end
    where id=1 and worker_lease=p_lease and worker_lease_until>clock_timestamp();
  return found;
end;
$$;
-- A foreground request wakes the REAL worker; a successful provider ping alone
-- must never impersonate cleanup-worker health.
create function public.warm_call_worker()
returns void language sql security definer set search_path=pg_catalog as $$
  update sathchalo_private.media_control set wake_until=clock_timestamp()+interval '10 seconds',
    last_dispatch_at=null where id=1;
$$;
revoke all on function sathchalo_private.limit_concurrent_calls(),sathchalo_private.lock_call_admission(uuid,uuid)
  from public,anon,authenticated,service_role;
revoke all on function public.prepare_call_ticket(uuid,uuid),public.confirm_call_ticket(uuid,uuid),
  public.verify_call_worker_key(text),public.claim_call_work(text),public.record_call_work(text,uuid,uuid,bigint,text[]),
  public.finish_call_work(text,uuid,boolean),public.warm_call_worker() from public,anon,authenticated,service_role;
grant execute on function public.prepare_call_ticket(uuid,uuid),public.confirm_call_ticket(uuid,uuid),
  public.verify_call_worker_key(text),public.claim_call_work(text),public.record_call_work(text,uuid,uuid,bigint,text[]),
  public.finish_call_work(text,uuid,boolean),public.warm_call_worker() to service_role;
commit;
