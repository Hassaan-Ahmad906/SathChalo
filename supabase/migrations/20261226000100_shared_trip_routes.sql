begin;
-- One canonical public-waypoint road snapshot, shared only with active participants.
-- GPS is never copied into these geometries; its separate consent/lease policy stays intact.
create table sathchalo_private.trip_routes (
 ride_id uuid primary key references public.rides(id) on delete restrict,
 revision integer not null default 1 check(revision>0), mode text not null check(mode in('fastest','shortest')),
 fastest jsonb not null, shortest jsonb, waypoints jsonb not null,
 expires_at timestamptz not null, updated_at timestamptz not null default clock_timestamp()
);
create table sathchalo_private.trip_route_jobs (
 ride_id uuid primary key references public.rides(id) on delete restrict,
 request_id uuid not null, actor_id uuid not null references public.profiles(id),
 waypoints jsonb not null, expires_at timestamptz not null
);
alter table sathchalo_private.trip_routes enable row level security;
alter table sathchalo_private.trip_route_jobs enable row level security;
revoke all on sathchalo_private.trip_routes,sathchalo_private.trip_route_jobs from public,anon,authenticated,service_role;

create function sathchalo_private.trip_route_allowed(p_ride uuid,p_actor uuid)
returns boolean language sql volatile security definer set search_path=pg_catalog as $$
 select sathchalo_private.location_actor_allowed(p_ride,p_actor) and exists(select 1 from public.rides where id=p_ride and status='in_progress' and started_at>clock_timestamp()-interval '6 hours');
$$;
create function sathchalo_private.trip_route_points(p_ride uuid)
returns jsonb language sql stable security definer set search_path=pg_catalog as $$
 select case when p.plan is null then null else jsonb_build_array(p.plan->'origin') || coalesce((select jsonb_agg(jsonb_build_object('latitude',x.latitude,'longitude',x.longitude) order by x.sequence) from public.pickup_points x where x.ride_id=p_ride and x.latitude is not null and x.longitude is not null),'[]'::jsonb) || jsonb_build_array(p.plan->'destination') end from public.rides r left join sathchalo_private.ride_route_plans p on p.ride_id=r.id where r.id=p_ride;
$$;
create function sathchalo_private.valid_trip_road(p jsonb,p_mode text)
returns boolean language plpgsql immutable set search_path=pg_catalog as $$
declare pt jsonb;
begin
 if p is null or jsonb_typeof(p)<>'object' or p-array['points','distanceKm','durationSeconds','mode','provider']<>'{}'::jsonb or octet_length(p::text)>1500000
  or p->>'mode' is distinct from p_mode or p->>'provider' is distinct from 'openrouteservice'
  or jsonb_typeof(p->'distanceKm') is distinct from 'number' or jsonb_typeof(p->'durationSeconds') is distinct from 'number'
  or not((p->>'distanceKm')::numeric>0 and (p->>'distanceKm')::numeric<=3000 and (p->>'durationSeconds')::numeric>0 and (p->>'durationSeconds')::numeric<=604800)
  or jsonb_typeof(p->'points') is distinct from 'array' then return false;end if;
 if jsonb_array_length(p->'points') not between 2 and 15000 then return false;end if;
 for pt in select value from jsonb_array_elements(p->'points') loop
  if jsonb_typeof(pt)<>'object' or pt-array['latitude','longitude']<>'{}'::jsonb or jsonb_typeof(pt->'latitude') is distinct from 'number' or jsonb_typeof(pt->'longitude') is distinct from 'number' then return false;end if;
  if not((pt->>'latitude')::numeric between -90 and 90 and (pt->>'longitude')::numeric between -180 and 180) then return false;end if;
 end loop;
 return true;
end;
$$;
create function sathchalo_private.trip_route_snapshot(p_ride uuid,p_actor uuid)
returns jsonb language sql volatile security definer set search_path=pg_catalog as $$
 select jsonb_build_object('rideId',r.id,'role',case when r.driver_id=p_actor then 'driver' else 'passenger' end,'revision',t.revision,'mode',t.mode,'fastest',t.fastest,'shortest',t.shortest,'waypoints',t.waypoints,'origin',r.origin,'destination',r.destination,'expiresAt',t.expires_at,'serverTime',clock_timestamp())
 from public.rides r join sathchalo_private.trip_routes t on t.ride_id=r.id where r.id=p_ride and t.expires_at>clock_timestamp();
$$;
create function public.get_trip_route(p_ride_id uuid)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
begin
 if not sathchalo_private.trip_route_allowed(p_ride_id,auth.uid()) then raise exception 'Active confirmed trip required' using errcode='42501';end if;
 return sathchalo_private.trip_route_snapshot(p_ride_id,auth.uid());
