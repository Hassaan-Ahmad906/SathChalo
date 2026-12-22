begin;
create table public.calls (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete restrict,
  caller_id uuid not null references public.profiles(id) on delete restrict,
  callee_id uuid not null references public.profiles(id) on delete restrict,
  kind text not null check(kind in ('voice','video')),
  status text not null check(status in ('ringing','accepted','declined','cancelled','missed','ended','revoked')),
  created_at timestamptz not null,
  deadline timestamptz not null,
  accepted_at timestamptz,
  ended_at timestamptz,
  end_reason text check(end_reason in ('declined','cancelled','timeout','limit','ended','eligibility','unavailable')),
  check(caller_id<>callee_id),
  check(isfinite(created_at) and isfinite(deadline) and deadline>created_at),
  check(accepted_at is null or (isfinite(accepted_at) and accepted_at>=created_at)),
  check(ended_at is null or (isfinite(ended_at) and ended_at>=created_at)),
  check((status in ('ringing','accepted'))=(ended_at is null)),
  check((status in ('ringing','accepted'))=(end_reason is null)),
  check(status<>'ringing' or (accepted_at is null and deadline<=created_at+interval '20 seconds')),
  check(status<>'accepted' or (accepted_at is not null and deadline<=accepted_at+interval '5 minutes'))
);
create index calls_caller_time on public.calls(caller_id,created_at desc,id);
create index calls_callee_time on public.calls(callee_id,created_at desc,id);
create index calls_active on public.calls(deadline) where status in ('ringing','accepted');
create table sathchalo_private.call_operations (
  actor_id uuid not null references public.profiles(id) on delete restrict,
  operation_id uuid not null,
  action text not null check(action in ('request','respond','end')),
  target_id uuid not null,
  payload jsonb not null,
  call_id uuid not null references public.calls(id) on delete restrict,
  primary key(actor_id,operation_id)
);
create table sathchalo_private.media_control (
  id integer primary key check(id=1),
  enabled boolean not null default false,
  worker_last_success timestamptz,
  budget_month date not null,
  invitations integer not null default 0 check(invitations between 0 and 60)
);
insert into sathchalo_private.media_control(id,budget_month)
values(1,date_trunc('month',clock_timestamp() at time zone 'UTC')::date);
create table sathchalo_private.call_cleanup (
  call_id uuid primary key references public.calls(id) on delete restrict,
  revision bigint not null default 1,
  attempts integer not null default 0 check(attempts>=0),
  available_at timestamptz not null default clock_timestamp(),
  completed_at timestamptz
);
alter table public.calls enable row level security;
alter table sathchalo_private.call_operations enable row level security;
alter table sathchalo_private.media_control enable row level security;
alter table sathchalo_private.call_cleanup enable row level security;
revoke all on public.calls,sathchalo_private.call_operations,sathchalo_private.media_control,sathchalo_private.call_cleanup
  from public,anon,authenticated,service_role;

create function sathchalo_private.call_worker_ready()
returns boolean language sql security definer set search_path=pg_catalog as $$
  select coalesce((select enabled and worker_last_success between clock_timestamp()-interval '15 seconds' and clock_timestamp()+interval '1 second'
    from sathchalo_private.media_control where id=1),false);
$$;
create function sathchalo_private.call_eligible(p_booking uuid)
returns boolean language sql security definer set search_path=pg_catalog as $$
  select coalesce((select sathchalo_private.chat_can_send(b.driver_id,b.id) and sathchalo_private.chat_can_send(b.passenger_id,b.id)
    from public.bookings b where b.id=p_booking),false);
$$;
create function sathchalo_private.call_dto(p_actor uuid,p_call uuid)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare c public.calls%rowtype; other uuid; display_name text:='Student';
begin
  select * into c from public.calls where id=p_call;
  if not found or p_actor is null or p_actor not in (c.caller_id,c.callee_id) then
    raise exception 'This call is unavailable' using errcode='42501'; end if;
  other:=case when p_actor=c.caller_id then c.callee_id else c.caller_id end;
  if sathchalo_private.current_student(p_actor) then
    select coalesce(p.full_name,'Student') into display_name from public.profiles p
    join public.profiles me on me.id=p_actor and me.campus_id=p.campus_id and me.university_id=p.university_id
    join public.bookings b on b.id=c.booking_id join public.rides r on r.id=b.ride_id and r.campus_id=me.campus_id and r.university_id=me.university_id
    where p.id=other and sathchalo_private.current_student(p.id);
  end if;
  return jsonb_build_object('callId',c.id,'bookingId',c.booking_id,'kind',c.kind,'status',c.status,
    'incoming',p_actor=c.callee_id,'displayName',coalesce(display_name,'Student'),
    'createdAt',c.created_at,'deadline',c.deadline,'acceptedAt',c.accepted_at,'endedAt',c.ended_at,'endReason',c.end_reason);
