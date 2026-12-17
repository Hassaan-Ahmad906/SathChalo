begin;
alter table sathchalo_private.push_control
  add column worker_url text,
  add column worker_secret_id uuid,
  add column worker_key_hash bytea,
  add column worker_key_expires_at timestamptz,
  add column worker_lease uuid,
  add column worker_lease_hash bytea,
  add column worker_lease_until timestamptz,
  add column worker_last_success timestamptz,
  add column scheduler_job_id bigint,
  add column scheduler_last_tick timestamptz,
  add column last_dispatch_at timestamptz,
  add column wake_until timestamptz,
  add column maintenance_at timestamptz,
  add column budget_month date not null default (date_trunc('month',clock_timestamp() at time zone 'UTC'))::date,
  add column dispatch_count integer not null default 0 check(dispatch_count between 0 and 2000),
  add column delivery_total integer not null default 0 check(delivery_total between 0 and 12000);
alter table sathchalo_private.notification_outbox
  add column worker_lease uuid,
  add column claimed_revision bigint;
create table sathchalo_private.push_deliveries (
  notification_id uuid not null references public.notifications(id) on delete restrict,
  revision bigint not null check(revision>0),
  device_id uuid not null references sathchalo_private.push_devices(id) on delete restrict,
  status text not null default 'pending' check(status in('pending','leased','sent','invalid','skipped','failed')),
  attempts integer not null default 0 check(attempts between 0 and 5),
  available_at timestamptz not null default clock_timestamp(),
  worker_lease uuid,
  lease_until timestamptz,
  token_hash bytea,
  primary key(notification_id,revision,device_id)
);
alter table sathchalo_private.push_deliveries enable row level security;
revoke all on sathchalo_private.push_deliveries from public,anon,authenticated,service_role;

alter table public.notifications add column call_id uuid references public.calls(id) on delete restrict;
alter table public.notifications drop constraint notifications_type_check;
alter table public.notifications add constraint notifications_type_check check(type in
  ('booking_requested','booking_confirmed','booking_rejected','booking_cancelled','booking_expired',
   'ride_cancelled','ride_started','ride_completed','message_received','incoming_call'));
alter table public.notifications add constraint notifications_call_context
  check((type='incoming_call')=(call_id is not null));

create function sathchalo_private.push_notification_eligible(p_notification uuid)
returns boolean language sql stable security definer set search_path=pg_catalog as $$
  select coalesce((select n.read_at is null and n.created_at>clock_timestamp()-interval '1 hour'
    and sathchalo_private.current_student(n.user_id)
    and p.campus_id=r.campus_id and p.university_id=r.university_id
    and (n.type<>'message_received' or sathchalo_private.chat_can_send(n.user_id,n.booking_id))
    and (n.type<>'incoming_call' or exists(select 1 from public.calls c where c.id=n.call_id
      and c.callee_id=n.user_id and c.status='ringing' and c.deadline>clock_timestamp()+interval '2 seconds'
      and sathchalo_private.call_eligible(c.booking_id)))
    from public.notifications n join public.rides r on r.id=n.ride_id join public.profiles p on p.id=n.user_id
    where n.id=p_notification),false);
$$;

create function sathchalo_private.push_call_notification()
returns trigger language plpgsql security definer set search_path=pg_catalog as $$
declare notification uuid; b public.bookings%rowtype;
begin
  if tg_op='INSERT' and new.status='ringing' then
    select * into strict b from public.bookings where id=new.booking_id;
    insert into public.notifications(user_id,type,booking_id,ride_id,status,call_id)
      values(new.callee_id,'incoming_call',b.id,b.ride_id,b.status,new.id)
      on conflict(user_id,booking_id,type) do update set call_id=excluded.call_id,read_at=null,
        created_at=clock_timestamp(),status=excluded.status returning id into notification;
    insert into sathchalo_private.notification_outbox(notification_id) values(notification)
      on conflict(notification_id) do update set revision=sathchalo_private.notification_outbox.revision+1,
        dispatched_at=null,available_at=clock_timestamp(),attempts=0;
  elsif tg_op='UPDATE' and new.status<>'ringing' then
    update public.notifications set read_at=coalesce(read_at,clock_timestamp()) where call_id=new.id and type='incoming_call';
  end if;
  return new;
end;
$$;
create trigger call_push_notification after insert or update of status on public.calls
  for each row execute function sathchalo_private.push_call_notification();