end;
$$;
create function public.reserve_trip_route(p_actor uuid,p_ride_id uuid,p_request_id uuid)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare points jsonb; cached jsonb;
begin
 if p_request_id is null or not sathchalo_private.trip_route_allowed(p_ride_id,p_actor) then raise exception 'Active confirmed trip required' using errcode='42501';end if;
 perform 1 from public.rides where id=p_ride_id for update;
 if not sathchalo_private.trip_route_allowed(p_ride_id,p_actor) then raise exception 'Active confirmed trip required' using errcode='42501';end if;
 cached:=sathchalo_private.trip_route_snapshot(p_ride_id,p_actor);if cached is not null then return jsonb_build_object('snapshot',cached);end if;
 points:=sathchalo_private.trip_route_points(p_ride_id);if points is null then return jsonb_build_object('unmapped',true);end if;
 insert into sathchalo_private.trip_route_jobs values(p_ride_id,p_request_id,p_actor,points,clock_timestamp()+interval '45 seconds') on conflict(ride_id) do update set request_id=excluded.request_id,actor_id=excluded.actor_id,waypoints=excluded.waypoints,expires_at=excluded.expires_at where trip_route_jobs.expires_at<=clock_timestamp();
 if not found then return jsonb_build_object('pending',true);end if;
 return jsonb_build_object('points',points);
end;
$$;
create function public.commit_trip_route(p_actor uuid,p_ride_id uuid,p_request_id uuid,p_fastest jsonb,p_shortest jsonb)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare job sathchalo_private.trip_route_jobs%rowtype; deadline timestamptz;
begin
 if not sathchalo_private.trip_route_allowed(p_ride_id,p_actor) then raise exception 'Active confirmed trip required' using errcode='42501';end if;
 select started_at+interval '6 hours' into deadline from public.rides where id=p_ride_id for update;
 if not sathchalo_private.trip_route_allowed(p_ride_id,p_actor) then raise exception 'Active confirmed trip required' using errcode='42501';end if;
 select * into job from sathchalo_private.trip_route_jobs where ride_id=p_ride_id for update;
 if not found or job.actor_id<>p_actor or job.request_id is distinct from p_request_id or job.expires_at<=clock_timestamp() or job.waypoints is distinct from sathchalo_private.trip_route_points(p_ride_id) then raise exception 'Route request changed' using errcode='40001';end if;
 if not sathchalo_private.valid_trip_road(p_fastest,'fastest') or (p_shortest is not null and not sathchalo_private.valid_trip_road(p_shortest,'shortest')) then raise exception 'Invalid road geometry' using errcode='22023';end if;
 insert into sathchalo_private.trip_routes(ride_id,mode,fastest,shortest,waypoints,expires_at) values(p_ride_id,case when p_shortest is not null and (select plan->>'mode' from sathchalo_private.ride_route_plans where ride_id=p_ride_id)='shortest' then 'shortest' else 'fastest' end,p_fastest,p_shortest,job.waypoints,deadline) on conflict(ride_id) do nothing;
 delete from sathchalo_private.trip_route_jobs where ride_id=p_ride_id and request_id=p_request_id;
 perform sathchalo_private.location_hint(p_ride_id);
 return sathchalo_private.trip_route_snapshot(p_ride_id,p_actor);
end;
$$;
create function public.abort_trip_route(p_ride_id uuid,p_request_id uuid)
returns boolean language plpgsql security definer set search_path=pg_catalog as $$
begin delete from sathchalo_private.trip_route_jobs where ride_id=p_ride_id and request_id=p_request_id;return true;end;
$$;
create function public.select_trip_route(p_ride_id uuid,p_revision integer,p_mode text)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare actor uuid:=auth.uid(); item sathchalo_private.trip_routes%rowtype;
begin
 if not sathchalo_private.trip_route_allowed(p_ride_id,actor) or not exists(select 1 from public.rides where id=p_ride_id and driver_id=actor) then raise exception 'Current driver required' using errcode='42501';end if;
 perform 1 from public.rides where id=p_ride_id for update;
 if not sathchalo_private.trip_route_allowed(p_ride_id,actor) then raise exception 'Current driver required' using errcode='42501';end if;
 select * into item from sathchalo_private.trip_routes where ride_id=p_ride_id and expires_at>clock_timestamp() for update;
 if not found or p_revision is null or item.revision<>p_revision then raise exception 'Route changed; refresh first' using errcode='40001';end if;
 if p_mode is null or p_mode not in('fastest','shortest') or (p_mode='shortest' and item.shortest is null) then raise exception 'Route unavailable' using errcode='22023';end if;
 if item.mode<>p_mode then
  if item.revision>=100 or (item.revision>1 and item.updated_at>clock_timestamp()-interval '3 seconds') then raise exception 'Please wait before changing route again' using errcode='54000';end if;
  update sathchalo_private.trip_routes set mode=p_mode,revision=revision+1,updated_at=clock_timestamp() where ride_id=p_ride_id;perform sathchalo_private.location_hint(p_ride_id);
 end if;
 return sathchalo_private.trip_route_snapshot(p_ride_id,actor);
