begin;
create table sathchalo_private.trip_locations (
  user_id uuid primary key references public.profiles(id) on delete restrict,
  ride_id uuid not null references public.rides(id) on delete restrict,
  session_id uuid not null,
  consent_until timestamptz not null,
  expires_at timestamptz not null,
  latitude double precision, longitude double precision, accuracy double precision,
  sampled_at timestamptz,
  updated_at timestamptz,
  check((latitude is null and longitude is null and updated_at is null) or
    (latitude between -90 and 90 and longitude between -180 and 180 and accuracy between 0 and 200 and sampled_at is not null and updated_at is not null))
);
create table sathchalo_private.trip_location_budget (
  month date primary key, updates integer not null check(updates between 0 and 40000)
);
alter table sathchalo_private.trip_locations enable row level security;
alter table sathchalo_private.trip_location_budget enable row level security;
revoke all on sathchalo_private.trip_locations,sathchalo_private.trip_location_budget from public,anon,authenticated,service_role;

create function sathchalo_private.location_pair_allowed(p_ride uuid,p_passenger uuid)
returns boolean language sql volatile security definer set search_path=pg_catalog as $$
  select coalesce((select
    ((r.status='open' and r.departure_at between clock_timestamp()-interval '15 minutes' and clock_timestamp()+interval '1 hour')
      or (r.status='in_progress' and r.started_at>clock_timestamp()-interval '6 hours'))
    and sathchalo_private.current_student(p.id) and sathchalo_private.driver_is_eligible(r.driver_id,r.vehicle_id)
    and p.campus_id=r.campus_id and p.university_id=r.university_id and d.campus_id=r.campus_id and d.university_id=r.university_id
    and p.verification_valid_until>greatest(clock_timestamp(),r.departure_at) and d.verification_valid_until>greatest(clock_timestamp(),r.departure_at)
    and dc.expires_on>=(greatest(clock_timestamp(),r.departure_at) at time zone 'Asia/Karachi')::date and r.seats_total<=v.passenger_capacity
    and not exists(select 1 from public.user_blocks x where (x.blocker_id=r.driver_id and x.blocked_id=p.id) or (x.blocker_id=p.id and x.blocked_id=r.driver_id))
    from public.rides r join public.bookings b on b.ride_id=r.id and b.driver_id=r.driver_id and b.passenger_id=p_passenger and b.status='confirmed'
    join public.profiles p on p.id=b.passenger_id join public.profiles d on d.id=r.driver_id
    join public.driver_credentials dc on dc.user_id=r.driver_id join public.vehicles v on v.id=r.vehicle_id
    where r.id=p_ride),false);
$$;
create function sathchalo_private.location_actor_allowed(p_ride uuid,p_actor uuid)
returns boolean language sql volatile security definer set search_path=pg_catalog as $$
  select p_actor is not null and sathchalo_private.current_student(p_actor) and exists(select 1 from public.rides r where r.id=p_ride and
    ((r.driver_id=p_actor and exists(select 1 from public.bookings b where b.ride_id=r.id and sathchalo_private.location_pair_allowed(r.id,b.passenger_id)))
      or sathchalo_private.location_pair_allowed(r.id,p_actor)));
$$;
create function sathchalo_private.location_hint(p_ride uuid)
returns void language plpgsql security definer set search_path=pg_catalog as $$
declare person uuid;
begin
  -- Cached channel authorization never grants raw GPS access. Empty hints only.
  for person in select driver_id from public.rides where id=p_ride union select passenger_id from public.bookings where ride_id=p_ride and status='confirmed' loop
    perform realtime.send('{}'::jsonb,'location','sathchalo:user:'||person::text,true);
  end loop;
