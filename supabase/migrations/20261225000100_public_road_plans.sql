begin;
-- Only voluntarily published public start/end pins, never profile/home/GPS data.
create table sathchalo_private.ride_route_plans (
  ride_id uuid primary key references public.rides(id) on delete restrict,
  plan jsonb not null check(jsonb_typeof(plan)='object')
);
create table sathchalo_private.map_route_budget (
  month date not null, user_id uuid not null references public.profiles(id),
  day date not null, requests integer not null check(requests between 0 and 10),
  primary key(month,user_id,day)
);
alter table sathchalo_private.ride_route_plans enable row level security;
alter table sathchalo_private.map_route_budget enable row level security;
revoke all on sathchalo_private.ride_route_plans,sathchalo_private.map_route_budget from public,anon,authenticated,service_role;

create function public.reserve_map_route()
returns boolean language plpgsql security definer set search_path=pg_catalog as $$
declare actor uuid:=auth.uid(); today date:=(clock_timestamp() at time zone 'UTC')::date; month_start date;
begin
  if not sathchalo_private.current_student(actor) then raise exception 'Current approval required' using errcode='42501'; end if;
  month_start:=date_trunc('month',today)::date;
  -- Serializes the aggregate cap, not just individual user counters.
  perform pg_advisory_xact_lock(78324012);
  if (select coalesce(sum(requests),0) from sathchalo_private.map_route_budget where month=month_start)>=5000 then return false; end if;
  insert into sathchalo_private.map_route_budget(month,user_id,day,requests) values(month_start,actor,today,1)
    on conflict(month,user_id,day) do update set requests=map_route_budget.requests+1 where map_route_budget.requests<10;
  return found;
end;
$$;
create function sathchalo_private.valid_route_plan(p jsonb)
returns boolean language plpgsql immutable set search_path=pg_catalog as $$
declare pt jsonb;
begin
  if p is null or jsonb_typeof(p)<>'object' or p-array['origin','destination','mode']<>'{}'::jsonb
    or p->>'mode' is null or p->>'mode' not in ('fastest','shortest') then return false; end if;
  foreach pt in array array[p->'origin',p->'destination'] loop
    if pt is null or jsonb_typeof(pt)<>'object' or pt-array['latitude','longitude']<>'{}'::jsonb
      or jsonb_typeof(pt->'latitude') is distinct from 'number' or jsonb_typeof(pt->'longitude') is distinct from 'number' then return false; end if;
    if not ((pt->>'latitude')::numeric between -90 and 90 and (pt->>'longitude')::numeric between -180 and 180) then return false; end if;
  end loop;
  return p->'origin'<>p->'destination';
end;
$$;
create function public.publish_mapped_ride(p_operation_id uuid,p_vehicle_id uuid,p_origin text,p_destination text,
  p_departure_at timestamptz,p_seats integer,p_contribution numeric,p_pickups jsonb,p_route_plan jsonb)
returns uuid language plpgsql security definer set search_path=pg_catalog as $$
declare actor uuid:=auth.uid(); ride uuid; previous uuid; existing jsonb;
begin
  if not sathchalo_private.valid_route_plan(p_route_plan) then raise exception 'Check public route pins' using errcode='22023'; end if;
  -- Same owner lock as the original publication makes both versions compatible.
  perform 1 from public.profiles where id=actor for update;
  select ride_id into previous from sathchalo_private.ride_publications where driver_id=actor and operation_id=p_operation_id;
  ride:=public.publish_ride(p_operation_id,p_vehicle_id,p_origin,p_destination,p_departure_at,p_seats,p_contribution,p_pickups);
  if previous is not null then
    select plan into existing from sathchalo_private.ride_route_plans where ride_id=ride;
    if existing is distinct from p_route_plan then raise exception 'Publication already has different route details' using errcode='23505'; end if;
  else
    insert into sathchalo_private.ride_route_plans(ride_id,plan) values(ride,p_route_plan);
  end if;
  return ride;
end;
$$;
create or replace function sathchalo_private.public_ride_map(p_ride_id uuid)
returns jsonb language sql security definer set search_path=pg_catalog as $$
  select jsonb_build_object('rideId',r.id,'routePlan',(select plan from sathchalo_private.ride_route_plans where ride_id=r.id),
    'points',coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'label',p.label,'sequence',p.sequence,'latitude',p.latitude,'longitude',p.longitude) order by p.sequence)
    from public.pickup_points p where p.ride_id=r.id),'[]')) from public.rides r where r.id=p_ride_id;
$$;
revoke all on function sathchalo_private.valid_route_plan(jsonb) from public,anon,authenticated,service_role;
revoke all on function public.reserve_map_route(),public.publish_mapped_ride(uuid,uuid,text,text,timestamptz,integer,numeric,jsonb,jsonb) from public,anon,authenticated,service_role;
grant execute on function public.reserve_map_route(),public.publish_mapped_ride(uuid,uuid,text,text,timestamptz,integer,numeric,jsonb,jsonb) to authenticated;
commit;