end;
$$;
create function sathchalo_private.purge_trip_routes()
returns integer language plpgsql security definer set search_path=pg_catalog as $$
declare n integer;
begin
 delete from sathchalo_private.trip_route_jobs j where j.expires_at<=clock_timestamp() or not sathchalo_private.trip_route_allowed(j.ride_id,j.actor_id);
 delete from sathchalo_private.trip_routes t using public.rides r where r.id=t.ride_id and (t.expires_at<=clock_timestamp() or not sathchalo_private.trip_route_allowed(r.id,r.driver_id));get diagnostics n=row_count;return n;
end;
$$;
create or replace function sathchalo_private.expire_trip_locations()
returns integer language plpgsql security definer set search_path=pg_catalog as $$
declare n integer;
begin delete from sathchalo_private.trip_locations where expires_at<=clock_timestamp() or consent_until<=clock_timestamp();get diagnostics n=row_count;perform sathchalo_private.purge_trip_routes();return n;end;
$$;
create or replace function sathchalo_private.revoke_trip_locations()
returns trigger language plpgsql security definer set search_path=pg_catalog as $$
declare row record;
begin
 for row in delete from sathchalo_private.trip_locations l where not sathchalo_private.location_actor_allowed(l.ride_id,l.user_id) returning ride_id loop perform sathchalo_private.location_hint(row.ride_id);end loop;
 perform sathchalo_private.purge_trip_routes();return null;
end;
$$;
-- Add authoritative state without changing any existing location authorization.
create or replace function public.get_trip_locations(p_ride_id uuid)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare actor uuid:=auth.uid(); driver uuid; state text; result jsonb;
begin
 if not sathchalo_private.location_actor_allowed(p_ride_id,actor) then raise exception 'Confirmed trip required' using errcode='42501';end if;
 perform sathchalo_private.expire_trip_locations();select driver_id,status::text into driver,state from public.rides where id=p_ride_id;
 select coalesce(jsonb_agg(jsonb_build_object('key',case when p.id=driver then 'driver' else 'passenger:'||b.id::text end,'name',p.full_name,'role',case when p.id=driver then 'driver' else 'passenger' end,'mine',p.id=actor,'point',case when l.updated_at is not null and l.expires_at>clock_timestamp() then jsonb_build_object('latitude',l.latitude,'longitude',l.longitude) else null end,'updatedAt',l.updated_at,'expiresAt',l.expires_at) order by p.id),'[]') into result from public.profiles p left join public.bookings b on b.ride_id=p_ride_id and b.passenger_id=p.id and b.status='confirmed' left join sathchalo_private.trip_locations l on l.user_id=p.id and l.ride_id=p_ride_id and l.expires_at>clock_timestamp() where (p.id=driver or (b.id is not null and (actor=driver or p.id=actor))) and (p.id=driver or sathchalo_private.location_pair_allowed(p_ride_id,p.id));
 return jsonb_build_object('rideId',p_ride_id,'status',state,'serverTime',clock_timestamp(),'role',case when actor=driver then 'driver' else 'passenger' end,'participants',result);
end;
$$;
revoke all on function sathchalo_private.trip_route_allowed(uuid,uuid),sathchalo_private.trip_route_points(uuid),sathchalo_private.valid_trip_road(jsonb,text),sathchalo_private.trip_route_snapshot(uuid,uuid),sathchalo_private.purge_trip_routes() from public,anon,authenticated,service_role;
revoke all on function public.get_trip_route(uuid),public.select_trip_route(uuid,integer,text),public.reserve_trip_route(uuid,uuid,uuid),public.commit_trip_route(uuid,uuid,uuid,jsonb,jsonb),public.abort_trip_route(uuid,uuid) from public,anon,authenticated,service_role;
grant execute on function public.get_trip_route(uuid),public.select_trip_route(uuid,integer,text) to authenticated;
grant execute on function public.reserve_trip_route(uuid,uuid,uuid),public.commit_trip_route(uuid,uuid,uuid,jsonb,jsonb),public.abort_trip_route(uuid,uuid) to service_role;
commit;