exception when others then null;
end;
$$;
create function sathchalo_private.expire_trip_locations()
returns integer language plpgsql security definer set search_path=pg_catalog as $$
declare n integer;
begin delete from sathchalo_private.trip_locations where expires_at<=clock_timestamp() or consent_until<=clock_timestamp(); get diagnostics n=row_count; return n; end;
$$;
create function public.begin_trip_location(p_ride_id uuid,p_session_id uuid)
returns boolean language plpgsql security definer set search_path=pg_catalog as $$
declare actor uuid:=auth.uid();
begin
  if p_session_id is null or not sathchalo_private.location_actor_allowed(p_ride_id,actor) then raise exception 'Confirmed trip required' using errcode='42501'; end if;
  perform sathchalo_private.expire_trip_locations();
  insert into sathchalo_private.trip_locations(user_id,ride_id,session_id,consent_until,expires_at)
    values(actor,p_ride_id,p_session_id,clock_timestamp()+interval '2 hours',clock_timestamp()+interval '60 seconds')
    on conflict(user_id) do update set ride_id=excluded.ride_id,session_id=excluded.session_id,consent_until=excluded.consent_until,expires_at=excluded.expires_at,
      latitude=null,longitude=null,accuracy=null,sampled_at=null,updated_at=null;
  return true;
end;
$$;
create function public.update_trip_location(p_ride_id uuid,p_session_id uuid,p_latitude double precision,p_longitude double precision,p_accuracy double precision,p_sampled_at timestamptz)
returns boolean language plpgsql security definer set search_path=pg_catalog as $$
declare actor uuid:=auth.uid(); old sathchalo_private.trip_locations%rowtype; month_start date:=date_trunc('month',clock_timestamp() at time zone 'UTC')::date;
begin
  if not sathchalo_private.location_actor_allowed(p_ride_id,actor) then raise exception 'Confirmed trip required' using errcode='42501'; end if;
  if p_latitude is null or p_longitude is null or p_accuracy is null or p_sampled_at is null or not isfinite(p_sampled_at)
    or not(p_latitude between -90 and 90 and p_longitude between -180 and 180 and p_accuracy between 0 and 200)
    or p_sampled_at<clock_timestamp()-interval '30 seconds' or p_sampled_at>clock_timestamp()+interval '5 seconds' then
    raise exception 'Fresh accurate location required' using errcode='22023'; end if;
  select * into old from sathchalo_private.trip_locations where user_id=actor for update;
  if not found or old.ride_id<>p_ride_id or old.session_id<>p_session_id or old.expires_at<=clock_timestamp() or old.consent_until<=clock_timestamp() or p_session_id is null then
    raise exception 'Start location sharing again' using errcode='42501'; end if;
  if old.updated_at>clock_timestamp()-interval '10 seconds' or old.sampled_at>=p_sampled_at then return false; end if;
  insert into sathchalo_private.trip_location_budget(month,updates) values(month_start,1)
    on conflict(month) do update set updates=trip_location_budget.updates+1 where trip_location_budget.updates<40000;
  if not found then raise exception 'Location allowance reached' using errcode='54000'; end if;
  update sathchalo_private.trip_locations set latitude=p_latitude,longitude=p_longitude,accuracy=p_accuracy,sampled_at=p_sampled_at,
    updated_at=clock_timestamp(),expires_at=least(clock_timestamp()+interval '60 seconds',consent_until) where user_id=actor;
  perform sathchalo_private.location_hint(p_ride_id);
  return true;
end;
$$;
create function public.stop_trip_location(p_ride_id uuid,p_session_id uuid)
returns boolean language plpgsql security definer set search_path=pg_catalog as $$
begin
  if auth.uid() is null then raise exception 'Sign in required' using errcode='42501'; end if;
  delete from sathchalo_private.trip_locations where user_id=auth.uid() and ride_id=p_ride_id and session_id=p_session_id;
  if found then perform sathchalo_private.location_hint(p_ride_id); end if;
  return true;
