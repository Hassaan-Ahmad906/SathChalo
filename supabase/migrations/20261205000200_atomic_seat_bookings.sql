begin;
alter table public.rides add constraint rides_id_driver_key unique(id,driver_id);
create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  ride_id uuid not null,
  driver_id uuid not null,
  passenger_id uuid not null references public.profiles(id) on delete restrict,
  pickup_id uuid not null,
  agreed_contribution numeric(10,2) not null check(agreed_contribution>=0),
  status text not null default 'pending' check(status in ('pending','confirmed','rejected','cancelled','expired','completed','no_show')),
  created_at timestamptz not null default clock_timestamp(),
  updated_at timestamptz not null default clock_timestamp(),
  foreign key(ride_id,driver_id) references public.rides(id,driver_id) on delete restrict,
  foreign key(ride_id,pickup_id) references public.pickup_points(ride_id,id) on delete restrict,
  check(passenger_id<>driver_id)
);
create unique index bookings_one_active_passenger on public.bookings(ride_id,passenger_id) where status in ('pending','confirmed');
create index bookings_driver_status on public.bookings(driver_id,status,created_at,id);
create index bookings_passenger_history on public.bookings(passenger_id,created_at desc,id);
create table sathchalo_private.booking_operations (
  actor_id uuid not null references public.profiles(id) on delete restrict,
  operation_id uuid not null,
  action text not null check(action in ('request','accept','reject','cancel')),
  target_id uuid not null,
  payload jsonb not null,
  booking_id uuid not null references public.bookings(id) on delete restrict,
  created_at timestamptz not null default clock_timestamp(),
  primary key(actor_id,operation_id)
);
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete restrict,
  type text not null check(type in ('booking_requested','booking_confirmed','booking_rejected','booking_cancelled')),
  booking_id uuid not null references public.bookings(id) on delete restrict,
  ride_id uuid not null references public.rides(id) on delete restrict,
  status text not null check(status in ('pending','confirmed','rejected','cancelled')),
  created_at timestamptz not null default clock_timestamp(),
  read_at timestamptz,
  unique(user_id,booking_id,status)
);
create index notifications_recipient_time on public.notifications(user_id,created_at desc,id);
create table sathchalo_private.notification_outbox (
  notification_id uuid primary key references public.notifications(id) on delete restrict,
  attempts integer not null default 0 check(attempts>=0),
  available_at timestamptz not null default clock_timestamp(),
  dispatched_at timestamptz
);
alter table public.bookings enable row level security;
alter table public.notifications enable row level security;
alter table sathchalo_private.booking_operations enable row level security;
alter table sathchalo_private.notification_outbox enable row level security;
revoke all on public.bookings,public.notifications,sathchalo_private.booking_operations,sathchalo_private.notification_outbox
  from public,anon,authenticated,service_role;
grant select(id,type,booking_id,ride_id,status,created_at,read_at) on public.notifications to authenticated;
create policy notifications_read_own on public.notifications for select to authenticated using(user_id=(select auth.uid()));

-- Existing metadata/review locks come first. All booking writers lock the ride
-- before a booking. Shared profile locks do not upgrade and use UUID ordering.
create function sathchalo_private.lock_booking_ride(p_ride_id uuid,p_passenger_id uuid,p_require_eligibility boolean)
returns public.rides language plpgsql security definer set search_path=pg_catalog as $$
declare original public.rides%rowtype; locked public.rides%rowtype;
begin
  select * into original from public.rides where id=p_ride_id;
  if not found then raise exception 'This ride is unavailable' using errcode='42501'; end if;
  perform 1 from public.profiles where id=any(array[original.driver_id,p_passenger_id]) order by id for share;
  perform 1 from public.campuses c join public.universities u on u.id=c.university_id
    where c.id=original.campus_id and c.university_id=original.university_id for share of c,u;
  perform 1 from public.driver_credentials where user_id=original.driver_id for share;
  perform 1 from public.vehicles where id=original.vehicle_id for share;
  select * into locked from public.rides where id=p_ride_id for update;
  if not found or locked.driver_id<>original.driver_id or locked.vehicle_id<>original.vehicle_id
    or locked.campus_id<>original.campus_id or locked.university_id<>original.university_id then
    raise exception 'This ride is unavailable' using errcode='42501'; end if;
  if p_require_eligibility then
    if p_passenger_id=locked.driver_id or not sathchalo_private.current_student(p_passenger_id)
      or not sathchalo_private.driver_is_eligible(locked.driver_id,locked.vehicle_id)
      or not exists(select 1 from public.profiles p where p.id=p_passenger_id
        and p.campus_id=locked.campus_id and p.university_id=locked.university_id and p.verification_valid_until>locked.departure_at)
      or not exists(select 1 from public.profiles p join public.driver_credentials d on d.user_id=p.id
        join public.vehicles v on v.id=locked.vehicle_id where p.id=locked.driver_id
        and p.campus_id=locked.campus_id and p.university_id=locked.university_id and p.verification_valid_until>locked.departure_at
        and d.expires_on>=(locked.departure_at at time zone 'Asia/Karachi')::date and locked.seats_total<=v.passenger_capacity) then
      raise exception 'Current matching student, driver and vehicle approval is required' using errcode='42501'; end if;
  end if;
  return locked;