create function public.verify_push_worker_key(p_key text)
returns boolean language sql security definer set search_path=pg_catalog as $$
  select coalesce(p_key ~ '^[a-f0-9]{64}$' and (select worker_key_hash=sha256(convert_to(p_key,'UTF8'))
    and worker_key_expires_at>clock_timestamp() from sathchalo_private.push_control where id=1),false);
$$;
create function sathchalo_private.push_worker_lease(p_key text,p_lease uuid)
returns boolean language sql security definer set search_path=pg_catalog as $$
  select coalesce(p_key ~ '^[a-f0-9]{64}$' and (select worker_lease=p_lease and worker_lease_until>clock_timestamp()
    and worker_lease_hash=sha256(convert_to(p_key,'UTF8')) from sathchalo_private.push_control where id=1),false);
$$;

create function public.claim_push_work(p_key text)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare control sathchalo_private.push_control%rowtype; lease uuid:=gen_random_uuid();
  item record; devices jsonb; jobs jsonb:='[]'; added integer;
begin
  select * into strict control from sathchalo_private.push_control where id=1 for update;
  if control.budget_month<>(date_trunc('month',clock_timestamp() at time zone 'UTC'))::date then
    control.dispatch_count:=0;
    update sathchalo_private.push_control set budget_month=(date_trunc('month',clock_timestamp() at time zone 'UTC'))::date,dispatch_count=0 where id=1;
  end if;
  if not public.verify_push_worker_key(p_key) then raise exception 'Worker unavailable' using errcode='42501'; end if;
  if control.worker_lease_until>clock_timestamp() then return jsonb_build_object('lease',null,'jobs','[]'::jsonb);end if;
  -- Consume the dispatch proof. Callback authority is bound to this one lease.
  update sathchalo_private.push_control set worker_lease=lease,worker_lease_hash=worker_key_hash,
    worker_lease_until=clock_timestamp()+interval '25 seconds',worker_key_hash=null,worker_key_expires_at=null where id=1;
  if not control.enabled or control.dispatch_count>=1600 or control.delivery_total>=12000 then
    return jsonb_build_object('lease',lease,'jobs',jobs);
  end if;
  update sathchalo_private.push_deliveries set status=case when attempts>=5 then 'failed' else 'pending' end,
    available_at=clock_timestamp() where status='leased' and lease_until<=clock_timestamp();
  update sathchalo_private.notification_outbox o set dispatched_at=clock_timestamp()
    where o.dispatched_at is null and not sathchalo_private.push_notification_eligible(o.notification_id);
  for item in select o.notification_id,o.revision,n.user_id from sathchalo_private.notification_outbox o
    join public.notifications n on n.id=o.notification_id
    where o.dispatched_at is null and o.available_at<=clock_timestamp() and o.attempts<5
      and sathchalo_private.push_notification_eligible(o.notification_id)
      and exists(select 1 from sathchalo_private.push_devices d where d.user_id=n.user_id and d.enabled and d.expires_at>clock_timestamp())
    order by (n.type='incoming_call') desc,o.available_at,o.notification_id limit 2 for update of o skip locked
  loop
    if control.delivery_total>=12000 then exit;end if;
    insert into sathchalo_private.push_deliveries(notification_id,revision,device_id)
      select item.notification_id,item.revision,d.id from sathchalo_private.push_devices d
      where d.user_id=item.user_id and d.enabled and d.expires_at>clock_timestamp()
        and not exists(select 1 from sathchalo_private.push_deliveries x where x.notification_id=item.notification_id
          and x.revision=item.revision and x.device_id=d.id)
      order by d.updated_at desc,d.id limit least(2,12000-control.delivery_total) on conflict do nothing;
    get diagnostics added=row_count;
    control.delivery_total:=control.delivery_total+added;
    update sathchalo_private.push_control set delivery_total=control.delivery_total where id=1;
    update sathchalo_private.push_deliveries x set status='skipped'
      where x.notification_id=item.notification_id and x.revision=item.revision and x.status='pending'
      and not exists(select 1 from sathchalo_private.push_devices d where d.id=x.device_id and d.user_id=item.user_id
        and d.enabled and d.expires_at>clock_timestamp());
    select coalesce(jsonb_agg(q.device_id order by q.device_id),'[]') into devices from
      (select x.device_id from sathchalo_private.push_deliveries x where x.notification_id=item.notification_id
        and x.revision=item.revision and x.status='pending' and x.attempts<5 and x.available_at<=clock_timestamp() limit 2) q;
    if jsonb_array_length(devices)=0 then
      if not exists(select 1 from sathchalo_private.push_deliveries x where x.notification_id=item.notification_id
        and x.revision=item.revision and x.status in('pending','leased')) then
        update sathchalo_private.notification_outbox set dispatched_at=clock_timestamp() where notification_id=item.notification_id;
      end if;
      continue;
    end if;
    update sathchalo_private.notification_outbox set worker_lease=lease,claimed_revision=item.revision,attempts=attempts+1
      where notification_id=item.notification_id;
    jobs:=jobs||jsonb_build_array(jsonb_build_object('notificationId',item.notification_id,'revision',item.revision::text,'devices',devices));
  end loop;
  return jsonb_build_object('lease',lease,'jobs',jobs);
