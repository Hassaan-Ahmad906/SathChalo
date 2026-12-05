begin;
-- Shared discovery boundary: rank the whole eligible set BEFORE taking a limit.
create function sathchalo_private.discoverable_rides(p_actor uuid,p_from timestamptz,p_until timestamptz,p_destination text)
returns setof public.rides language sql security definer set search_path=pg_catalog as $$
  select r.* from public.rides r join public.profiles viewer on viewer.id=p_actor
    join public.profiles driver on driver.id=r.driver_id join public.vehicles v on v.id=r.vehicle_id
    join public.driver_credentials d on d.user_id=r.driver_id
  where sathchalo_private.current_student(p_actor) and r.campus_id=viewer.campus_id and r.university_id=viewer.university_id
    and r.driver_id<>p_actor and r.status='open' and r.seats_remaining>0 and r.departure_at>clock_timestamp()
    and r.departure_at>=p_from and r.departure_at<p_until and r.departure_at<viewer.verification_valid_until
    and strpos(lower(r.destination),lower(btrim(p_destination)))>0
    and driver.campus_id=r.campus_id and driver.university_id=r.university_id
    and sathchalo_private.driver_is_eligible(r.driver_id,r.vehicle_id) and driver.verification_valid_until>r.departure_at
    and d.expires_on>=(r.departure_at at time zone 'Asia/Karachi')::date and r.seats_total<=v.passenger_capacity;
$$;
create function sathchalo_private.ride_discovery_dto(p_ride public.rides)
returns jsonb language sql security definer set search_path=pg_catalog as $$
  select jsonb_build_object('id',p_ride.id,'origin',p_ride.origin,'destination',p_ride.destination,
    'departureAt',p_ride.departure_at,'seatsRemaining',p_ride.seats_remaining,'contribution',p_ride.contribution,
    'driverName',p.full_name,'vehicle',jsonb_build_object('type',v.vehicle_type,'model',v.model,'color',v.color),
    'pickupPoints',(select jsonb_agg(jsonb_build_object('id',q.id,'label',q.label,'sequence',q.sequence) order by q.sequence)
      from public.pickup_points q where q.ride_id=p_ride.id))
  from public.profiles p join public.vehicles v on v.id=p_ride.vehicle_id where p.id=p_ride.driver_id;
$$;
create or replace function public.search_rides(p_from timestamptz,p_until timestamptz,p_destination text default '',p_limit integer default 30)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare result jsonb;
begin
  if not sathchalo_private.current_student(auth.uid()) then raise exception 'Current student verification is required' using errcode='42501'; end if;
  if p_from is null or p_until is null or not isfinite(p_from) or not isfinite(p_until) or p_until<=p_from
    or p_destination is null or char_length(p_destination)>120 or p_destination ~ '[[:cntrl:]]' or p_limit is null or p_limit not between 1 and 50 then
    raise exception 'Check departure window and search filters' using errcode='22023'; end if;
  select coalesce(jsonb_agg(sathchalo_private.ride_discovery_dto(candidate.ride) order by candidate.departure_at,candidate.id),'[]') into result
    from (select r as ride,r.departure_at,r.id from sathchalo_private.discoverable_rides(auth.uid(),p_from,p_until,p_destination) r
      order by r.departure_at,r.id limit p_limit) candidate;
  return result;
end;
$$;
create function sathchalo_private.landmark_similarity(p_query text,p_label text)
returns numeric language sql immutable set search_path=pg_catalog as $$
  with query_words as (select distinct word from regexp_split_to_table(lower(btrim(p_query)),'[^[:alnum:]]+') word where word<>''),
    label_words as (select distinct word from regexp_split_to_table(lower(btrim(p_label)),'[^[:alnum:]]+') word where word<>''),
    combined as (select word from query_words union select word from label_words)
  select case when (select count(*) from combined)=0 then 0 else
    (select count(*)::numeric from query_words q join label_words l using(word))/(select count(*) from combined) end;
$$;
create function sathchalo_private.public_point_distance_km(p_lat numeric,p_lon numeric,p_lat2 numeric,p_lon2 numeric)
returns double precision language sql immutable set search_path=pg_catalog as $$
  select 6371.0088*2*asin(sqrt(least(1::double precision,greatest(0::double precision,
    power(sin(radians((p_lat2-p_lat)::double precision)/2),2)+cos(radians(p_lat::double precision))*cos(radians(p_lat2::double precision))
      *power(sin(radians((p_lon2-p_lon)::double precision)/2),2)))));
$$;
create function sathchalo_private.ride_match_score(p_route numeric,p_time numeric,p_budget numeric,p_rating numeric)
returns numeric language plpgsql immutable set search_path=pg_catalog as $$
begin
  if p_route is null or not (p_route between 0 and 1) or p_time is null or not (p_time between 0 and 1)
    or p_rating is null or not (p_rating between 0 and 1) or (p_budget is not null and not (p_budget between 0 and 1)) then
    raise exception 'Invalid match factors' using errcode='22023'; end if;
  if p_budget is null then return 100*(0.45*p_route+0.30*p_time+0.10*p_rating)/0.85; end if;
  return 100*(0.45*p_route+0.30*p_time+0.15*p_budget+0.10*p_rating);
