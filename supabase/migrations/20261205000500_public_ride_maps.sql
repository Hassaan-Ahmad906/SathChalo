begin;
create function sathchalo_private.public_ride_map(p_ride_id uuid)
returns jsonb language sql security definer set search_path=pg_catalog as $$
  select jsonb_build_object('rideId',r.id,'points',coalesce((select jsonb_agg(jsonb_build_object(
    'id',p.id,'label',p.label,'sequence',p.sequence,'latitude',p.latitude,'longitude',p.longitude) order by p.sequence)
    from public.pickup_points p where p.ride_id=r.id),'[]')) from public.rides r where r.id=p_ride_id;
$$;
create function public.get_ride_map(p_ride_id uuid)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
begin
  -- Coordinates are explicitly published public landmarks, never profile/address pins.
  -- Reuse participant/visitor authorization, plus current map-specific campus scope.
  perform public.get_ride(p_ride_id);
  if not sathchalo_private.current_student(auth.uid()) or not exists(select 1 from public.rides r join public.profiles p
    on p.id=auth.uid() and p.campus_id=r.campus_id and p.university_id=r.university_id where r.id=p_ride_id) then
    raise exception 'This map is unavailable' using errcode='42501'; end if;
  return sathchalo_private.public_ride_map(p_ride_id);
end;
$$;
create function public.get_discovery_map(p_from timestamptz,p_until timestamptz,p_destination text,p_ride_ids uuid[])
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare result jsonb;
begin
  if not sathchalo_private.current_student(auth.uid()) then raise exception 'Current student verification is required' using errcode='42501'; end if;
  if p_from is null or p_until is null or not isfinite(p_from) or not isfinite(p_until) or p_until<=p_from
    or p_destination is null or char_length(p_destination)>120 or p_destination ~ '[[:cntrl:]]'
    or p_ride_ids is null or cardinality(p_ride_ids) not between 1 and 50 or array_position(p_ride_ids,null) is not null
    or (select count(distinct x) from unnest(p_ride_ids) x)<>cardinality(p_ride_ids) then
    raise exception 'Check the map search' using errcode='22023'; end if;
  select coalesce(jsonb_agg(sathchalo_private.public_ride_map(r.id) order by array_position(p_ride_ids,r.id)),'[]') into result
    from sathchalo_private.discoverable_rides(auth.uid(),p_from,p_until,p_destination) r where r.id=any(p_ride_ids);
  return result;
end;
$$;
revoke all on function sathchalo_private.public_ride_map(uuid) from public,anon,authenticated,service_role;
revoke all on function public.get_ride_map(uuid),public.get_discovery_map(timestamptz,timestamptz,text,uuid[]) from public,anon,authenticated,service_role;
grant execute on function public.get_ride_map(uuid),public.get_discovery_map(timestamptz,timestamptz,text,uuid[]) to authenticated;
commit;
