begin;
create function public.list_my_notifications(p_before_at timestamptz default null,p_before_id uuid default null,p_limit integer default 25)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare actor uuid:=auth.uid(); items jsonb; more boolean; unread bigint;
begin
  perform sathchalo_private.lock_chat_reader(actor);
  if p_limit is null or p_limit not between 1 and 50 or (p_before_at is null)<>(p_before_id is null)
    or (p_before_at is not null and not isfinite(p_before_at)) then raise exception 'Check notification page' using errcode='22023'; end if;
  select coalesce(jsonb_agg(q.dto order by q.created_at desc,q.id desc),'[]') into items from (
    select n.id,n.created_at,jsonb_build_object('id',n.id,'type',n.type,'bookingId',n.booking_id,'rideId',n.ride_id,
      'createdAt',n.created_at,'readAt',n.read_at,'revision',coalesce(o.revision,1)::text) dto
    from public.notifications n join public.rides r on r.id=n.ride_id join public.profiles p on p.id=actor
    left join sathchalo_private.notification_outbox o on o.notification_id=n.id
    where n.user_id=actor and r.university_id=p.university_id and r.campus_id=p.campus_id
      and (p_before_at is null or (n.created_at,n.id)<(p_before_at,p_before_id))
    order by n.created_at desc,n.id desc limit p_limit) q;
  select count(*) into unread from public.notifications n join public.rides r on r.id=n.ride_id join public.profiles p on p.id=actor
    where n.user_id=actor and n.read_at is null and r.university_id=p.university_id and r.campus_id=p.campus_id;
  select count(*)>p_limit into more from (
    select n.id from public.notifications n join public.rides r on r.id=n.ride_id join public.profiles p on p.id=actor
    where n.user_id=actor and r.university_id=p.university_id and r.campus_id=p.campus_id
      and (p_before_at is null or (n.created_at,n.id)<(p_before_at,p_before_id)) limit p_limit+1) q;
  return jsonb_build_object('items',items,'hasMore',more,'unread',unread);
end;
$$;
create function public.read_notification(p_notification_id uuid,p_revision bigint)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare actor uuid:=auth.uid(); n public.notifications%rowtype; revision bigint;
begin
  perform sathchalo_private.lock_chat_reader(actor);
  if p_revision is null or p_revision<1 then raise exception 'Check notification version' using errcode='22023'; end if;
  select * into n from public.notifications where id=p_notification_id and user_id=actor for update;
  if not found or not exists(select 1 from public.rides r join public.profiles p on p.id=actor
    where r.id=n.ride_id and r.university_id=p.university_id and r.campus_id=p.campus_id) then
    raise exception 'This notification is unavailable' using errcode='42501'; end if;
  select coalesce((select o.revision from sathchalo_private.notification_outbox o where o.notification_id=n.id),1) into revision;
  -- Writers update the notification before its outbox revision. Locking the
  -- notification serializes this acknowledgment with a newer message upsert.
  if revision<>p_revision then return jsonb_build_object('id',n.id,'read',false,'changed',true); end if;
  if n.read_at is null then
    update public.notifications set read_at=clock_timestamp() where id=n.id;
    perform sathchalo_private.chat_hint(actor);
  end if;
  return jsonb_build_object('id',n.id,'read',true,'changed',false);
end;
$$;
create function sathchalo_private.hint_booking_notification()
returns trigger language plpgsql security definer set search_path=pg_catalog as $$
begin perform sathchalo_private.chat_hint(new.user_id);return new;end;
$$;
create trigger booking_notification_hint after insert on public.notifications for each row when(new.type<>'message_received')
  execute function sathchalo_private.hint_booking_notification();
revoke all on function sathchalo_private.hint_booking_notification() from public,anon,authenticated,service_role;
revoke all on function public.list_my_notifications(timestamptz,uuid,integer),public.read_notification(uuid,bigint)
  from public,anon,authenticated,service_role;
grant execute on function public.list_my_notifications(timestamptz,uuid,integer),public.read_notification(uuid,bigint) to authenticated;
commit;
