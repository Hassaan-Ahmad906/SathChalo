begin;
create table public.ratings (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete restrict,
  reviewer_id uuid not null references public.profiles(id) on delete restrict,
  reviewee_id uuid not null references public.profiles(id) on delete restrict,
  operation_id uuid not null,
  score integer not null check(score between 1 and 5),
  comment text check(comment is null or (char_length(comment) between 1 and 500 and octet_length(comment)<=2000 and comment !~ '[[:cntrl:]]')),
  created_at timestamptz not null default clock_timestamp(),
  check(reviewer_id<>reviewee_id),unique(booking_id,reviewer_id),unique(reviewer_id,operation_id)
);
create index ratings_recipient on public.ratings(reviewee_id);
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete restrict,
  reporter_id uuid not null references public.profiles(id) on delete restrict,
  reported_user_id uuid not null references public.profiles(id) on delete restrict,
  campus_id uuid not null references public.campuses(id) on delete restrict,
  operation_id uuid not null,
  category text not null check(category in('unsafe_driving','harassment','misconduct','no_show','other')),
  details text not null check(char_length(details) between 10 and 1000 and octet_length(details)<=4000 and details !~ '[[:cntrl:]]'),
  status text not null default 'open' check(status in('open','resolved','dismissed')),
  decision text check(decision is null or (char_length(decision) between 10 and 1000 and decision !~ '[[:cntrl:]]')),
  reviewed_by uuid references auth.users(id) on delete restrict,
  reviewed_at timestamptz,
  created_at timestamptz not null default clock_timestamp(),
  check(reporter_id<>reported_user_id),unique(booking_id,reporter_id),unique(reporter_id,operation_id),
  check((status='open' and reviewed_by is null and reviewed_at is null and decision is null)
    or (status<>'open' and reviewed_by is not null and reviewed_at is not null and decision is not null))
);
create index reports_queue on public.reports(campus_id,status,created_at,id);
alter table public.ratings enable row level security;
alter table public.reports enable row level security;
revoke all on public.ratings,public.reports from public,anon,authenticated,service_role;

create function sathchalo_private.feedback_booking(p_actor uuid,p_booking uuid)
returns public.bookings language plpgsql security definer set search_path=pg_catalog as $$
declare b public.bookings%rowtype;
begin
  perform sathchalo_private.lock_chat_reader(p_actor);
  -- Match the trip writer's ride-before-booking lock order.
  perform 1 from public.rides r join public.bookings x on x.ride_id=r.id where x.id=p_booking for share of r;
  select * into b from public.bookings where id=p_booking for share;
  if b.id is null or p_actor not in(b.driver_id,b.passenger_id) or not exists(
    select 1 from public.rides r join public.profiles p on p.id=p_actor where r.id=b.ride_id
      and p.campus_id=r.campus_id and p.university_id=r.university_id) then
    raise exception 'This trip feedback is unavailable' using errcode='42501';end if;
  return b;
end;
$$;
create function sathchalo_private.feedback_can_rate(p_actor uuid,p_booking public.bookings)
returns boolean language sql stable security definer set search_path=pg_catalog as $$
  select p_booking.status='completed' and exists(select 1 from public.rides where id=p_booking.ride_id and status='completed')
    and sathchalo_private.current_student(p_booking.driver_id) and sathchalo_private.current_student(p_booking.passenger_id)
    and exists(select 1 from public.profiles a join public.profiles b on a.campus_id=b.campus_id and a.university_id=b.university_id
      join public.rides r on r.id=p_booking.ride_id and r.campus_id=a.campus_id and r.university_id=a.university_id
      where a.id=p_booking.driver_id and b.id=p_booking.passenger_id)
    and not exists(select 1 from public.user_blocks where (blocker_id=p_booking.driver_id and blocked_id=p_booking.passenger_id)
      or (blocker_id=p_booking.passenger_id and blocked_id=p_booking.driver_id));
$$;
create function public.get_trip_feedback(p_booking_id uuid)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare actor uuid:=auth.uid(); b public.bookings%rowtype; other uuid; rated public.ratings%rowtype; reported public.reports%rowtype;
begin
  b:=sathchalo_private.feedback_booking(actor,p_booking_id);
  other:=case when actor=b.driver_id then b.passenger_id else b.driver_id end;
  select * into rated from public.ratings where booking_id=b.id and reviewer_id=actor;
  select * into reported from public.reports where booking_id=b.id and reporter_id=actor;
  return jsonb_build_object('bookingId',b.id,'rideId',b.ride_id,'displayName',(select full_name from public.profiles where id=other),
    'canRate',rated.id is null and sathchalo_private.feedback_can_rate(actor,b),'canReport',reported.id is null,
    'rating',case when rated.id is null then null else jsonb_build_object('operationId',rated.operation_id,'score',rated.score,'comment',rated.comment) end,
    'report',case when reported.id is null then null else jsonb_build_object('id',reported.id,'status',reported.status,
      'operationId',reported.operation_id,'category',reported.category,'details',reported.details,'decision',reported.decision) end);
