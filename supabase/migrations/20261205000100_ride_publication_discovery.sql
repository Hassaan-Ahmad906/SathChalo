-- Public-landmark publication/list fallback. No private addresses or evidence.
begin;
create function sathchalo_private.valid_public_waypoint(value jsonb)
returns boolean language plpgsql immutable set search_path=pg_catalog as $$
begin
  if value is null or jsonb_typeof(value)<>'object' or value-array['label','latitude','longitude']<>'{}'::jsonb
    or jsonb_typeof(value->'label') is distinct from 'string'
    or char_length(btrim(value->>'label')) not between 2 and 120 or value->>'label' ~ '[[:cntrl:]]' then return false; end if;
  if not (value ? 'latitude' or value ? 'longitude') then return true; end if;
  if jsonb_typeof(value->'latitude') is distinct from 'number' or jsonb_typeof(value->'longitude') is distinct from 'number' then return false; end if;
  return (value->>'latitude')::numeric between -90 and 90 and (value->>'longitude')::numeric between -180 and 180;
end;
$$;
revoke all on function sathchalo_private.valid_public_waypoint(jsonb) from public,anon,authenticated,service_role;

create table public.rides (
  id uuid primary key default gen_random_uuid(),
  driver_id uuid not null references public.profiles(id) on delete restrict,
  vehicle_id uuid not null references public.vehicles(id) on delete restrict,
  university_id uuid not null references public.universities(id) on delete restrict,
  campus_id uuid not null,
  origin text not null check(char_length(btrim(origin)) between 2 and 120 and origin !~ '[[:cntrl:]]'),
  destination text not null check(char_length(btrim(destination)) between 2 and 120 and destination !~ '[[:cntrl:]]'),
  departure_at timestamptz not null check(isfinite(departure_at)),
  seats_total integer not null check(seats_total between 1 and 8),
  seats_remaining integer not null,
  approved_capacity_snapshot integer not null check(approved_capacity_snapshot between 1 and 8),
  contribution numeric(10,2) not null check(contribution>=0),
  status text not null default 'open' check(status in ('open','in_progress','completed','cancelled','expired')),
  created_at timestamptz not null default clock_timestamp(),
  foreign key(campus_id,university_id) references public.campuses(id,university_id) on delete restrict,
  check(lower(btrim(origin))<>lower(btrim(destination))),
  check(seats_remaining between 0 and seats_total and seats_total<=approved_capacity_snapshot)
);
create index rides_discovery on public.rides(campus_id,departure_at,id) where status='open' and seats_remaining>0;
create index rides_driver_history on public.rides(driver_id,departure_at desc,id);
create table public.pickup_points (
  id uuid primary key default gen_random_uuid(),
  ride_id uuid not null references public.rides(id) on delete restrict,
  label text not null check(char_length(btrim(label)) between 2 and 120 and label !~ '[[:cntrl:]]'),
  latitude numeric,
  longitude numeric,
  sequence integer not null check(sequence between 1 and 8),
  unique(ride_id,sequence),
  unique(ride_id,id),
  unique(ride_id,label),
  check((latitude is null and longitude is null) or (latitude is not null and longitude is not null
    and latitude between -90 and 90 and longitude between -180 and 180))
);
-- Exact publication retries are checked after current authorization, serialized
-- by the driver's profile lock. Never expose the input receipt through the API.
create table sathchalo_private.ride_publications (
  driver_id uuid not null references public.profiles(id) on delete restrict,
  operation_id uuid not null,
  ride_id uuid not null unique references public.rides(id) on delete restrict,
  payload jsonb not null,
  created_at timestamptz not null default clock_timestamp(),
  primary key(driver_id,operation_id)
);
alter table public.rides enable row level security;
alter table public.pickup_points enable row level security;
alter table sathchalo_private.ride_publications enable row level security;
revoke all on public.rides,public.pickup_points,sathchalo_private.ride_publications from public,anon,authenticated,service_role;

