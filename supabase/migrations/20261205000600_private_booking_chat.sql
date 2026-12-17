begin;
create table public.messages (
  id uuid primary key default gen_random_uuid(),
  seq bigint generated always as identity unique,
  booking_id uuid not null references public.bookings(id) on delete restrict,
  sender_id uuid not null references public.profiles(id) on delete restrict,
  client_id uuid not null,
  body text not null check(char_length(body) between 1 and 2000 and octet_length(body)<=8000 and body ~ '[^[:space:]]'),
  created_at timestamptz not null default clock_timestamp(),
  unique(sender_id,client_id)
);
create index messages_booking_seq on public.messages(booking_id,seq);
create index messages_sender_time on public.messages(sender_id,created_at);
create table public.chat_reads (
  booking_id uuid not null references public.bookings(id) on delete restrict,
  user_id uuid not null references public.profiles(id) on delete restrict,
  through_seq bigint not null default 0 check(through_seq>=0),
  primary key(booking_id,user_id)
);
create table public.user_blocks (
  blocker_id uuid not null references public.profiles(id) on delete restrict,
  blocked_id uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default clock_timestamp(),
  primary key(blocker_id,blocked_id),check(blocker_id<>blocked_id)
);
create table sathchalo_private.chat_block_operations (
  actor_id uuid not null references public.profiles(id) on delete restrict,
  operation_id uuid not null,
  booking_id uuid not null references public.bookings(id) on delete restrict,
  target_id uuid not null references public.profiles(id) on delete restrict,
  blocked boolean not null,created_at timestamptz not null default clock_timestamp(),
  primary key(actor_id,operation_id)
);
create table sathchalo_private.chat_budget (
  id integer primary key check(id=1),message_total integer not null check(message_total between 0 and 5000),
  block_total integer not null default 0 check(block_total between 0 and 1000)
);
insert into sathchalo_private.chat_budget(id,message_total) values(1,0);
alter table public.messages enable row level security;
alter table public.chat_reads enable row level security;
alter table public.user_blocks enable row level security;
alter table sathchalo_private.chat_block_operations enable row level security;
alter table sathchalo_private.chat_budget enable row level security;
revoke all on public.messages,public.chat_reads,public.user_blocks,sathchalo_private.chat_block_operations,sathchalo_private.chat_budget
  from public,anon,authenticated,service_role;
revoke all on sequence public.messages_seq_seq from public,anon,authenticated,service_role;
alter table public.notifications drop constraint notifications_type_check;
alter table public.notifications add constraint notifications_type_check check(type in
  ('booking_requested','booking_confirmed','booking_rejected','booking_cancelled','booking_expired','ride_cancelled','ride_started','ride_completed','message_received'));
alter table sathchalo_private.notification_outbox add column revision bigint not null default 1 check(revision>0);

create function sathchalo_private.lock_chat_reader(p_actor uuid)
returns void language plpgsql security definer set search_path=pg_catalog as $$
begin
  if p_actor is null then raise exception 'Sign in to view messages' using errcode='42501'; end if;
  perform 1 from public.profiles where id=p_actor for share;
  perform 1 from public.campuses c join public.universities u on u.id=c.university_id join public.profiles p on p.campus_id=c.id
    where p.id=p_actor for share of c,u;
  if not sathchalo_private.current_student(p_actor) then raise exception 'Current student approval is required' using errcode='42501'; end if;