end;
$$;

create function sathchalo_private.booking_receipt(p_actor uuid,p_operation uuid,p_action text,p_target uuid,p_payload jsonb)
returns uuid language plpgsql security definer set search_path=pg_catalog as $$
declare receipt sathchalo_private.booking_operations%rowtype;
begin
  if p_operation is null then raise exception 'A booking operation ID is required' using errcode='22023'; end if;
  select * into receipt from sathchalo_private.booking_operations where actor_id=p_actor and operation_id=p_operation;
  if not found then return null; end if;
  if receipt.action<>p_action or receipt.target_id<>p_target or receipt.payload<>p_payload then
    raise exception 'Booking operation conflicts with a previous request' using errcode='23505'; end if;
  return receipt.booking_id;
end;
$$;

-- Returns the CURRENT status, including after later cancellation; an old receipt
-- cannot resurrect a booking or misrepresent it as currently confirmed.
create function sathchalo_private.booking_result(p_operation uuid,p_booking uuid)
returns jsonb language sql security definer set search_path=pg_catalog as $$
  select jsonb_build_object('operationId',p_operation,'bookingId',b.id,'rideId',b.ride_id,'status',b.status)
    from public.bookings b where b.id=p_booking;
$$;

create function sathchalo_private.enqueue_booking_notification(p_booking uuid,p_type text)
returns void language plpgsql security definer set search_path=pg_catalog as $$
declare booking public.bookings%rowtype; recipient uuid; notification uuid;
begin
  select * into strict booking from public.bookings where id=p_booking;
  for recipient in select distinct value from unnest(case when p_type='booking_requested'
    then array[booking.driver_id] else array[booking.driver_id,booking.passenger_id] end) value loop
    notification:=null;
    insert into public.notifications(user_id,type,booking_id,ride_id,status)
      values(recipient,p_type,booking.id,booking.ride_id,booking.status)
      on conflict(user_id,booking_id,status) do nothing returning id into notification;
    if notification is not null then
      insert into sathchalo_private.notification_outbox(notification_id) values(notification);
    end if;
  end loop;
end;
$$;

create function public.request_booking(p_operation_id uuid,p_ride_id uuid,p_pickup_id uuid)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare actor uuid:=auth.uid(); ride public.rides%rowtype; prior uuid; booking uuid; payload jsonb;
begin
  if actor is null then raise exception 'Sign in to request a seat' using errcode='42501'; end if;
  ride:=sathchalo_private.lock_booking_ride(p_ride_id,actor,true);
  if p_pickup_id is null or not exists(select 1 from public.pickup_points where ride_id=ride.id and id=p_pickup_id) then
    raise exception 'Choose a public meeting point from this ride' using errcode='22023'; end if;
  payload:=jsonb_build_object('pickupId',p_pickup_id);
  prior:=sathchalo_private.booking_receipt(actor,p_operation_id,'request',ride.id,payload);
  if prior is not null then return sathchalo_private.booking_result(p_operation_id,prior); end if;
  if ride.status<>'open' or ride.departure_at<=clock_timestamp() then
    raise exception 'This ride is no longer accepting requests' using errcode='55000'; end if;
  if ride.seats_remaining=0 then raise exception 'Ride full' using errcode='P0001'; end if;
  insert into public.bookings(ride_id,driver_id,passenger_id,pickup_id,agreed_contribution)
    values(ride.id,ride.driver_id,actor,p_pickup_id,ride.contribution) returning id into booking;
  insert into sathchalo_private.booking_operations(actor_id,operation_id,action,target_id,payload,booking_id)
    values(actor,p_operation_id,'request',ride.id,payload,booking);
  insert into public.audit_logs(actor_id,action,target_type,target_id,reason)
    values(actor,'booking.requested','booking',booking,'verified_public_pickup');
  perform sathchalo_private.enqueue_booking_notification(booking,'booking_requested');
  return sathchalo_private.booking_result(p_operation_id,booking);
end;
$$;

