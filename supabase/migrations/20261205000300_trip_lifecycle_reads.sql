begin;
alter table public.rides add column started_at timestamptz,add column completed_at timestamptz;
alter table public.rides add constraint rides_trip_times check(
  (started_at is null or isfinite(started_at)) and (completed_at is null or isfinite(completed_at))
  and (status<>'in_progress' or (started_at is not null and completed_at is null))
  and (status<>'completed' or (started_at is not null and completed_at is not null and completed_at>=started_at))
  and (status not in ('open','cancelled','expired') or started_at is null)
  and (completed_at is null or (status='completed' and started_at is not null)));
alter table public.notifications drop constraint notifications_type_check,drop constraint notifications_status_check,
  drop constraint notifications_user_id_booking_id_status_key;
alter table public.notifications add constraint notifications_type_check check(type in
  ('booking_requested','booking_confirmed','booking_rejected','booking_cancelled','booking_expired','ride_cancelled','ride_started','ride_completed')),
  add constraint notifications_status_check check(status in ('pending','confirmed','rejected','cancelled','expired','completed')),
  add constraint notifications_recipient_event_key unique(user_id,booking_id,type);
create or replace function sathchalo_private.enqueue_booking_notification(p_booking uuid,p_type text)
returns void language plpgsql security definer set search_path=pg_catalog as $$
declare booking public.bookings%rowtype; recipient uuid; notification uuid;
begin
  select * into strict booking from public.bookings where id=p_booking;
  for recipient in select distinct value from unnest(case when p_type='booking_requested'
    then array[booking.driver_id] else array[booking.driver_id,booking.passenger_id] end) value loop
    notification:=null;
    insert into public.notifications(user_id,type,booking_id,ride_id,status) values(recipient,p_type,booking.id,booking.ride_id,booking.status)
      on conflict(user_id,booking_id,type) do nothing returning id into notification;
    if notification is not null then insert into sathchalo_private.notification_outbox(notification_id) values(notification); end if;
  end loop;
end;
$$;
create table sathchalo_private.ride_operations (
  actor_id uuid not null references public.profiles(id) on delete restrict,
  operation_id uuid not null,
  ride_id uuid not null references public.rides(id) on delete restrict,
  action text not null check(action in ('start','complete','cancel')),
  created_at timestamptz not null default clock_timestamp(),primary key(actor_id,operation_id)
);
alter table sathchalo_private.ride_operations enable row level security;
revoke all on sathchalo_private.ride_operations from public,anon,authenticated,service_role;

create function sathchalo_private.change_ride(p_operation uuid,p_ride uuid,p_action text)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare actor uuid:=auth.uid(); ride public.rides%rowtype; receipt sathchalo_private.ride_operations%rowtype;
  parties uuid[]; booking public.bookings%rowtype; changed boolean:=true;