end;
$$;
create function sathchalo_private.call_changed()
returns trigger language plpgsql security definer set search_path=pg_catalog as $$
begin
  if new.status not in ('ringing','accepted') then
    insert into sathchalo_private.call_cleanup(call_id) values(new.id) on conflict(call_id)
      do update set revision=sathchalo_private.call_cleanup.revision+1,available_at=clock_timestamp(),completed_at=null;
  end if;
  perform sathchalo_private.chat_hint(new.caller_id);perform sathchalo_private.chat_hint(new.callee_id);
  return new;
end;
$$;
create trigger call_inserted after insert on public.calls for each row execute function sathchalo_private.call_changed();
create trigger call_status_changed after update of status on public.calls for each row when(old.status is distinct from new.status)
  execute function sathchalo_private.call_changed();
create function sathchalo_private.refresh_call_states()
returns void language plpgsql security definer set search_path=pg_catalog as $$
begin
  -- Call writers acquire existing metadata/ride/booking locks FIRST. Revocation
  -- triggers already hold their source-row lock. No profile lock follows this
  -- pilot-wide mutex, so suspension/block and admission share a safe order.
  perform pg_advisory_xact_lock(hashtextextended('sathchalo:calls',0));
  update public.calls c set
    status=case when c.deadline<=clock_timestamp() then case when c.status='ringing' then 'missed' else 'ended' end else 'revoked' end,
    ended_at=clock_timestamp(),
    end_reason=case when c.deadline<=clock_timestamp() then case when c.status='ringing' then 'timeout' else 'limit' end
      when not sathchalo_private.call_worker_ready() then 'unavailable' else 'eligibility' end
    where c.status in ('ringing','accepted') and (c.deadline<=clock_timestamp()
      or not sathchalo_private.call_eligible(c.booking_id) or not sathchalo_private.call_worker_ready());
end;
$$;
create function sathchalo_private.call_source_changed()
returns trigger language plpgsql security definer set search_path=pg_catalog as $$
begin perform sathchalo_private.refresh_call_states();return null;end;
$$;
create trigger calls_profile_revoked after update of verification_status,verification_valid_until,university_id,campus_id on public.profiles
  for each statement execute function sathchalo_private.call_source_changed();
create trigger calls_booking_changed after update of status on public.bookings
  for each statement execute function sathchalo_private.call_source_changed();
create trigger calls_trip_changed after update of status on public.rides
  for each statement execute function sathchalo_private.call_source_changed();
create trigger calls_block_changed after insert or delete on public.user_blocks
  for each statement execute function sathchalo_private.call_source_changed();
create trigger calls_licence_changed after update of status,expires_on,approved_vehicle_types on public.driver_credentials
  for each statement execute function sathchalo_private.call_source_changed();
create trigger calls_vehicle_changed after update of status,passenger_capacity on public.vehicles
  for each statement execute function sathchalo_private.call_source_changed();
create trigger calls_campus_changed after update of is_active on public.campuses
  for each statement execute function sathchalo_private.call_source_changed();
create trigger calls_university_changed after update of is_active on public.universities
  for each statement execute function sathchalo_private.call_source_changed();

create function sathchalo_private.call_receipt(p_actor uuid,p_operation uuid,p_action text,p_target uuid,p_payload jsonb)
returns uuid language plpgsql security definer set search_path=pg_catalog as $$
declare r sathchalo_private.call_operations%rowtype;
begin
  if p_operation is null then raise exception 'A call operation ID is required' using errcode='22023'; end if;
  select * into r from sathchalo_private.call_operations where actor_id=p_actor and operation_id=p_operation;
  if not found then return null;end if;
  if r.action<>p_action or r.target_id<>p_target or r.payload<>p_payload then
    raise exception 'Call action conflicts with an earlier request' using errcode='23505';end if;
  return r.call_id;
end;
$$;
create function public.get_call_availability(p_booking_id uuid)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
begin
  perform sathchalo_private.lock_chat_reader(auth.uid());
  perform sathchalo_private.chat_context(auth.uid(),p_booking_id);
  return jsonb_build_object('available',sathchalo_private.call_worker_ready() and sathchalo_private.call_eligible(p_booking_id));
