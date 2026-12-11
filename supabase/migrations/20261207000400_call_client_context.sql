begin;
-- A clock reference prevents a fast/slow phone clock from extending capture.
create or replace function sathchalo_private.call_dto(p_actor uuid,p_call uuid)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare c public.calls%rowtype; other uuid; display_name text:='Student'; route jsonb;
begin
  select * into c from public.calls where id=p_call;
  if not found or p_actor is null or p_actor not in(c.caller_id,c.callee_id) then
    raise exception 'This call is unavailable' using errcode='42501';end if;
  other:=case when p_actor=c.caller_id then c.callee_id else c.caller_id end;
  if sathchalo_private.current_student(p_actor) then
    select coalesce(p.full_name,'Student'),jsonb_build_object('origin',r.origin,'destination',r.destination,'departureAt',r.departure_at)
      into display_name,route from public.profiles p
    join public.profiles me on me.id=p_actor and me.campus_id=p.campus_id and me.university_id=p.university_id
    join public.bookings b on b.id=c.booking_id join public.rides r on r.id=b.ride_id and r.campus_id=me.campus_id and r.university_id=me.university_id
    where p.id=other and sathchalo_private.current_student(p.id);
  end if;
  return jsonb_build_object('callId',c.id,'bookingId',c.booking_id,'kind',c.kind,'status',c.status,
    'incoming',p_actor=c.callee_id,'displayName',coalesce(display_name,'Student'),
    'createdAt',c.created_at,'deadline',c.deadline,'acceptedAt',c.accepted_at,'endedAt',c.ended_at,'endReason',c.end_reason,
    'serverTime',clock_timestamp(),'connectedAt',c.connected_at,'route',route);
end;
$$;
create function public.get_call_setup(p_booking_id uuid)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
begin
  perform sathchalo_private.lock_chat_reader(auth.uid());
  perform sathchalo_private.chat_context(auth.uid(),p_booking_id);
  return jsonb_build_object('canTry',sathchalo_private.call_eligible(p_booking_id)
    and coalesce((select enabled and scheduler_job_id is not null and worker_secret_id is not null
      from sathchalo_private.media_control where id=1),false));
end;
$$;
revoke all on function public.get_call_setup(uuid) from public,anon,authenticated,service_role;
grant execute on function public.get_call_setup(uuid) to authenticated;
commit;