end;
$$;
create function public.recommend_rides(p_from timestamptz,p_until timestamptz,p_destination text default '',p_pickup text default '',
  p_preferred_at timestamptz default null,p_budget numeric default null,p_latitude numeric default null,p_longitude numeric default null,p_limit integer default 30)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare result jsonb;
begin
  if not sathchalo_private.current_student(auth.uid()) then raise exception 'Current student verification is required' using errcode='42501'; end if;
  if p_from is null or p_until is null or not isfinite(p_from) or not isfinite(p_until) or p_until<=p_from
    or p_destination is null or char_length(p_destination)>120 or p_destination ~ '[[:cntrl:]]'
    or p_pickup is null or char_length(p_pickup)>120 or p_pickup ~ '[[:cntrl:]]'
    or (p_preferred_at is not null and (not isfinite(p_preferred_at) or p_preferred_at<p_from or p_preferred_at>=p_until))
    or (p_budget is not null and (p_budget<0 or p_budget>99999999.99 or round(p_budget,2)<>p_budget))
    or (p_latitude is null)<>(p_longitude is null) or (p_latitude is not null and not (p_latitude between -90 and 90 and p_longitude between -180 and 180))
    or p_limit is null or p_limit not between 1 and 50 then raise exception 'Check matching preferences' using errcode='22023'; end if;
  with candidates as (
    select r,coalesce((select max(sathchalo_private.landmark_similarity(p_pickup,q.label)) from public.pickup_points q where q.ride_id=r.id),0) label_score,
      (select min(sathchalo_private.public_point_distance_km(p_latitude,p_longitude,q.latitude,q.longitude)) from public.pickup_points q
        where q.ride_id=r.id and q.latitude is not null and p_latitude is not null) distance_km
    from sathchalo_private.discoverable_rides(auth.uid(),p_from,p_until,p_destination) r
  ), factors as (
    select r,distance_km,
      case when distance_km is not null then greatest(0::numeric,1-distance_km::numeric/5)
        when btrim(p_pickup)<>'' then label_score else 0.5 end route_score,
      case when p_preferred_at is null then 0.5 else greatest(0::numeric,1-abs(extract(epoch from ((r).departure_at-p_preferred_at)))/3600) end time_score,
      case when p_budget is null then null when (r).contribution<=p_budget then 1 else p_budget/(r).contribution end budget_score,
      case when distance_km is not null then 'public_waypoint_distance' when btrim(p_pickup)<>'' then 'waypoint_words'
        when p_latitude is not null then 'coordinates_unavailable' else 'not_set' end route_basis
    from candidates
  ), scored as (
    select *,sathchalo_private.ride_match_score(route_score,time_score,budget_score,0.5) raw_score from factors
  ), selected as (select * from scored order by raw_score desc,(r).departure_at,(r).id limit p_limit)
  select coalesce(jsonb_agg(sathchalo_private.ride_discovery_dto(r)||jsonb_build_object('match',jsonb_build_object(
    'version','waypoints-v1','score',round(raw_score,1),'route',round(route_score,4),'time',round(time_score,4),'budget',round(budget_score,4),
    'rating',0.5,'ratingBasis','neutral_unavailable','routeBasis',route_basis,'waypointDistanceKm',round(distance_km::numeric,2),
    'reasons',to_jsonb(array_remove(array[
      case when route_basis='public_waypoint_distance' and distance_km<=1 then 'near_public_pickup'
        when route_basis='public_waypoint_distance' then 'public_waypoint_distance'
        when route_basis='waypoint_words' and route_score=1 then 'pickup_words_match'
        when route_basis='waypoint_words' and route_score>0 then 'pickup_words_overlap' else null end,
      case when p_preferred_at is not null and time_score>=0.5 then 'departure_fits' else null end,
      case when p_budget is not null and budget_score=1 then 'within_budget' else null end,
      'neutral_rating']::text[],null)))) order by raw_score desc,(r).departure_at,(r).id),'[]') into result from selected;
  return result;
end;
$$;
revoke all on function sathchalo_private.discoverable_rides(uuid,timestamptz,timestamptz,text),sathchalo_private.ride_discovery_dto(public.rides),
  sathchalo_private.landmark_similarity(text,text),sathchalo_private.public_point_distance_km(numeric,numeric,numeric,numeric),
  sathchalo_private.ride_match_score(numeric,numeric,numeric,numeric) from public,anon,authenticated,service_role;
revoke all on function public.recommend_rides(timestamptz,timestamptz,text,text,timestamptz,numeric,numeric,numeric,integer) from public,anon,authenticated,service_role;
grant execute on function public.recommend_rides(timestamptz,timestamptz,text,text,timestamptz,numeric,numeric,numeric,integer) to authenticated;
commit;