begin
  select * into ride from public.rides where id=p_ride and driver_id=actor;
  if actor is null or not found or p_action is null or p_action not in ('start','complete','cancel') then
    raise exception 'This trip is unavailable' using errcode='42501'; end if;
  if p_operation is null then raise exception 'A trip operation ID is required' using errcode='22023'; end if;
  if p_action='start' then
    select array_agg(distinct person order by person) into parties from (
      select actor as person union all select passenger_id from public.bookings where ride_id=p_ride and status in ('pending','confirmed')) people;
    perform 1 from public.profiles where id=any(parties) order by id for share;
  end if;
  ride:=sathchalo_private.lock_booking_ride(p_ride,actor,false);
  if p_action='start' and (not sathchalo_private.driver_is_eligible(actor,ride.vehicle_id)
    or not exists(select 1 from public.profiles p join public.driver_credentials d on d.user_id=p.id
      join public.vehicles v on v.id=ride.vehicle_id where p.id=actor and p.campus_id=ride.campus_id and p.university_id=ride.university_id
      and p.verification_valid_until>greatest(clock_timestamp(),ride.departure_at) and ride.seats_total<=v.passenger_capacity
      and d.expires_on>=(greatest(clock_timestamp(),ride.departure_at) at time zone 'Asia/Karachi')::date)) then
    raise exception 'Current driver and vehicle approval is required' using errcode='42501'; end if;
  select * into receipt from sathchalo_private.ride_operations where actor_id=actor and operation_id=p_operation;
  if found then
    if receipt.ride_id<>p_ride or receipt.action<>p_action then raise exception 'Trip operation conflicts with a previous request' using errcode='23505'; end if;
    return jsonb_build_object('operationId',p_operation,'rideId',ride.id,'status',ride.status);
  end if;
  if p_action='start' then
    if ride.status<>'open' then raise exception 'Only an open ride may start' using errcode='55000'; end if;
    -- A new confirmation may have committed between collecting profile IDs and
    -- acquiring the ride lock. Never grant a trip using an unlocked profile.
    if exists(select 1 from public.bookings where ride_id=p_ride and status='confirmed' and not (passenger_id=any(parties))) then
      raise exception 'Passenger requests changed. Refresh the trip before starting' using errcode='40001'; end if;
    if exists(select 1 from public.bookings b join public.profiles p on p.id=b.passenger_id where b.ride_id=p_ride and b.status='confirmed'
      and (not sathchalo_private.current_student(p.id) or p.campus_id<>ride.campus_id or p.university_id<>ride.university_id
        or p.verification_valid_until<=greatest(clock_timestamp(),ride.departure_at))) then
      raise exception 'Confirmed passengers must have current matching approval' using errcode='42501'; end if;
    if (select count(*) from public.bookings where ride_id=p_ride and status='confirmed')<>ride.seats_total-ride.seats_remaining then
      raise exception 'Trip seat records need reconciliation' using errcode='23514'; end if;
    update public.rides set status='in_progress',started_at=clock_timestamp() where id=p_ride;
    for booking in select * from public.bookings where ride_id=p_ride and status in ('pending','confirmed') order by id for update loop
      if booking.status='pending' then
        update public.bookings set status='expired',updated_at=clock_timestamp() where id=booking.id;
        perform sathchalo_private.enqueue_booking_notification(booking.id,'booking_expired');
      else perform sathchalo_private.enqueue_booking_notification(booking.id,'ride_started'); end if;
    end loop;
  elsif p_action='complete' then
    if ride.status<>'in_progress' then raise exception 'Only a trip in progress may complete' using errcode='55000'; end if;
    update public.rides set status='completed',completed_at=clock_timestamp() where id=p_ride;
    for booking in select * from public.bookings where ride_id=p_ride and status='confirmed' order by id for update loop
      update public.bookings set status='completed',updated_at=clock_timestamp() where id=booking.id;
      perform sathchalo_private.enqueue_booking_notification(booking.id,'ride_completed');
    end loop;
  else
    if ride.status='cancelled' then changed:=false;
    elsif ride.status<>'open' then raise exception 'Only an open ride may be cancelled' using errcode='55000';
    else
      update public.rides set status='cancelled',seats_remaining=seats_total where id=p_ride;
      for booking in select * from public.bookings where ride_id=p_ride and status in ('pending','confirmed') order by id for update loop
        update public.bookings set status='cancelled',updated_at=clock_timestamp() where id=booking.id;
        perform sathchalo_private.enqueue_booking_notification(booking.id,'ride_cancelled');
      end loop;
    end if;
  end if;
  insert into sathchalo_private.ride_operations(actor_id,operation_id,ride_id,action) values(actor,p_operation,p_ride,p_action);
  if changed then insert into public.audit_logs(actor_id,action,target_type,target_id,reason) values(actor,
    case p_action when 'start' then 'ride.started' when 'complete' then 'ride.completed' else 'ride.cancelled' end,'ride',p_ride,'explicit_driver_action'); end if;
  select * into ride from public.rides where id=p_ride;
  return jsonb_build_object('operationId',p_operation,'rideId',ride.id,'status',ride.status);
end;
$$;
create function public.start_ride(p_operation_id uuid,p_ride_id uuid) returns jsonb language sql security definer set search_path=pg_catalog as $$
  select sathchalo_private.change_ride(p_operation_id,p_ride_id,'start');
$$;
create function public.complete_ride(p_operation_id uuid,p_ride_id uuid) returns jsonb language sql security definer set search_path=pg_catalog as $$
  select sathchalo_private.change_ride(p_operation_id,p_ride_id,'complete');
$$;
create function public.cancel_ride(p_operation_id uuid,p_ride_id uuid) returns jsonb language sql security definer set search_path=pg_catalog as $$
  select sathchalo_private.change_ride(p_operation_id,p_ride_id,'cancel');
$$;

create function public.list_my_trips(p_history boolean default false,p_limit integer default 50)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare actor uuid:=auth.uid(); result jsonb;
begin
  if actor is null then raise exception 'Sign in to view your trips' using errcode='42501'; end if;
  if p_history is null or p_limit is null or p_limit not between 1 and 50 then raise exception 'Check trip filters' using errcode='22023'; end if;
  select coalesce(jsonb_agg(item.dto order by item.sort_time,item.ride_id,item.booking_id),'[]') into result from (
    select r.id ride_id,b.id booking_id,case when p_history then -extract(epoch from r.departure_at) else extract(epoch from r.departure_at) end sort_time,
      jsonb_build_object('rideId',r.id,'bookingId',b.id,'role',case when r.driver_id=actor then 'driver' else 'passenger' end,
        'origin',r.origin,'destination',r.destination,'departureAt',r.departure_at,'rideStatus',r.status,
        'bookingStatus',b.status,'seatsRemaining',r.seats_remaining,'contribution',coalesce(b.agreed_contribution,r.contribution)) dto
    from public.rides r left join public.bookings b on b.ride_id=r.id and b.passenger_id=actor
    where (r.driver_id=actor or b.id is not null)
      and (case when r.driver_id=actor then r.status not in ('open','in_progress')
        else b.status not in ('pending','confirmed') or r.status not in ('open','in_progress') end)=p_history
    order by sort_time,r.id,b.id limit p_limit
  ) item;
  return result;