create function sathchalo_private.change_booking(p_operation_id uuid,p_booking_id uuid,p_action text)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare actor uuid:=auth.uid(); initial public.bookings%rowtype; booking public.bookings%rowtype;
  ride public.rides%rowtype; prior uuid; changed boolean:=true;
begin
  if actor is null or p_action is null or p_action not in ('accept','reject','cancel') then
    raise exception 'This booking is unavailable' using errcode='42501'; end if;
  select * into initial from public.bookings where id=p_booking_id;
  if not found or (p_action in ('accept','reject') and actor<>initial.driver_id)
    or (p_action='cancel' and actor not in (initial.driver_id,initial.passenger_id)) then
    raise exception 'This booking is unavailable' using errcode='42501'; end if;
  ride:=sathchalo_private.lock_booking_ride(initial.ride_id,initial.passenger_id,p_action='accept');
  select * into strict booking from public.bookings where id=p_booking_id for update;
  prior:=sathchalo_private.booking_receipt(actor,p_operation_id,p_action,booking.id,'{}');
  if prior is not null then return sathchalo_private.booking_result(p_operation_id,prior); end if;
  if p_action='accept' then
    if ride.status<>'open' or ride.departure_at<=clock_timestamp() or booking.status<>'pending' then
      raise exception 'This booking cannot be accepted' using errcode='55000'; end if;
    if ride.seats_remaining=0 then raise exception 'Ride full' using errcode='P0001'; end if;
    update public.rides set seats_remaining=seats_remaining-1 where id=ride.id;
    update public.bookings set status='confirmed',updated_at=clock_timestamp() where id=booking.id;
  elsif p_action='reject' then
    if ride.status<>'open' or booking.status<>'pending' then
      raise exception 'Only pending requests may be rejected' using errcode='55000'; end if;
    update public.bookings set status='rejected',updated_at=clock_timestamp() where id=booking.id;
  else
    if booking.status='cancelled' then changed:=false;
    elsif ride.status<>'open' or booking.status not in ('pending','confirmed')
      or (booking.status='confirmed' and ride.departure_at<=clock_timestamp()) then
      raise exception 'This booking cannot be cancelled here' using errcode='55000';
    else
      if booking.status='confirmed' then
        update public.rides set seats_remaining=seats_remaining+1 where id=ride.id;
      end if;
      update public.bookings set status='cancelled',updated_at=clock_timestamp() where id=booking.id;
    end if;
  end if;
  insert into sathchalo_private.booking_operations(actor_id,operation_id,action,target_id,payload,booking_id)
    values(actor,p_operation_id,p_action,booking.id,'{}',booking.id);
  if changed then
    insert into public.audit_logs(actor_id,action,target_type,target_id,reason)
      values(actor,case p_action when 'accept' then 'booking.confirmed' when 'reject' then 'booking.rejected' else 'booking.cancelled' end,
        'booking',booking.id,'authorized_participant_action');
    perform sathchalo_private.enqueue_booking_notification(booking.id,case p_action when 'accept' then 'booking_confirmed'
      when 'reject' then 'booking_rejected' else 'booking_cancelled' end);
  end if;
  return sathchalo_private.booking_result(p_operation_id,booking.id);
end;
$$;

create function public.accept_booking(p_operation_id uuid,p_booking_id uuid)
returns jsonb language sql security definer set search_path=pg_catalog as $$
  select sathchalo_private.change_booking(p_operation_id,p_booking_id,'accept');
$$;
create function public.reject_booking(p_operation_id uuid,p_booking_id uuid)
returns jsonb language sql security definer set search_path=pg_catalog as $$
  select sathchalo_private.change_booking(p_operation_id,p_booking_id,'reject');
$$;
create function public.cancel_booking(p_operation_id uuid,p_booking_id uuid)
returns jsonb language sql security definer set search_path=pg_catalog as $$
  select sathchalo_private.change_booking(p_operation_id,p_booking_id,'cancel');
$$;
revoke all on function sathchalo_private.lock_booking_ride(uuid,uuid,boolean),sathchalo_private.booking_receipt(uuid,uuid,text,uuid,jsonb),
  sathchalo_private.booking_result(uuid,uuid),sathchalo_private.enqueue_booking_notification(uuid,text),sathchalo_private.change_booking(uuid,uuid,text)
  from public,anon,authenticated,service_role;
revoke all on function public.request_booking(uuid,uuid,uuid),public.accept_booking(uuid,uuid),public.reject_booking(uuid,uuid),public.cancel_booking(uuid,uuid)
  from public,anon,authenticated,service_role;
grant execute on function public.request_booking(uuid,uuid,uuid),public.accept_booking(uuid,uuid),public.reject_booking(uuid,uuid),public.cancel_booking(uuid,uuid)
  to authenticated;
commit;