end;
$$;

create function public.prepare_push_delivery(p_key text,p_lease uuid,p_notification uuid,p_revision bigint,p_device uuid)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare n public.notifications%rowtype; o sathchalo_private.notification_outbox%rowtype;
  d sathchalo_private.push_devices%rowtype; x sathchalo_private.push_deliveries%rowtype; ttl integer:=60;
begin
  -- Serialize lease validation with claim/finish before taking delivery locks.
  -- A callback queued behind another transaction must recheck current authority.
  perform 1 from sathchalo_private.push_control where id=1 for update;
  if not sathchalo_private.push_worker_lease(p_key,p_lease) then raise exception 'Worker unavailable' using errcode='42501';end if;
  select * into n from public.notifications where id=p_notification for share;
  select * into o from sathchalo_private.notification_outbox where notification_id=p_notification for update;
  if n.id is null or o.worker_lease is distinct from p_lease or o.revision is distinct from p_revision
    or o.claimed_revision is distinct from p_revision then return null;end if;
  select * into x from sathchalo_private.push_deliveries where notification_id=p_notification and revision=p_revision and device_id=p_device for update;
  if x.device_id is null or x.status<>'pending' or x.attempts>=5 or x.available_at>clock_timestamp() then return null;end if;
  if not sathchalo_private.push_notification_eligible(n.id) then return null;end if;
  select * into d from sathchalo_private.push_devices where id=p_device and user_id=n.user_id and enabled and expires_at>clock_timestamp() for share;
  if not found then return null;end if;
  if n.type='incoming_call' then select least(15,floor(extract(epoch from deadline-clock_timestamp()))::integer)
    into ttl from public.calls where id=n.call_id;if ttl<2 then return null;end if;end if;
  update sathchalo_private.push_deliveries set status='leased',attempts=attempts+1,worker_lease=p_lease,
    lease_until=clock_timestamp()+interval '25 seconds',token_hash=sha256(convert_to(d.token,'UTF8'))
    where notification_id=p_notification and revision=p_revision and device_id=p_device;
  return jsonb_build_object('token',d.token,'tokenHash',encode(sha256(convert_to(d.token,'UTF8')),'hex'),
    'urgent',n.type='incoming_call','ttl',ttl);
end;
$$;