create function sathchalo_private.current_student(p_user_id uuid)
returns boolean language sql volatile security definer set search_path=pg_catalog as $$
  select exists(select 1 from public.profiles p
    join public.campuses c on c.id=p.campus_id and c.university_id=p.university_id and c.is_active
    join public.universities u on u.id=p.university_id and u.is_active
    where p.id=p_user_id and p.verification_status='verified' and p.verification_valid_until>clock_timestamp());
$$;
revoke all on function sathchalo_private.current_student(uuid) from public,anon,authenticated,service_role;

create function public.publish_ride(p_operation_id uuid,p_vehicle_id uuid,p_origin text,p_destination text,
  p_departure_at timestamptz,p_seats integer,p_contribution numeric,p_pickups jsonb)
returns uuid language plpgsql security definer set search_path=pg_catalog as $$
declare actor uuid:=auth.uid(); student public.profiles%rowtype; vehicle public.vehicles%rowtype;
  licence public.driver_credentials%rowtype; point jsonb; pickups jsonb:='[]'; payload jsonb;
  receipt sathchalo_private.ride_publications%rowtype; ride_id uuid; item record;
begin
  -- Same lock order as driver metadata/review. This serializes same-owner retry.
  select * into student from public.profiles where id=actor for update;
  if not found or not sathchalo_private.current_student(actor) then
    raise exception 'Current student verification is required' using errcode='42501'; end if;
  perform 1 from public.campuses c join public.universities u on u.id=c.university_id
    where c.id=student.campus_id and c.university_id=student.university_id and c.is_active and u.is_active for share of c,u;
  if not found then raise exception 'Current student verification is required' using errcode='42501'; end if;
  select * into licence from public.driver_credentials where user_id=actor for share;
  select * into vehicle from public.vehicles where id=p_vehicle_id and driver_id=actor for share;
  if not found or not sathchalo_private.driver_is_eligible(actor,p_vehicle_id) then
    raise exception 'Approved driver and vehicle are required' using errcode='42501'; end if;
  if p_operation_id is null or p_origin is null or p_destination is null
    or char_length(btrim(p_origin)) not between 2 and 120 or char_length(btrim(p_destination)) not between 2 and 120
    or p_origin ~ '[[:cntrl:]]' or p_destination ~ '[[:cntrl:]]' or lower(btrim(p_origin))=lower(btrim(p_destination))
    or p_departure_at is null or not isfinite(p_departure_at)
    or p_seats is null or p_seats not between 1 and vehicle.passenger_capacity
    or p_contribution is null or p_contribution<0 or p_contribution>99999999.99 or round(p_contribution,2)<>p_contribution
    or p_pickups is null or jsonb_typeof(p_pickups)<>'array' then
    raise exception 'Check ride details, seats and contribution' using errcode='22023'; end if;
  if jsonb_array_length(p_pickups) not between 1 and 8 then
    raise exception 'Choose one to eight public meeting points' using errcode='22023'; end if;
  for point in select value from jsonb_array_elements(p_pickups) loop
    if not sathchalo_private.valid_public_waypoint(point) then
      raise exception 'Use a public landmark with valid optional coordinates' using errcode='22023'; end if;
    point:=jsonb_set(point,'{label}',to_jsonb(btrim(point->>'label')));
    if exists(select 1 from jsonb_array_elements(pickups) previous where lower(previous->>'label')=lower(point->>'label')) then
      raise exception 'Choose distinct public meeting points' using errcode='22023'; end if;
    pickups:=pickups||jsonb_build_array(point);
  end loop;
  payload:=jsonb_build_object('vehicleId',p_vehicle_id,'origin',btrim(p_origin),'destination',btrim(p_destination),
    'departureAt',p_departure_at at time zone 'UTC','seats',p_seats,'contribution',p_contribution,'pickups',pickups);
  select * into receipt from sathchalo_private.ride_publications where driver_id=actor and operation_id=p_operation_id;
  if found then
    if receipt.payload<>payload then raise exception 'Publication operation conflicts with a previous request' using errcode='23505'; end if;
    return receipt.ride_id;
  end if;
  if p_departure_at<=clock_timestamp() or p_departure_at>=student.verification_valid_until
    or (p_departure_at at time zone 'Asia/Karachi')::date>licence.expires_on then
    raise exception 'Choose a future departure covered by current verification and licence' using errcode='22023'; end if;
  insert into public.rides(driver_id,vehicle_id,university_id,campus_id,origin,destination,departure_at,
    seats_total,seats_remaining,approved_capacity_snapshot,contribution)
    values(actor,p_vehicle_id,student.university_id,student.campus_id,btrim(p_origin),btrim(p_destination),p_departure_at,
      p_seats,p_seats,vehicle.passenger_capacity,p_contribution) returning id into ride_id;
  for item in select value,ordinality from jsonb_array_elements(pickups) with ordinality loop
    insert into public.pickup_points(ride_id,label,latitude,longitude,sequence)
      values(ride_id,item.value->>'label',(item.value->>'latitude')::numeric,(item.value->>'longitude')::numeric,item.ordinality::integer);
  end loop;
  insert into sathchalo_private.ride_publications(driver_id,operation_id,ride_id,payload) values(actor,p_operation_id,ride_id,payload);
  insert into public.audit_logs(actor_id,action,target_type,target_id,reason)
    values(actor,'ride.published','ride',ride_id,'approved_public_landmarks');
  return ride_id;