end;
$$;
create function public.submit_rating(p_booking_id uuid,p_operation_id uuid,p_score integer,p_comment text default null)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare actor uuid:=auth.uid(); b public.bookings%rowtype; old public.ratings%rowtype; value text:=nullif(btrim(p_comment),''); other uuid;
begin
  b:=sathchalo_private.feedback_booking(actor,p_booking_id);
  if p_operation_id is null or p_score is null or p_score not between 1 and 5 or (value is not null and
    (char_length(value)>500 or octet_length(value)>2000 or value ~ '[[:cntrl:]]')) then
    raise exception 'Choose one to five stars and a short comment' using errcode='22023';end if;
  perform pg_advisory_xact_lock(hashtextextended('sathchalo:feedback',0));
  select * into old from public.ratings where reviewer_id=actor and operation_id=p_operation_id;
  if old.id is not null then
    if old.booking_id<>b.id or old.score<>p_score or old.comment is distinct from value then
      raise exception 'This feedback reference was already used' using errcode='23505';end if;
    return public.get_trip_feedback(b.id);
  end if;
  if not sathchalo_private.feedback_can_rate(actor,b) then raise exception 'Ratings are available after an eligible completed trip' using errcode='42501';end if;
  if exists(select 1 from public.ratings where booking_id=b.id and reviewer_id=actor) then
    raise exception 'You already rated this trip' using errcode='23505';end if;
  if (select count(*) from public.ratings)>=200 then raise exception 'Academic feedback allowance reached' using errcode='54000';end if;
  other:=case when actor=b.driver_id then b.passenger_id else b.driver_id end;
  insert into public.ratings(booking_id,reviewer_id,reviewee_id,operation_id,score,comment) values(b.id,actor,other,p_operation_id,p_score,value);
  insert into public.audit_logs(actor_id,action,target_type,target_id,reason) values(actor,'feedback.rating_submitted','booking',b.id,'Completed-trip rating submitted.');
  return public.get_trip_feedback(b.id);
end;
$$;
create function public.submit_report(p_booking_id uuid,p_operation_id uuid,p_category text,p_details text)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare actor uuid:=auth.uid(); b public.bookings%rowtype; old public.reports%rowtype; value text:=btrim(p_details); other uuid;
begin
  b:=sathchalo_private.feedback_booking(actor,p_booking_id);
  if p_operation_id is null or p_category is null or p_category not in('unsafe_driving','harassment','misconduct','no_show','other')
    or value is null or char_length(value) not between 10 and 1000 or octet_length(value)>4000 or value ~ '[[:cntrl:]]' then
    raise exception 'Choose a reason and describe what happened' using errcode='22023';end if;
  perform pg_advisory_xact_lock(hashtextextended('sathchalo:feedback',0));
  select * into old from public.reports where reporter_id=actor and operation_id=p_operation_id;
  if old.id is not null then
    if old.booking_id<>b.id or old.category<>p_category or old.details<>value then
      raise exception 'This report reference was already used' using errcode='23505';end if;
    return public.get_trip_feedback(b.id);
  end if;
  if exists(select 1 from public.reports where booking_id=b.id and reporter_id=actor) then
    raise exception 'Your report for this trip is already recorded' using errcode='23505';end if;
  if (select count(*) from public.reports where reporter_id=actor and created_at>clock_timestamp()-interval '1 day')>=3
    or (select count(*) from public.reports)>=200 then raise exception 'Report allowance reached; contact your university for urgent help' using errcode='54000';end if;
  other:=case when actor=b.driver_id then b.passenger_id else b.driver_id end;
  insert into public.reports(booking_id,reporter_id,reported_user_id,campus_id,operation_id,category,details)
    select b.id,actor,other,r.campus_id,p_operation_id,p_category,value from public.rides r where r.id=b.ride_id;
  insert into public.audit_logs(actor_id,action,target_type,target_id,reason) values(actor,'feedback.report_submitted','booking',b.id,'Private trip report submitted.');
  return public.get_trip_feedback(b.id);
end;
$$;
revoke all on function sathchalo_private.feedback_booking(uuid,uuid),sathchalo_private.feedback_can_rate(uuid,public.bookings),
  public.get_trip_feedback(uuid),public.submit_rating(uuid,uuid,integer,text),public.submit_report(uuid,uuid,text,text) from public,anon,authenticated,service_role;
grant execute on function public.get_trip_feedback(uuid),public.submit_rating(uuid,uuid,integer,text),public.submit_report(uuid,uuid,text,text) to authenticated;
commit;
