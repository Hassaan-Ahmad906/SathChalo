begin;
-- FR-04: hard exclusions run over all eligible candidates before rank/limit.
create function public.search_filtered_rides(p_from timestamptz,p_until timestamptz,p_destination text default '',p_pickup text default '',
  p_preferred_at timestamptz default null,p_budget numeric default null,p_latitude numeric default null,p_longitude numeric default null,p_limit integer default 30,
  p_origin text default '',p_min_seats integer default 1,p_max_price numeric default null,
  p_min_rating numeric default null,p_max_distance numeric default null)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare result jsonb;
begin
  if not sathchalo_private.current_student(auth.uid()) then raise exception 'Current student verification is required' using errcode='42501';end if;
  if p_from is null or p_until is null or not isfinite(p_from) or not isfinite(p_until) or p_until<=p_from
    or p_destination is null or char_length(p_destination)>120 or p_destination ~ '[[:cntrl:]]'
    or p_pickup is null or char_length(p_pickup)>120 or p_pickup ~ '[[:cntrl:]]'
    or (p_preferred_at is not null and (not isfinite(p_preferred_at) or p_preferred_at<p_from or p_preferred_at>=p_until))
    or (p_budget is not null and (p_budget<0 or p_budget>99999999.99 or round(p_budget,2)<>p_budget))
    or (p_latitude is null)<>(p_longitude is null) or (p_latitude is not null and not (p_latitude between -90 and 90 and p_longitude between -180 and 180))
    or p_limit is null or p_limit not between 1 and 50 then raise exception 'Check matching preferences' using errcode='22023';end if;
  if p_origin is null or char_length(p_origin)>120 or p_origin ~ '[[:cntrl:]]'
    or p_min_seats is null or p_min_seats not between 1 and 8
    or (p_max_price is not null and (not (p_max_price between 0 and 99999999.99) or round(p_max_price,2)<>p_max_price))
    or (p_min_rating is not null and not (p_min_rating between 1 and 5))
    or (p_max_distance is not null and (not (p_max_distance between 0.1 and 100) or p_latitude is null))
    then raise exception 'Check ride filters and public pickup pin' using errcode='22023';end if;
  with candidates as (
    select r,metric.score rating_score,metric.total>0 has_rating,
      coalesce((select max(sathchalo_private.landmark_similarity(p_pickup,q.label)) from public.pickup_points q where q.ride_id=r.id),0) label_score,
      (select min(sathchalo_private.public_point_distance_km(p_latitude,p_longitude,q.latitude,q.longitude)) from public.pickup_points q
        where q.ride_id=r.id and q.latitude is not null and p_latitude is not null) distance_km
    from sathchalo_private.discoverable_rides(auth.uid(),p_from,p_until,p_destination) r
      cross join lateral sathchalo_private.eligible_rating(r.driver_id) metric
  ), factors as (
    select r,rating_score,has_rating,distance_km,
      case when distance_km is not null then greatest(0::numeric,1-distance_km::numeric/5)
        when btrim(p_pickup)<>'' then label_score else 0.5 end route_score,
      case when p_preferred_at is null then 0.5 else greatest(0::numeric,1-abs(extract(epoch from ((r).departure_at-p_preferred_at)))/3600) end time_score,
      case when p_budget is null then null when (r).contribution<=p_budget then 1 else p_budget/(r).contribution end budget_score,
      case when distance_km is not null then 'public_waypoint_distance' when btrim(p_pickup)<>'' then 'waypoint_words'
        when p_latitude is not null then 'coordinates_unavailable' else 'not_set' end route_basis
    from candidates
    where strpos(lower((r).origin),lower(btrim(p_origin)))>0 and (r).seats_remaining>=p_min_seats
      and (p_max_price is null or (r).contribution<=p_max_price)
      and (p_min_rating is null or (has_rating and 1+4*rating_score>=p_min_rating))
      and (p_max_distance is null or distance_km<=p_max_distance)
  ), scored as (
    select *,sathchalo_private.ride_match_score(route_score,time_score,budget_score,rating_score) raw_score from factors
  ), selected as (select * from scored order by raw_score desc,(r).departure_at,(r).id limit p_limit)
  select coalesce(jsonb_agg(sathchalo_private.ride_discovery_dto(r)||jsonb_build_object('match',jsonb_build_object(
    'version','waypoints-v2','score',round(raw_score,1),'route',round(route_score,4),'time',round(time_score,4),'budget',round(budget_score,4),
    'rating',round(rating_score,4),'ratingBasis',case when has_rating then 'completed_trips' else 'neutral_unavailable' end,
    'routeBasis',route_basis,'waypointDistanceKm',round(distance_km::numeric,2),
    'reasons',to_jsonb(array_remove(array[
      case when route_basis='public_waypoint_distance' and distance_km<=1 then 'near_public_pickup'
        when route_basis='public_waypoint_distance' then 'public_waypoint_distance'
        when route_basis='waypoint_words' and route_score=1 then 'pickup_words_match'
        when route_basis='waypoint_words' and route_score>0 then 'pickup_words_overlap' else null end,
      case when p_preferred_at is not null and time_score>=0.5 then 'departure_fits' else null end,
      case when p_budget is not null and budget_score=1 then 'within_budget' else null end,
      case when has_rating then 'trip_ratings' else 'neutral_rating' end]::text[],null)))) order by raw_score desc,(r).departure_at,(r).id),'[]') into result from selected;
  return result;
end;
$$;
revoke all on function public.search_filtered_rides(timestamptz,timestamptz,text,text,timestamptz,numeric,numeric,numeric,integer,text,integer,numeric,numeric,numeric) from public,anon,authenticated,service_role;
grant execute on function public.search_filtered_rides(timestamptz,timestamptz,text,text,timestamptz,numeric,numeric,numeric,integer,text,integer,numeric,numeric,numeric) to authenticated;
commit;