end;
$$;
create function sathchalo_private.chat_can_send(p_actor uuid,p_booking uuid)
returns boolean language sql security definer set search_path=pg_catalog as $$
  select coalesce((select p_actor in (b.driver_id,b.passenger_id) and b.status in ('pending','confirmed')
    and ((r.status='open' and r.departure_at>clock_timestamp()) or (r.status='in_progress' and b.status='confirmed' and p_actor<>b.driver_id))
    and sathchalo_private.current_student(b.passenger_id) and sathchalo_private.driver_is_eligible(b.driver_id,r.vehicle_id)
    and p.university_id=r.university_id and p.campus_id=r.campus_id and d.university_id=r.university_id and d.campus_id=r.campus_id
    and p.verification_valid_until>r.departure_at and d.verification_valid_until>r.departure_at
    and c.expires_on>=(r.departure_at at time zone 'Asia/Karachi')::date and r.seats_total<=v.passenger_capacity
    and not exists(select 1 from public.user_blocks x where (x.blocker_id=b.driver_id and x.blocked_id=b.passenger_id)
      or (x.blocker_id=b.passenger_id and x.blocked_id=b.driver_id))
    from public.bookings b join public.rides r on r.id=b.ride_id join public.profiles p on p.id=b.passenger_id
    join public.profiles d on d.id=b.driver_id join public.driver_credentials c on c.user_id=d.id join public.vehicles v on v.id=r.vehicle_id
    where b.id=p_booking),false);
$$;
create function sathchalo_private.chat_context(p_actor uuid,p_booking uuid)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare b public.bookings%rowtype; r public.rides%rowtype; other uuid; allowed boolean; blocked boolean; own_block boolean; last_seq bigint; read_seq bigint;
begin
  select * into b from public.bookings where id=p_booking;
  if not found or p_actor is null or p_actor not in (b.driver_id,b.passenger_id) then
    raise exception 'This conversation is unavailable' using errcode='42501'; end if;
  select * into strict r from public.rides where id=b.ride_id;
  if not exists(select 1 from public.profiles p where p.id=p_actor and p.campus_id=r.campus_id and p.university_id=r.university_id) then
    raise exception 'This conversation is unavailable' using errcode='42501'; end if;
  other:=case when p_actor=b.driver_id then b.passenger_id else b.driver_id end;
  own_block:=exists(select 1 from public.user_blocks where blocker_id=p_actor and blocked_id=other);
  blocked:=own_block or exists(select 1 from public.user_blocks where blocker_id=other and blocked_id=p_actor);
  allowed:=sathchalo_private.chat_can_send(p_actor,b.id);
  select coalesce(max(seq),0) into last_seq from public.messages where booking_id=b.id;
  select coalesce((select through_seq from public.chat_reads where booking_id=b.id and user_id=p_actor),0) into read_seq;
  return jsonb_build_object('bookingId',b.id,'rideId',b.ride_id,'origin',r.origin,'destination',r.destination,
    'role',case when p_actor=b.driver_id then 'driver' else 'passenger' end,
    'displayName',coalesce((select full_name from public.profiles where id=other and campus_id=r.campus_id
      and university_id=r.university_id and sathchalo_private.current_student(other)),'Student'),
    'canSend',allowed,'blockedByYou',own_block,'blocked',blocked,
    'reason',case when allowed then 'ready' when blocked then 'blocked' when b.status not in ('pending','confirmed') or r.status not in ('open','in_progress') then 'closed'
      when r.status='in_progress' and p_actor=b.driver_id then 'driving' else 'approval' end,
    'lastSeq',last_seq::text,'readSeq',read_seq::text,
    'unread',(select count(*)::integer from public.messages where booking_id=b.id and seq>read_seq and sender_id<>p_actor),
    'lastBody',(select left(body,140) from public.messages where booking_id=b.id order by seq desc limit 1),
    'lastAt',(select created_at from public.messages where booking_id=b.id order by seq desc limit 1));
end;
$$;
create function sathchalo_private.chat_message_dto(p_message public.messages,p_actor uuid)
returns jsonb language sql immutable set search_path=pg_catalog as $$
  select jsonb_build_object('id',p_message.id,'seq',p_message.seq::text,'clientId',case when p_message.sender_id=p_actor then p_message.client_id else null end,
    'mine',p_message.sender_id=p_actor,'body',p_message.body,'createdAt',p_message.created_at);
$$;
create function sathchalo_private.chat_hint(p_user uuid)
returns void language plpgsql security definer set search_path=pg_catalog as $$
begin
  -- Authorization of a Realtime connection is cached. Never broadcast bodies,
  -- sender IDs, booking IDs, or message IDs; RPC reads reauthorize every time.
  perform realtime.send('{}'::jsonb,'refresh','sathchalo:user:'||p_user::text,true);