end;
$$;
create function public.request_call(p_booking_id uuid,p_operation_id uuid,p_kind text)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare actor uuid:=auth.uid(); b public.bookings%rowtype; previous uuid; call_id uuid; stamp timestamptz:=clock_timestamp(); total integer;
begin
  select * into b from public.bookings where id=p_booking_id;
  if actor is null or not found or actor not in (b.driver_id,b.passenger_id) then
    raise exception 'This call is unavailable' using errcode='42501';end if;
  if p_kind is null or p_kind not in ('voice','video') then raise exception 'Check call type' using errcode='22023';end if;
  perform sathchalo_private.lock_booking_ride(b.ride_id,b.passenger_id,true);
  perform 1 from public.bookings where id=b.id for update;
  perform sathchalo_private.lock_chat_reader(actor);
  perform sathchalo_private.refresh_call_states();
  previous:=sathchalo_private.call_receipt(actor,p_operation_id,'request',b.id,jsonb_build_object('kind',p_kind));
  if previous is not null then return sathchalo_private.call_dto(actor,previous)||jsonb_build_object('operationId',p_operation_id);end if;
  if not sathchalo_private.call_eligible(b.id) then raise exception 'Calling is unavailable for this booking' using errcode='42501';end if;
  if not sathchalo_private.call_worker_ready() then raise exception 'Calling is temporarily unavailable' using errcode='55000';end if;
  if exists(select 1 from public.calls c where c.status in ('ringing','accepted') and
    (c.caller_id in (b.driver_id,b.passenger_id) or c.callee_id in (b.driver_id,b.passenger_id))) then
    raise exception 'A participant already has a call' using errcode='55000';end if;
  if (select count(*) from public.calls where caller_id=actor and created_at>clock_timestamp()-interval '1 minute')>=3 then
    raise exception 'Wait before calling again' using errcode='54000';end if;
  update sathchalo_private.media_control set budget_month=date_trunc('month',clock_timestamp() at time zone 'UTC')::date,invitations=0
    where id=1 and budget_month<>date_trunc('month',clock_timestamp() at time zone 'UTC')::date;
  select invitations into total from sathchalo_private.media_control where id=1 for update;
  if total>=60 or (select count(*) from public.calls)>=1000 then raise exception 'Academic call allowance reached' using errcode='54000';end if;
  stamp:=clock_timestamp();
  insert into public.calls(booking_id,caller_id,callee_id,kind,status,created_at,deadline)
    values(b.id,actor,case when actor=b.driver_id then b.passenger_id else b.driver_id end,p_kind,'ringing',stamp,stamp+interval '20 seconds') returning id into call_id;
  insert into sathchalo_private.call_operations values(actor,p_operation_id,'request',b.id,jsonb_build_object('kind',p_kind),call_id);
  update sathchalo_private.media_control set invitations=invitations+1 where id=1;
  return sathchalo_private.call_dto(actor,call_id)||jsonb_build_object('operationId',p_operation_id);
end;
$$;
create function public.respond_to_call(p_call_id uuid,p_operation_id uuid,p_accept boolean)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare actor uuid:=auth.uid(); c public.calls%rowtype; b public.bookings%rowtype; previous uuid; stamp timestamptz:=clock_timestamp();
begin
  select * into c from public.calls where id=p_call_id;
  if actor is null or not found or actor<>c.callee_id then raise exception 'This call is unavailable' using errcode='42501';end if;
  if p_accept is null then raise exception 'Choose accept or decline' using errcode='22023';end if;
  select * into strict b from public.bookings where id=c.booking_id;
  perform sathchalo_private.lock_booking_ride(b.ride_id,b.passenger_id,p_accept);
  perform 1 from public.bookings where id=b.id for update;
  perform sathchalo_private.refresh_call_states();
  previous:=sathchalo_private.call_receipt(actor,p_operation_id,'respond',c.id,jsonb_build_object('accept',p_accept));
  if previous is not null then return sathchalo_private.call_dto(actor,previous)||jsonb_build_object('operationId',p_operation_id);end if;
  select * into strict c from public.calls where id=c.id for update;
  if c.status<>'ringing' then raise exception 'This call has changed' using errcode='55000';end if;
  if p_accept and (not sathchalo_private.call_eligible(b.id) or not sathchalo_private.call_worker_ready()) then
    raise exception 'Calling is unavailable for this booking' using errcode='42501';end if;
  stamp:=clock_timestamp();
  update public.calls set status=case when p_accept then 'accepted' else 'declined' end,
    accepted_at=case when p_accept then stamp else null end,
    deadline=case when p_accept then stamp+interval '5 minutes' else deadline end,
    ended_at=case when p_accept then null else stamp end,end_reason=case when p_accept then null else 'declined' end where id=c.id;
  insert into sathchalo_private.call_operations values(actor,p_operation_id,'respond',c.id,jsonb_build_object('accept',p_accept),c.id);
  return sathchalo_private.call_dto(actor,c.id)||jsonb_build_object('operationId',p_operation_id);