end;
$$;

-- A bounded, explicit display DTO. No profile IDs/roll numbers, plate, contact,
-- residential address, verification paths or private identity is returned.
create function public.search_rides(p_from timestamptz,p_until timestamptz,p_destination text default '',p_limit integer default 30)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare student public.profiles%rowtype; result jsonb;
begin
  select * into student from public.profiles where id=auth.uid();
  if not found or not sathchalo_private.current_student(student.id) then
    raise exception 'Current student verification is required' using errcode='42501'; end if;
  if p_from is null or p_until is null or not isfinite(p_from) or not isfinite(p_until) or p_until<=p_from
    or p_destination is null or char_length(p_destination)>120 or p_destination ~ '[[:cntrl:]]'
    or p_limit is null or p_limit not between 1 and 50 then
    raise exception 'Check departure window and search filters' using errcode='22023'; end if;
  select coalesce(jsonb_agg(candidate.dto order by candidate.departure_at,candidate.id),'[]') into result from (
    select r.id,r.departure_at,jsonb_build_object('id',r.id,'origin',r.origin,'destination',r.destination,
      'departureAt',r.departure_at,'seatsRemaining',r.seats_remaining,'contribution',r.contribution,
      'driverName',p.full_name,'vehicle',jsonb_build_object('type',v.vehicle_type,'model',v.model,'color',v.color),
      'pickupPoints',(select jsonb_agg(jsonb_build_object('id',q.id,'label',q.label,'sequence',q.sequence) order by q.sequence)
        from public.pickup_points q where q.ride_id=r.id)) as dto
    from public.rides r join public.profiles p on p.id=r.driver_id join public.vehicles v on v.id=r.vehicle_id
      join public.driver_credentials d on d.user_id=r.driver_id
    where r.campus_id=student.campus_id and r.university_id=student.university_id and r.driver_id<>student.id
      and r.status='open' and r.seats_remaining>0 and r.departure_at>clock_timestamp()
      and r.departure_at>=p_from and r.departure_at<p_until and r.departure_at<student.verification_valid_until
      and strpos(lower(r.destination),lower(btrim(p_destination)))>0
      and p.campus_id=r.campus_id and p.university_id=r.university_id
      and sathchalo_private.driver_is_eligible(r.driver_id,r.vehicle_id)
      and p.verification_valid_until>r.departure_at and d.expires_on>=(r.departure_at at time zone 'Asia/Karachi')::date
      and r.seats_total<=v.passenger_capacity
    order by r.departure_at,r.id limit p_limit
  ) candidate;
  return result;
end;
$$;
revoke all on function public.publish_ride(uuid,uuid,text,text,timestamptz,integer,numeric,jsonb),
  public.search_rides(timestamptz,timestamptz,text,integer) from public,anon,authenticated,service_role;
grant execute on function public.publish_ride(uuid,uuid,text,text,timestamptz,integer,numeric,jsonb),
  public.search_rides(timestamptz,timestamptz,text,integer) to authenticated;
commit;