exception when others then
  -- Durable message/notification writes survive a disconnected/quota-limited transport.
  null;
end;
$$;
create function public.can_receive_chat_hint(p_topic text)
returns boolean language sql security definer set search_path=pg_catalog as $$
  select auth.uid() is not null and p_topic='sathchalo:user:'||auth.uid()::text and sathchalo_private.current_student(auth.uid());
$$;
create policy sathchalo_private_chat_hints on realtime.messages for select to authenticated using(
  extension='broadcast' and topic='sathchalo:user:'||(select auth.uid())::text and public.can_receive_chat_hint((select realtime.topic())));

create function public.get_chat_context(p_booking_id uuid)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
begin
  perform sathchalo_private.lock_chat_reader(auth.uid());
  return sathchalo_private.chat_context(auth.uid(),p_booking_id);
end;
$$;
create function public.list_chat_messages(p_booking_id uuid,p_after_seq bigint default 0,p_limit integer default 50)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare context jsonb; messages jsonb; last_seq bigint;
begin
  perform sathchalo_private.lock_chat_reader(auth.uid());
  context:=sathchalo_private.chat_context(auth.uid(),p_booking_id);
  if p_after_seq is null or p_after_seq<0 or p_limit is null or p_limit not between 1 and 50 then raise exception 'Check message cursor' using errcode='22023'; end if;
  select coalesce(jsonb_agg(sathchalo_private.chat_message_dto(m,auth.uid()) order by m.seq),'[]'),coalesce(max(m.seq),p_after_seq)
    into messages,last_seq from (select * from public.messages where booking_id=p_booking_id and seq>p_after_seq order by seq limit p_limit) m;
  return jsonb_build_object('context',context,'messages',messages,'hasMore',exists(select 1 from public.messages where booking_id=p_booking_id and seq>last_seq));
end;
$$;
create function public.list_my_chats(p_limit integer default 50)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare result jsonb;
begin
  perform sathchalo_private.lock_chat_reader(auth.uid());
  if p_limit is null or p_limit not between 1 and 50 then raise exception 'Check conversation limit' using errcode='22023'; end if;
  select coalesce(jsonb_agg(sathchalo_private.chat_context(auth.uid(),q.id) order by q.seq desc,q.created_at desc,q.id),'[]') into result from (
    select b.id,b.created_at,coalesce((select max(m.seq) from public.messages m where m.booking_id=b.id),0) seq
    from public.bookings b join public.rides r on r.id=b.ride_id join public.profiles p on p.id=auth.uid() and p.campus_id=r.campus_id and p.university_id=r.university_id
    where auth.uid() in (b.driver_id,b.passenger_id) and (b.status in ('pending','confirmed') or exists(select 1 from public.messages where booking_id=b.id))
    order by seq desc,b.created_at desc,b.id limit p_limit) q;
  return result;
