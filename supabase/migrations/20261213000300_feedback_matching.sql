begin;
-- Preserve the v1 RPC for already-installed previews. New clients opt into
-- feedback ranking explicitly; no individual comments/reviewers are returned.
create function sathchalo_private.eligible_rating(p_driver uuid)
returns table(score numeric,total bigint) language sql stable security definer set search_path=pg_catalog as $$
  select coalesce((avg(x.score)-1)/4,0.5),count(*) from public.ratings x
    join public.bookings b on b.id=x.booking_id and b.status='completed'
    join public.rides r on r.id=b.ride_id and r.status='completed'
    join public.profiles author on author.id=x.reviewer_id
    join public.profiles recipient on recipient.id=x.reviewee_id
    where x.reviewee_id=p_driver and x.reviewee_id=b.driver_id and x.reviewer_id=b.passenger_id
      and sathchalo_private.current_student(x.reviewer_id) and sathchalo_private.current_student(x.reviewee_id)
      and author.campus_id=r.campus_id and recipient.campus_id=r.campus_id
      and author.university_id=r.university_id and recipient.university_id=r.university_id;
$$;
create function public.recommend_rides_with_feedback(p_from timestamptz,p_until timestamptz,p_destination text default '',p_pickup text default '',
  p_preferred_at timestamptz default null,p_budget numeric default null,p_latitude numeric default null,p_longitude numeric default null,p_limit integer default 30)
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
revoke all on function sathchalo_private.eligible_rating(uuid),
  public.recommend_rides_with_feedback(timestamptz,timestamptz,text,text,timestamptz,numeric,numeric,numeric,integer) from public,anon,authenticated,service_role;
grant execute on function public.recommend_rides_with_feedback(timestamptz,timestamptz,text,text,timestamptz,numeric,numeric,numeric,integer) to authenticated;
commit;