end;
$$;
create function public.end_call(p_call_id uuid,p_operation_id uuid)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare actor uuid:=auth.uid(); c public.calls%rowtype; b public.bookings%rowtype; previous uuid;
begin
  select * into c from public.calls where id=p_call_id;
  if actor is null or not found or actor not in (c.caller_id,c.callee_id) then raise exception 'This call is unavailable' using errcode='42501';end if;
  select * into strict b from public.bookings where id=c.booking_id;
  perform sathchalo_private.lock_booking_ride(b.ride_id,b.passenger_id,false);
  perform 1 from public.bookings where id=b.id for update;
  perform sathchalo_private.refresh_call_states();
  previous:=sathchalo_private.call_receipt(actor,p_operation_id,'end',c.id,'{}');
  if previous is not null then return sathchalo_private.call_dto(actor,previous)||jsonb_build_object('operationId',p_operation_id);end if;
  update public.calls set status=case when status='ringing' then 'cancelled' else 'ended' end,ended_at=clock_timestamp(),
    end_reason=case when status='ringing' then 'cancelled' else 'ended' end where id=c.id and status in ('ringing','accepted');
  insert into sathchalo_private.call_operations values(actor,p_operation_id,'end',c.id,'{}',c.id);
  return sathchalo_private.call_dto(actor,c.id)||jsonb_build_object('operationId',p_operation_id);
end;
$$;
create function public.resolve_call_operation(p_operation_id uuid)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare actor uuid:=auth.uid(); c public.calls%rowtype;
begin
  perform sathchalo_private.lock_chat_reader(actor);
  if p_operation_id is null then raise exception 'A call operation ID is required' using errcode='22023';end if;
  perform sathchalo_private.refresh_call_states();
  select calls.* into c from sathchalo_private.call_operations o join public.calls calls on calls.id=o.call_id
    where o.actor_id=actor and o.operation_id=p_operation_id;
  if not found then return null;end if;
  perform sathchalo_private.chat_context(actor,c.booking_id);
  return sathchalo_private.call_dto(actor,c.id)||jsonb_build_object('operationId',p_operation_id);
end;
$$;
create function public.list_my_calls(p_active_only boolean default true,p_limit integer default 25)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare result jsonb; actor uuid:=auth.uid();
begin
  perform sathchalo_private.lock_chat_reader(actor);
  if p_active_only is null or p_limit is null or p_limit not between 1 and 25 then raise exception 'Check call list' using errcode='22023';end if;
  perform sathchalo_private.refresh_call_states();
  select coalesce(jsonb_agg(sathchalo_private.call_dto(actor,q.id) order by q.created_at desc,q.id),'[]') into result
    from (select c.id,c.created_at from public.calls c join public.bookings b on b.id=c.booking_id join public.rides r on r.id=b.ride_id
      join public.profiles p on p.id=actor and p.campus_id=r.campus_id and p.university_id=r.university_id
      where actor in (c.caller_id,c.callee_id) and (not p_active_only or c.status in ('ringing','accepted'))
      order by c.created_at desc,c.id limit p_limit) q;
  return result;
end;
$$;
revoke all on function sathchalo_private.call_worker_ready(),sathchalo_private.call_eligible(uuid),sathchalo_private.call_dto(uuid,uuid),
  sathchalo_private.call_changed(),sathchalo_private.refresh_call_states(),sathchalo_private.call_source_changed(),
  sathchalo_private.call_receipt(uuid,uuid,text,uuid,jsonb) from public,anon,authenticated,service_role;
revoke all on function public.get_call_availability(uuid),public.request_call(uuid,uuid,text),public.respond_to_call(uuid,uuid,boolean),
  public.end_call(uuid,uuid),public.list_my_calls(boolean,integer),public.resolve_call_operation(uuid) from public,anon,authenticated,service_role;
grant execute on function public.get_call_availability(uuid),public.request_call(uuid,uuid,text),public.respond_to_call(uuid,uuid,boolean),
  public.end_call(uuid,uuid),public.list_my_calls(boolean,integer),public.resolve_call_operation(uuid) to authenticated;
commit;