end;
$$;
create function public.send_chat_message(p_booking_id uuid,p_client_id uuid,p_body text)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare actor uuid:=auth.uid(); b public.bookings%rowtype; m public.messages%rowtype; normalized text:=btrim(p_body); other uuid; notification uuid; total integer;
begin
  if actor is null then raise exception 'Sign in to send a message' using errcode='42501'; end if;
  if p_client_id is null or normalized is null or char_length(normalized) not between 1 and 2000 or octet_length(normalized)>8000
    or normalized !~ '[^[:space:]]' or translate(normalized,chr(9)||chr(10),'') ~ '[[:cntrl:]]' then raise exception 'Check message text' using errcode='22023'; end if;
  select * into b from public.bookings where id=p_booking_id;
  if not found or actor not in (b.driver_id,b.passenger_id) then raise exception 'This conversation is unavailable' using errcode='42501'; end if;
  perform sathchalo_private.lock_booking_ride(b.ride_id,b.passenger_id,true);
  select * into b from public.bookings where id=p_booking_id for update;
  other:=case when actor=b.driver_id then b.passenger_id else b.driver_id end;
  perform pg_advisory_xact_lock(hashtextextended('chat:'||least(actor,other)::text||':'||greatest(actor,other)::text,0));
  if not sathchalo_private.chat_can_send(actor,b.id) then raise exception 'Messaging is unavailable for this booking' using errcode='42501'; end if;
  select * into m from public.messages where sender_id=actor and client_id=p_client_id;
  if found then
    if m.booking_id<>b.id or m.body<>normalized then raise exception 'Message ID conflicts with an earlier send' using errcode='23505'; end if;
    return sathchalo_private.chat_message_dto(m,actor);
  end if;
  select message_total into total from sathchalo_private.chat_budget where id=1 for update;
  if total>=5000 or (select count(*) from public.messages where booking_id=b.id)>=200 then raise exception 'Academic chat allowance reached' using errcode='54000'; end if;
  if (select count(*) from public.messages where sender_id=actor and created_at>clock_timestamp()-interval '1 minute')>=30 then
    raise exception 'Wait before sending more messages' using errcode='54000'; end if;
  insert into public.messages(booking_id,sender_id,client_id,body) values(b.id,actor,p_client_id,normalized) returning * into m;
  update sathchalo_private.chat_budget set message_total=message_total+1 where id=1;
  insert into public.notifications(user_id,type,booking_id,ride_id,status) values(other,'message_received',b.id,b.ride_id,b.status)
    on conflict(user_id,booking_id,type) do update set read_at=null,created_at=clock_timestamp(),status=excluded.status returning id into notification;
  insert into sathchalo_private.notification_outbox(notification_id) values(notification) on conflict(notification_id) do update
    set revision=sathchalo_private.notification_outbox.revision+1,dispatched_at=null,available_at=clock_timestamp(),attempts=0;
  perform sathchalo_private.chat_hint(other);perform sathchalo_private.chat_hint(actor);
  return sathchalo_private.chat_message_dto(m,actor);
end;
$$;
create function public.mark_chat_read(p_booking_id uuid,p_through_seq bigint)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare actor uuid:=auth.uid(); b public.bookings%rowtype; result jsonb;
begin
  select * into b from public.bookings where id=p_booking_id;
  if actor is null or not found or actor not in (b.driver_id,b.passenger_id) then raise exception 'This conversation is unavailable' using errcode='42501'; end if;
  perform sathchalo_private.lock_booking_ride(b.ride_id,b.passenger_id,false);
  perform 1 from public.bookings where id=b.id for update;
  perform sathchalo_private.lock_chat_reader(actor);perform sathchalo_private.chat_context(actor,b.id);
  if p_through_seq is null or p_through_seq<0 or (p_through_seq<>0 and not exists(select 1 from public.messages where booking_id=b.id and seq=p_through_seq)) then
    raise exception 'Check the read cursor' using errcode='22023'; end if;
  if p_through_seq=0 then return sathchalo_private.chat_context(actor,b.id); end if;
  insert into public.chat_reads(booking_id,user_id,through_seq) values(b.id,actor,p_through_seq) on conflict(booking_id,user_id)
    do update set through_seq=excluded.through_seq where public.chat_reads.through_seq<excluded.through_seq;
  if not found then return sathchalo_private.chat_context(actor,b.id); end if;
  result:=sathchalo_private.chat_context(actor,b.id);
  if (result->>'unread')::integer=0 then update public.notifications set read_at=clock_timestamp() where user_id=actor and booking_id=b.id and type='message_received'; end if;
  perform sathchalo_private.chat_hint(actor);
  return result;