end;
$$;
create function public.get_ride(p_ride_id uuid)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare actor uuid:=auth.uid(); ride public.rides%rowtype; role_name text; result jsonb;
begin
  select * into ride from public.rides where id=p_ride_id;
  if actor is null or not found then raise exception 'This ride is unavailable' using errcode='42501'; end if;
  role_name:=case when ride.driver_id=actor then 'driver' when exists(select 1 from public.bookings where ride_id=ride.id and passenger_id=actor)
    then 'passenger' else 'visitor' end;
  if role_name='visitor' and (not sathchalo_private.current_student(actor) or ride.status<>'open' or ride.departure_at<=clock_timestamp()
    or not sathchalo_private.driver_is_eligible(ride.driver_id,ride.vehicle_id)
    or not exists(select 1 from public.profiles p join public.profiles d on d.id=ride.driver_id
      join public.driver_credentials c on c.user_id=d.id join public.vehicles v on v.id=ride.vehicle_id
      where p.id=actor and p.campus_id=ride.campus_id and p.university_id=ride.university_id
      and d.campus_id=ride.campus_id and d.university_id=ride.university_id
      and p.verification_valid_until>ride.departure_at and d.verification_valid_until>ride.departure_at
      and c.expires_on>=(ride.departure_at at time zone 'Asia/Karachi')::date and ride.seats_total<=v.passenger_capacity)) then
    raise exception 'This ride is unavailable' using errcode='42501'; end if;
  select jsonb_build_object('id',ride.id,'role',role_name,'status',ride.status,'origin',ride.origin,'destination',ride.destination,
    'departureAt',ride.departure_at,'startedAt',ride.started_at,'completedAt',ride.completed_at,
    'seatsTotal',ride.seats_total,'seatsRemaining',ride.seats_remaining,'contribution',ride.contribution,
    'driverName',case when d.campus_id=ride.campus_id and d.university_id=ride.university_id then d.full_name else 'Driver' end,
    'vehicle',jsonb_build_object('type',v.vehicle_type,'model',v.model,'color',v.color),
    'pickupPoints',(select coalesce(jsonb_agg(jsonb_build_object('id',q.id,'label',q.label,'sequence',q.sequence) order by q.sequence),'[]') from public.pickup_points q where q.ride_id=ride.id),
    'bookings',(select coalesce(jsonb_agg(item.dto order by item.active desc,item.created_at desc,item.id),'[]') from (
      select b.id,b.created_at,b.status in ('pending','confirmed') active,jsonb_build_object('id',b.id,'status',b.status,'pickupId',b.pickup_id,
        'agreedContribution',b.agreed_contribution,'displayName',case when role_name='driver' and p.campus_id=ride.campus_id
          and p.university_id=ride.university_id and sathchalo_private.current_student(p.id) then p.full_name else 'Student' end) dto
      from public.bookings b join public.profiles p on p.id=b.passenger_id where b.ride_id=ride.id and (role_name='driver' or b.passenger_id=actor)
      order by active desc,b.created_at desc,b.id limit 100
    ) item)) into result from public.profiles d join public.vehicles v on v.id=ride.vehicle_id where d.id=ride.driver_id;
  return result;
end;
$$;
create function public.resolve_ride_operation(p_operation_id uuid,p_kind text)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare actor uuid:=auth.uid(); ride uuid; booking uuid;
begin
  if actor is null then raise exception 'Sign in to check your request' using errcode='42501'; end if;
  if p_operation_id is null or p_kind is null or p_kind not in ('publication','booking','trip') then raise exception 'Check operation ID and kind' using errcode='22023'; end if;
  if p_kind='publication' then
    select ride_id into ride from sathchalo_private.ride_publications where driver_id=actor and operation_id=p_operation_id;
    if ride is not null then return jsonb_build_object('operationId',p_operation_id,'kind','publication','rideId',ride); end if;
  elsif p_kind='booking' then
    select booking_id into booking from sathchalo_private.booking_operations where actor_id=actor and operation_id=p_operation_id;
    if booking is not null then return sathchalo_private.booking_result(p_operation_id,booking)||jsonb_build_object('kind','booking'); end if;
  else
    select ride_id into ride from sathchalo_private.ride_operations where actor_id=actor and operation_id=p_operation_id;
    if ride is not null then return (select jsonb_build_object('operationId',p_operation_id,'kind','trip','rideId',id,'status',status) from public.rides where id=ride); end if;
  end if;
  return null;
end;
$$;
revoke all on function sathchalo_private.change_ride(uuid,uuid,text) from public,anon,authenticated,service_role;
revoke all on function public.start_ride(uuid,uuid),public.complete_ride(uuid,uuid),public.cancel_ride(uuid,uuid),
  public.list_my_trips(boolean,integer),public.get_ride(uuid),public.resolve_ride_operation(uuid,text) from public,anon,authenticated,service_role;
grant execute on function public.start_ride(uuid,uuid),public.complete_ride(uuid,uuid),public.cancel_ride(uuid,uuid),
  public.list_my_trips(boolean,integer),public.get_ride(uuid),public.resolve_ride_operation(uuid,text) to authenticated;
commit;