end;
$$;
create function public.get_trip_locations(p_ride_id uuid)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare actor uuid:=auth.uid(); driver uuid; result jsonb;
begin
  if not sathchalo_private.location_actor_allowed(p_ride_id,actor) then raise exception 'Confirmed trip required' using errcode='42501'; end if;
  perform sathchalo_private.expire_trip_locations();
  select driver_id into driver from public.rides where id=p_ride_id;
  select coalesce(jsonb_agg(jsonb_build_object('key',case when p.id=driver then 'driver' else 'passenger:'||b.id::text end,
    'name',p.full_name,'role',case when p.id=driver then 'driver' else 'passenger' end,'mine',p.id=actor,
    'point',case when l.updated_at is not null and l.expires_at>clock_timestamp() then jsonb_build_object('latitude',l.latitude,'longitude',l.longitude) else null end,
    'updatedAt',l.updated_at,'expiresAt',l.expires_at) order by p.id),'[]') into result
    from public.profiles p left join public.bookings b on b.ride_id=p_ride_id and b.passenger_id=p.id and b.status='confirmed'
    left join sathchalo_private.trip_locations l on l.user_id=p.id and l.ride_id=p_ride_id and l.expires_at>clock_timestamp()
    where (p.id=driver or (b.id is not null and (actor=driver or p.id=actor)))
      and (p.id=driver or sathchalo_private.location_pair_allowed(p_ride_id,p.id));
  return jsonb_build_object('rideId',p_ride_id,'serverTime',clock_timestamp(),'role',case when actor=driver then 'driver' else 'passenger' end,'participants',result);
end;
$$;
-- Erase samples on lifecycle/eligibility/block changes. Every read/write ALSO
-- reauthorizes against current rows; triggers are not the authorization layer.
create function sathchalo_private.revoke_trip_locations()
returns trigger language plpgsql security definer set search_path=pg_catalog as $$
declare row record;
begin
  for row in delete from sathchalo_private.trip_locations l where not sathchalo_private.location_actor_allowed(l.ride_id,l.user_id) returning ride_id loop
    perform sathchalo_private.location_hint(row.ride_id);
  end loop;
  return null;
end;
$$;
create trigger location_booking_revoke after update of status on public.bookings for each statement execute function sathchalo_private.revoke_trip_locations();
create trigger location_ride_revoke after update of status on public.rides for each statement execute function sathchalo_private.revoke_trip_locations();
create trigger location_profile_revoke after update of verification_status,verification_valid_until,campus_id,university_id on public.profiles for each statement execute function sathchalo_private.revoke_trip_locations();
create trigger location_driver_revoke after update on public.driver_credentials for each statement execute function sathchalo_private.revoke_trip_locations();
create trigger location_vehicle_revoke after update on public.vehicles for each statement execute function sathchalo_private.revoke_trip_locations();
create trigger location_campus_revoke after update on public.campuses for each statement execute function sathchalo_private.revoke_trip_locations();
create trigger location_university_revoke after update on public.universities for each statement execute function sathchalo_private.revoke_trip_locations();
create trigger location_block_revoke after insert on public.user_blocks for each statement execute function sathchalo_private.revoke_trip_locations();
revoke all on function sathchalo_private.location_pair_allowed(uuid,uuid),sathchalo_private.location_actor_allowed(uuid,uuid),sathchalo_private.location_hint(uuid),
  sathchalo_private.expire_trip_locations(),sathchalo_private.revoke_trip_locations() from public,anon,authenticated,service_role;
revoke all on function public.begin_trip_location(uuid,uuid),public.update_trip_location(uuid,uuid,double precision,double precision,double precision,timestamptz),public.stop_trip_location(uuid,uuid),public.get_trip_locations(uuid) from public,anon,authenticated,service_role;
grant execute on function public.begin_trip_location(uuid,uuid),public.update_trip_location(uuid,uuid,double precision,double precision,double precision,timestamptz),public.stop_trip_location(uuid,uuid),public.get_trip_locations(uuid) to authenticated;
commit;