create function public.record_push_delivery(p_key text,p_lease uuid,p_notification uuid,p_revision bigint,p_device uuid,p_token_hash text,p_outcome text)
returns boolean language plpgsql security definer set search_path=pg_catalog as $$
declare n public.notifications%rowtype; o sathchalo_private.notification_outbox%rowtype; x sathchalo_private.push_deliveries%rowtype;
begin
  perform 1 from sathchalo_private.push_control where id=1 for update;
  if not sathchalo_private.push_worker_lease(p_key,p_lease) then raise exception 'Worker unavailable' using errcode='42501';end if;
  if p_outcome not in('sent','retry','unregistered','skip') or p_outcome is null then raise exception 'Check delivery result' using errcode='22023';end if;
  select * into n from public.notifications where id=p_notification for share;
  select * into o from sathchalo_private.notification_outbox where notification_id=p_notification for update;
  if n.id is null or o.worker_lease is distinct from p_lease or o.revision is distinct from p_revision
    or o.claimed_revision is distinct from p_revision then return false;end if;
  select * into x from sathchalo_private.push_deliveries where notification_id=p_notification and revision=p_revision and device_id=p_device for update;
  if x.device_id is null or x.status not in('pending','leased') then return false;end if;
  if p_outcome='skip' and x.status<>'pending' then return false;end if;
  if p_outcome<>'skip' and (x.status<>'leased' or x.worker_lease is distinct from p_lease
    or p_token_hash is null or p_token_hash !~ '^[a-f0-9]{64}$' or x.token_hash<>decode(p_token_hash,'hex')) then return false;end if;
  if p_outcome='unregistered' then
    update sathchalo_private.push_devices set enabled=false,token=null where id=p_device and user_id=n.user_id
      and token is not null and sha256(convert_to(token,'UTF8'))=x.token_hash;
  end if;
  update sathchalo_private.push_deliveries set status=case p_outcome when 'sent' then 'sent' when 'unregistered' then 'invalid'
      when 'skip' then 'skipped' else case when attempts>=5 then 'failed' else 'pending' end end,
    available_at=clock_timestamp()+make_interval(secs=>least(300,5*power(2,greatest(0,attempts-1))::integer))
    where notification_id=p_notification and revision=p_revision and device_id=p_device;
  if not exists(select 1 from sathchalo_private.push_deliveries where notification_id=p_notification and revision=p_revision and status in('pending','leased')) then
    update sathchalo_private.notification_outbox set dispatched_at=clock_timestamp() where notification_id=p_notification and revision=p_revision;
  else
    update sathchalo_private.notification_outbox set available_at=(select min(available_at) from sathchalo_private.push_deliveries
      where notification_id=p_notification and revision=p_revision and status='pending')
      where notification_id=p_notification and revision=p_revision and not exists(select 1 from sathchalo_private.push_deliveries
        where notification_id=p_notification and revision=p_revision and status='leased');
  end if;
  return true;
end;
$$;

create function public.finish_push_work(p_key text,p_lease uuid,p_success boolean)
returns boolean language plpgsql security definer set search_path=pg_catalog as $$
begin
  perform 1 from sathchalo_private.push_control where id=1 for update;
  if not sathchalo_private.push_worker_lease(p_key,p_lease) then return false;end if;
  if not p_success then
    update sathchalo_private.push_deliveries set status=case when attempts>=5 then 'failed' else 'pending' end,
      available_at=clock_timestamp()+interval '5 seconds' where status='leased' and worker_lease=p_lease;
    update sathchalo_private.notification_outbox set available_at=clock_timestamp()+interval '5 seconds'
      where worker_lease=p_lease and revision=claimed_revision and dispatched_at is null;
  end if;
  update sathchalo_private.push_control set worker_lease=null,worker_lease_hash=null,worker_lease_until=null,
    worker_last_success=case when p_success then clock_timestamp() else worker_last_success end,
    wake_until=case when p_success then null else wake_until end where id=1;
  return true;
end;
$$;

create or replace function public.get_push_setup(p_installation uuid default null)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare actor uuid:=auth.uid(); fingerprint bytea; available boolean;
begin
  if actor is null then raise exception 'Sign in to manage notifications' using errcode='42501';end if;
  if p_installation is not null then fingerprint:=sathchalo_private.push_installation_hash(p_installation);end if;
  select enabled and sathchalo_private.current_student(actor) and delivery_total<12000
    and (budget_month<>(date_trunc('month',clock_timestamp() at time zone 'UTC'))::date or dispatch_count<1600)
    into available from sathchalo_private.push_control where id=1;
  return jsonb_build_object('available',coalesce(available,false),'registered',coalesce(available,false) and exists(
    select 1 from sathchalo_private.push_devices where installation_hash=fingerprint and user_id=actor and enabled and expires_at>clock_timestamp()));
end;
$$;
revoke all on function sathchalo_private.push_notification_eligible(uuid),sathchalo_private.push_call_notification(),
  sathchalo_private.push_worker_lease(text,uuid) from public,anon,authenticated,service_role;
revoke all on function public.verify_push_worker_key(text),public.claim_push_work(text),
  public.prepare_push_delivery(text,uuid,uuid,bigint,uuid),public.record_push_delivery(text,uuid,uuid,bigint,uuid,text,text),
  public.finish_push_work(text,uuid,boolean) from public,anon,authenticated,service_role;
grant execute on function public.verify_push_worker_key(text),public.claim_push_work(text),
  public.prepare_push_delivery(text,uuid,uuid,bigint,uuid),public.record_push_delivery(text,uuid,uuid,bigint,uuid,text,text),
  public.finish_push_work(text,uuid,boolean) to service_role;
commit;