end;
$$;
create function public.set_chat_block(p_booking_id uuid,p_operation_id uuid,p_blocked boolean)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare actor uuid:=auth.uid(); b public.bookings%rowtype; other uuid; receipt sathchalo_private.chat_block_operations%rowtype;
begin
  if actor is null then raise exception 'Sign in to manage a conversation' using errcode='42501'; end if;
  if p_operation_id is null or p_blocked is null then raise exception 'Check blocking details' using errcode='22023'; end if;
  select * into b from public.bookings where id=p_booking_id;
  if not found or actor not in (b.driver_id,b.passenger_id) then raise exception 'This conversation is unavailable' using errcode='42501'; end if;
  perform sathchalo_private.lock_booking_ride(b.ride_id,b.passenger_id,false);
  perform 1 from public.bookings where id=b.id for update;
  other:=case when actor=b.driver_id then b.passenger_id else b.driver_id end;
  perform pg_advisory_xact_lock(hashtextextended('chat:'||least(actor,other)::text||':'||greatest(actor,other)::text,0));
  select * into receipt from sathchalo_private.chat_block_operations where actor_id=actor and operation_id=p_operation_id;
  if found then
    if receipt.booking_id<>b.id or receipt.target_id<>other or receipt.blocked<>p_blocked then raise exception 'Block operation conflicts with an earlier request' using errcode='23505'; end if;
  else
    perform 1 from sathchalo_private.chat_budget where id=1 for update;
    if (select block_total from sathchalo_private.chat_budget where id=1)>=1000 or
      (select count(*) from sathchalo_private.chat_block_operations where actor_id=actor and created_at>clock_timestamp()-interval '1 minute')>=30 then
      raise exception 'Wait before changing conversation blocks again' using errcode='54000'; end if;
    if p_blocked then insert into public.user_blocks(blocker_id,blocked_id) values(actor,other) on conflict do nothing;
    else delete from public.user_blocks where blocker_id=actor and blocked_id=other; end if;
    insert into sathchalo_private.chat_block_operations(actor_id,operation_id,booking_id,target_id,blocked) values(actor,p_operation_id,b.id,other,p_blocked);
    update sathchalo_private.chat_budget set block_total=block_total+1 where id=1;
    perform sathchalo_private.chat_hint(actor);perform sathchalo_private.chat_hint(other);
  end if;
  return jsonb_build_object('operationId',p_operation_id,'bookingId',b.id,'blocked',exists(select 1 from public.user_blocks where blocker_id=actor and blocked_id=other));
end;
$$;
create function sathchalo_private.refresh_chat_access()
returns trigger language plpgsql security definer set search_path=pg_catalog as $$
declare recipient uuid;
begin
  if tg_table_name='profiles' then
    perform sathchalo_private.chat_hint(new.id);
    for recipient in select distinct case when driver_id=new.id then passenger_id else driver_id end from public.bookings
      where new.id in (driver_id,passenger_id) loop perform sathchalo_private.chat_hint(recipient);end loop;
  else
    perform sathchalo_private.chat_hint(new.driver_id);perform sathchalo_private.chat_hint(new.passenger_id);
  end if;
  return new;
end;
$$;
create trigger chat_profile_access after update of verification_status,verification_valid_until,university_id,campus_id on public.profiles
  for each row execute function sathchalo_private.refresh_chat_access();
create trigger chat_booking_access after update of status on public.bookings for each row when(old.status is distinct from new.status)
  execute function sathchalo_private.refresh_chat_access();
revoke all on function sathchalo_private.lock_chat_reader(uuid),sathchalo_private.chat_can_send(uuid,uuid),sathchalo_private.chat_context(uuid,uuid),
  sathchalo_private.chat_message_dto(public.messages,uuid),sathchalo_private.chat_hint(uuid),sathchalo_private.refresh_chat_access()
  from public,anon,authenticated,service_role;
revoke all on function public.can_receive_chat_hint(text),public.get_chat_context(uuid),public.list_chat_messages(uuid,bigint,integer),
  public.list_my_chats(integer),public.send_chat_message(uuid,uuid,text),public.mark_chat_read(uuid,bigint),public.set_chat_block(uuid,uuid,boolean)
  from public,anon,authenticated,service_role;
grant execute on function public.can_receive_chat_hint(text),public.get_chat_context(uuid),public.list_chat_messages(uuid,bigint,integer),
  public.list_my_chats(integer),public.send_chat_message(uuid,uuid,text),public.mark_chat_read(uuid,bigint),public.set_chat_block(uuid,uuid,boolean) to authenticated;
commit;
