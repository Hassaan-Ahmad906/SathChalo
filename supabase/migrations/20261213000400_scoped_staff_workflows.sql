begin;
create table sathchalo_private.moderation_decisions (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null unique references public.reports(id) on delete restrict,
  actor_id uuid not null references auth.users(id) on delete restrict,
  operation_id uuid not null,
  target_id uuid not null references public.profiles(id) on delete restrict,
  action text not null check(action in('warn','suspend','dismiss')),
  previous_status public.student_verification_status not null,
  reason text not null check(char_length(reason) between 10 and 1000 and reason !~ '[[:cntrl:]]'),
  created_at timestamptz not null default clock_timestamp(),unique(actor_id,operation_id)
);
create table sathchalo_private.moderation_appeals (
  id uuid primary key default gen_random_uuid(),
  decision_id uuid not null unique references sathchalo_private.moderation_decisions(id) on delete restrict,
  user_id uuid not null references public.profiles(id) on delete restrict,
  operation_id uuid not null,
  details text not null check(char_length(details) between 10 and 1000 and details !~ '[[:cntrl:]]'),
  status text not null default 'open' check(status in('open','accepted','denied')),
  review_operation uuid,
  reviewed_by uuid references auth.users(id) on delete restrict,
  reason text,
  reviewed_at timestamptz,
  created_at timestamptz not null default clock_timestamp(),unique(user_id,operation_id),unique(reviewed_by,review_operation),
  check((status='open' and review_operation is null and reviewed_by is null and reason is null and reviewed_at is null)
    or (status<>'open' and review_operation is not null and reviewed_by is not null and reason is not null and char_length(reason) between 10 and 1000 and reviewed_at is not null))
);
create table sathchalo_private.staff_role_operations (
  actor_id uuid not null references auth.users(id) on delete restrict,operation_id uuid not null,
  payload jsonb not null,assignment_id uuid not null references public.staff_assignments(id) on delete restrict,
  created_at timestamptz not null default clock_timestamp(),primary key(actor_id,operation_id)
);
alter table sathchalo_private.moderation_decisions enable row level security;
alter table sathchalo_private.moderation_appeals enable row level security;
alter table sathchalo_private.staff_role_operations enable row level security;
revoke all on sathchalo_private.moderation_decisions,sathchalo_private.moderation_appeals,sathchalo_private.staff_role_operations from public,anon,authenticated,service_role;

create function sathchalo_private.staff_has_scope(p_actor uuid,p_mfa boolean,p_role text,p_campus uuid)
returns boolean language plpgsql security definer set search_path=pg_catalog as $$
begin
  if p_actor is null or p_mfa is distinct from true then return false;end if;
  if p_role='system_admin' then
    perform 1 from public.staff_assignments where user_id=p_actor and role=p_role and is_active
      and (expires_at is null or expires_at>clock_timestamp()) and campus_id is null and university_id is null for share;
  else
    perform 1 from public.staff_assignments a join public.campuses c on c.id=a.campus_id and c.university_id=a.university_id
      join public.universities u on u.id=c.university_id where a.user_id=p_actor and a.role=p_role and a.is_active
      and a.campus_id=p_campus and c.is_active and u.is_active and (a.expires_at is null or a.expires_at>clock_timestamp()) for share of a,c,u;
  end if;
  return found;
end;
$$;
create function public.get_staff_campuses(p_actor uuid,p_mfa boolean,p_role text)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare result jsonb;
begin
  if p_role is null or p_role not in('university_admin','coordinator','system_admin') then raise exception 'Staff access unavailable' using errcode='42501';end if;
  select coalesce(jsonb_agg(jsonb_build_object('id',c.id,'universityId',c.university_id,'name',c.name,'universityName',u.name) order by u.name,c.name),'[]')
    into result from public.campuses c join public.universities u on u.id=c.university_id where c.is_active and u.is_active
      and sathchalo_private.staff_has_scope(p_actor,p_mfa,p_role,c.id);
  return result;
end;
$$;
create function public.get_campus_dashboard(p_actor uuid,p_mfa boolean,p_campus uuid)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare demand jsonb;
begin
  if not (sathchalo_private.staff_has_scope(p_actor,p_mfa,'coordinator',p_campus)
    or sathchalo_private.staff_has_scope(p_actor,p_mfa,'university_admin',p_campus)) then raise exception 'Campus access unavailable' using errcode='42501';end if;
  with grouped as (
    select case when q.latitude is null then 'Unmapped public stops' else
      'Area '||round(q.latitude,1)::text||', '||round(q.longitude,1)::text end area,
      case when extract(hour from r.departure_at at time zone 'Asia/Karachi') between 5 and 10 then 'Morning'
        when extract(hour from r.departure_at at time zone 'Asia/Karachi') between 11 and 16 then 'Afternoon'
        when extract(hour from r.departure_at at time zone 'Asia/Karachi') between 17 and 22 then 'Evening' else 'Night' end period,
      count(*) requests,count(distinct b.passenger_id) students
    from public.bookings b join public.rides r on r.id=b.ride_id join public.pickup_points q on q.id=b.pickup_id
      where r.campus_id=p_campus and b.created_at>clock_timestamp()-interval '30 days' group by 1,2
      having count(distinct b.passenger_id)>=5
  ) select coalesce(jsonb_agg(jsonb_build_object('area',area,'period',period,'requests',requests) order by requests desc,area,period),'[]') into demand from grouped;
  return jsonb_build_object('activeRides',(select count(*) from public.rides where campus_id=p_campus and status in('open','in_progress') and departure_at>clock_timestamp()-interval '1 day'),
    'completedRides',(select count(*) from public.rides where campus_id=p_campus and status='completed' and completed_at>clock_timestamp()-interval '30 days'),
    'cancelledRides',(select count(*) from public.rides where campus_id=p_campus and status='cancelled' and departure_at>clock_timestamp()-interval '30 days'),
    'studentQueue',(select count(*) from public.verification_requests where campus_id=p_campus and status='pending'),
    'driverQueue',(select count(*) from public.driver_verification_requests where campus_id=p_campus and status='pending'),
    'demand',demand,'minimumStudents',5,'windowDays',30);
end;
$$;
create function public.get_report_queue(p_actor uuid,p_mfa boolean,p_campus uuid)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare result jsonb;
begin
  if not sathchalo_private.staff_has_scope(p_actor,p_mfa,'university_admin',p_campus) then raise exception 'Campus access unavailable' using errcode='42501';end if;
  select coalesce(jsonb_agg(jsonb_build_object('id',q.id,'category',q.category,'createdAt',q.created_at) order by q.created_at,q.id),'[]') into result
    from (select * from public.reports where campus_id=p_campus and status='open' and reporter_id<>p_actor and reported_user_id<>p_actor order by created_at,id limit 50) q;
  return result;
end;
$$;
create function public.get_report_detail(p_actor uuid,p_mfa boolean,p_report uuid)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare r public.reports%rowtype; history jsonb;
begin
  select * into r from public.reports where id=p_report;
  if r.id is null or p_actor in(r.reporter_id,r.reported_user_id) or not sathchalo_private.staff_has_scope(p_actor,p_mfa,'university_admin',r.campus_id)
    then raise exception 'Report access unavailable' using errcode='42501';end if;
  select coalesce(jsonb_agg(jsonb_build_object('role',case when x.sender_id=r.reporter_id then 'Reporter' else 'Counterpart' end,'body',x.body,'createdAt',x.created_at) order by x.seq),'[]')
    into history from (select * from public.messages where booking_id=r.booking_id order by seq desc limit 30) x;
  insert into public.audit_logs(actor_id,action,target_type,target_id,reason) values(p_actor,'moderation.case_viewed','report',r.id,'Campus misconduct case and bounded booking messages viewed.');
  return jsonb_build_object('id',r.id,'category',r.category,'details',r.details,'status',r.status,'createdAt',r.created_at,
    'reporter',(select full_name from public.profiles where id=r.reporter_id),'counterpart',(select full_name from public.profiles where id=r.reported_user_id),
    'decision',r.decision,'messages',history);
end;
$$;
create function public.review_report(p_actor uuid,p_mfa boolean,p_report uuid,p_operation uuid,p_action text,p_reason text)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare r public.reports%rowtype; target public.profiles%rowtype; previous sathchalo_private.moderation_decisions%rowtype;
begin
  select * into r from public.reports where id=p_report;
  if r.id is null or p_actor is null or p_actor in(r.reporter_id,r.reported_user_id) then raise exception 'Review unavailable' using errcode='42501';end if;
  select * into strict target from public.profiles where id=r.reported_user_id for update;
  select * into strict r from public.reports where id=p_report for update;
  if not sathchalo_private.staff_has_scope(p_actor,p_mfa,'university_admin',r.campus_id) then raise exception 'Review unavailable' using errcode='42501';end if;
  if p_operation is null or p_action is null or p_action not in('warn','suspend','dismiss') or p_reason is null
    or char_length(btrim(p_reason)) not between 10 and 1000 or p_reason ~ '[[:cntrl:]]' then raise exception 'Choose a decision and explain it' using errcode='22023';end if;
  perform pg_advisory_xact_lock(hashtextextended('sathchalo:moderation',0));
  select * into previous from sathchalo_private.moderation_decisions where actor_id=p_actor and operation_id=p_operation;
  if previous.id is not null then
    if previous.report_id<>r.id or previous.action<>p_action or previous.reason<>btrim(p_reason) then raise exception 'Review reference conflict' using errcode='23505';end if;
    return jsonb_build_object('reportId',r.id,'status',r.status);
  end if;
  if r.status<>'open' then raise exception 'This report was already reviewed' using errcode='55000';end if;
  if p_action<>'dismiss' and target.campus_id<>r.campus_id then raise exception 'The account is outside this campus' using errcode='42501';end if;
  if p_action='suspend' and target.verification_status in('suspended','deactivated') then raise exception 'The account is already restricted' using errcode='55000';end if;
  if p_action='suspend' then update public.profiles set verification_status='suspended',review_reason='Contact your university or appeal from Account support.' where id=target.id;end if;
  insert into sathchalo_private.moderation_decisions(report_id,actor_id,operation_id,target_id,action,previous_status,reason)
    values(r.id,p_actor,p_operation,target.id,p_action,target.verification_status,btrim(p_reason));
  update public.reports set status=case when p_action='dismiss' then 'dismissed' else 'resolved' end,
    decision=btrim(p_reason),reviewed_by=p_actor,reviewed_at=clock_timestamp() where id=r.id returning * into r;
  insert into public.audit_logs(actor_id,action,target_type,target_id,reason) values(p_actor,'moderation.'||p_action,'report',r.id,btrim(p_reason));
  return jsonb_build_object('reportId',r.id,'status',r.status);
end;
$$;
create function public.get_my_moderation()
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare result jsonb;
begin
  if auth.uid() is null then raise exception 'Sign in to view account support' using errcode='42501';end if;
  select coalesce(jsonb_agg(jsonb_build_object('id',d.id,'action',d.action,'reason',d.reason,'createdAt',d.created_at,
    'canAppeal',a.id is null and d.created_at>clock_timestamp()-interval '30 days',
    'appealStatus',a.status,'appealDecision',a.reason,'appealOperationId',a.operation_id) order by d.created_at desc,d.id),'[]') into result
    from (select * from sathchalo_private.moderation_decisions where target_id=auth.uid() and action<>'dismiss' order by created_at desc,id limit 20) d
    left join sathchalo_private.moderation_appeals a on a.decision_id=d.id;
  return result;
end;
$$;
create function public.submit_moderation_appeal(p_decision uuid,p_operation uuid,p_details text)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare actor uuid:=auth.uid(); d sathchalo_private.moderation_decisions%rowtype; old sathchalo_private.moderation_appeals%rowtype;
begin
  select * into d from sathchalo_private.moderation_decisions where id=p_decision and target_id=actor and action<>'dismiss' for share;
  if d.id is null or d.created_at<clock_timestamp()-interval '30 days' then raise exception 'Appeal unavailable; contact your university' using errcode='42501';end if;
  if p_operation is null or p_details is null or char_length(btrim(p_details)) not between 10 and 1000 or p_details ~ '[[:cntrl:]]' then raise exception 'Describe your appeal in 10 to 1000 characters' using errcode='22023';end if;
  perform pg_advisory_xact_lock(hashtextextended('sathchalo:appeals',0));
  select * into old from sathchalo_private.moderation_appeals where user_id=actor and operation_id=p_operation;
  if old.id is not null then
    if old.decision_id<>d.id or old.details<>btrim(p_details) then raise exception 'Appeal reference conflict' using errcode='23505';end if;
    return jsonb_build_object('id',old.id,'status',old.status);
  end if;
  insert into sathchalo_private.moderation_appeals(decision_id,user_id,operation_id,details) values(d.id,actor,p_operation,btrim(p_details)) returning * into old;
  insert into public.audit_logs(actor_id,action,target_type,target_id,reason) values(actor,'moderation.appeal_submitted','moderation_decision',d.id,'Account holder requested a private review.');
  return jsonb_build_object('id',old.id,'status',old.status);
end;
$$;
create function public.get_appeal_queue(p_actor uuid,p_mfa boolean,p_campus uuid)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare result jsonb;
begin
  if not sathchalo_private.staff_has_scope(p_actor,p_mfa,'university_admin',p_campus) then raise exception 'Campus access unavailable' using errcode='42501';end if;
  select coalesce(jsonb_agg(jsonb_build_object('id',a.id,'action',d.action,'reason',d.reason,'details',a.details,'createdAt',a.created_at) order by a.created_at,a.id),'[]') into result
    from (select * from sathchalo_private.moderation_appeals where status='open' and user_id<>p_actor order by created_at,id limit 200) a
    join sathchalo_private.moderation_decisions d on d.id=a.decision_id join public.reports r on r.id=d.report_id
    where r.campus_id=p_campus and r.reporter_id<>p_actor;
  return result;
end;
$$;
create function public.review_moderation_appeal(p_actor uuid,p_mfa boolean,p_appeal uuid,p_operation uuid,p_accept boolean,p_reason text)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare a sathchalo_private.moderation_appeals%rowtype; d sathchalo_private.moderation_decisions%rowtype; r public.reports%rowtype; target public.profiles%rowtype;
begin
  select * into a from sathchalo_private.moderation_appeals where id=p_appeal;
  if a.id is null or p_actor is null or a.user_id=p_actor then raise exception 'Appeal unavailable' using errcode='42501';end if;
  select * into strict target from public.profiles where id=a.user_id for update;
  select * into strict a from sathchalo_private.moderation_appeals where id=p_appeal for update;
  select * into strict d from sathchalo_private.moderation_decisions where id=a.decision_id;
  select * into strict r from public.reports where id=d.report_id;
  if p_actor=r.reporter_id or target.campus_id<>r.campus_id or not sathchalo_private.staff_has_scope(p_actor,p_mfa,'university_admin',r.campus_id) then raise exception 'Appeal unavailable' using errcode='42501';end if;
  if p_operation is null or p_accept is null or p_reason is null or char_length(btrim(p_reason)) not between 10 and 1000 or p_reason ~ '[[:cntrl:]]' then raise exception 'Explain the appeal decision' using errcode='22023';end if;
  if a.status<>'open' then
    if a.reviewed_by=p_actor and a.review_operation=p_operation and (a.status='accepted')=p_accept and a.reason=btrim(p_reason) then
      return jsonb_build_object('id',a.id,'status',a.status);end if;
    raise exception 'The appeal was already reviewed' using errcode='23505';
  end if;
  if p_accept and d.action='suspend' and target.verification_status='suspended' and not exists(
    select 1 from sathchalo_private.moderation_decisions newer where newer.target_id=target.id and newer.action='suspend' and newer.created_at>d.created_at) then
    update public.profiles set verification_status=case when d.previous_status='verified' and verification_valid_until<=clock_timestamp()
      then 'rejected'::public.student_verification_status else d.previous_status end,
      review_reason='Appeal accepted. Renew verification if your approval has expired.' where id=target.id;
  end if;
  update sathchalo_private.moderation_appeals set status=case when p_accept then 'accepted' else 'denied' end,
    review_operation=p_operation,reviewed_by=p_actor,reason=btrim(p_reason),reviewed_at=clock_timestamp() where id=a.id returning * into a;
  insert into public.audit_logs(actor_id,action,target_type,target_id,reason) values(p_actor,'moderation.appeal_'||a.status,'moderation_appeal',a.id,btrim(p_reason));
  return jsonb_build_object('id',a.id,'status',a.status);
end;
$$;
create function public.get_system_staff(p_actor uuid,p_mfa boolean)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
begin
  if not sathchalo_private.staff_has_scope(p_actor,p_mfa,'system_admin',null) then raise exception 'System administration unavailable' using errcode='42501';end if;
  return jsonb_build_object('assignments',(select coalesce(jsonb_agg(jsonb_build_object('id',a.id,'userId',a.user_id,'role',a.role,'campusId',a.campus_id,'active',a.is_active,'expiresAt',a.expires_at) order by a.created_at desc,a.id),'[]')
    from (select * from public.staff_assignments order by created_at desc,id limit 120) a),
    'audit',(select coalesce(jsonb_agg(jsonb_build_object('id',l.id,'actorId',l.actor_id,'action',l.action,'targetType',l.target_type,'targetId',l.target_id,'reason',l.reason,'createdAt',l.created_at) order by l.created_at desc,l.id),'[]')
    from (select * from public.audit_logs order by created_at desc,id limit 100) l));
end;
$$;
create function public.set_campus_staff(p_actor uuid,p_mfa boolean,p_operation uuid,p_user uuid,p_role text,p_campus uuid,p_active boolean,p_expires timestamptz,p_reason text)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare old sathchalo_private.staff_role_operations%rowtype; payload jsonb; assigned public.staff_assignments%rowtype; university uuid;
begin
  perform pg_advisory_xact_lock(hashtextextended('sathchalo:staff-roles',0));
  if not sathchalo_private.staff_has_scope(p_actor,p_mfa,'system_admin',null) or p_user is null or p_user=p_actor then raise exception 'Staff assignment unavailable' using errcode='42501';end if;
  if p_operation is null or p_role is null or p_role not in('university_admin','coordinator') or p_active is null or p_reason is null
    or char_length(btrim(p_reason)) not between 10 and 1000 or p_reason ~ '[[:cntrl:]]'
    or p_expires is null or not isfinite(p_expires) or p_expires<=clock_timestamp() or p_expires>clock_timestamp()+interval '90 days' then
    raise exception 'Choose a campus role, expiry within 90 days and a reason' using errcode='22023';end if;
  select c.university_id into university from public.campuses c join public.universities u on u.id=c.university_id where c.id=p_campus and c.is_active and u.is_active for share of c,u;
  if university is null or not exists(select 1 from auth.users u where u.id=p_user and to_jsonb(u)->>'email_confirmed_at' is not null)
    or exists(select 1 from public.profiles where id=p_user) then raise exception 'Use a separate confirmed staff account and active campus' using errcode='42501';end if;
  payload:=jsonb_build_object('user',p_user,'role',p_role,'campus',p_campus,'active',p_active,'expires',p_expires,'reason',btrim(p_reason));
  select * into old from sathchalo_private.staff_role_operations where actor_id=p_actor and operation_id=p_operation;
  if old.assignment_id is not null then
    if old.payload<>payload then raise exception 'Assignment reference conflict' using errcode='23505';end if;
    select * into strict assigned from public.staff_assignments where id=old.assignment_id;
    return jsonb_build_object('id',assigned.id,'active',assigned.is_active);
  end if;
  if (select count(*) from sathchalo_private.staff_role_operations)>=500 then raise exception 'Academic staff-change allowance reached' using errcode='54000';end if;
  if not exists(select 1 from public.staff_assignments where user_id=p_user and role=p_role and campus_id=p_campus)
    and (select count(*) from public.staff_assignments)>=120 then raise exception 'Academic staff allowance reached' using errcode='54000';end if;
  insert into public.staff_assignments(user_id,role,university_id,campus_id,is_active,expires_at) values(p_user,p_role,university,p_campus,p_active,p_expires)
    on conflict(user_id,role,campus_id) do update set is_active=excluded.is_active,expires_at=excluded.expires_at returning * into assigned;
  insert into sathchalo_private.staff_role_operations(actor_id,operation_id,payload,assignment_id) values(p_actor,p_operation,payload,assigned.id);
  insert into public.audit_logs(actor_id,action,target_type,target_id,reason) values(p_actor,'staff.assignment_changed','staff_assignment',assigned.id,btrim(p_reason));
  return jsonb_build_object('id',assigned.id,'active',assigned.is_active);
end;
$$;
create function public.resolve_staff_workflow(p_actor uuid,p_mfa boolean,p_operation uuid,p_kind text)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare record_id uuid; campus uuid; state text; active boolean;
begin
  if p_actor is null or p_mfa is distinct from true or p_operation is null or p_kind is null or p_kind not in('report','appeal','staff') then
    raise exception 'Workspace status unavailable' using errcode='42501';end if;
  if p_kind='staff' then
    if not sathchalo_private.staff_has_scope(p_actor,p_mfa,'system_admin',null) then raise exception 'Workspace status unavailable' using errcode='42501';end if;
    select a.id,a.is_active into record_id,active from sathchalo_private.staff_role_operations o join public.staff_assignments a on a.id=o.assignment_id
      where o.actor_id=p_actor and o.operation_id=p_operation;
  elsif p_kind='report' then
    select r.id,r.campus_id,r.status into record_id,campus,state from sathchalo_private.moderation_decisions d join public.reports r on r.id=d.report_id
      where d.actor_id=p_actor and d.operation_id=p_operation;
  else
    select a.id,r.campus_id,a.status into record_id,campus,state from sathchalo_private.moderation_appeals a join sathchalo_private.moderation_decisions d on d.id=a.decision_id
      join public.reports r on r.id=d.report_id where a.reviewed_by=p_actor and a.review_operation=p_operation;
  end if;
  if p_kind<>'staff' and ((record_id is not null and not sathchalo_private.staff_has_scope(p_actor,p_mfa,'university_admin',campus))
    or (record_id is null and jsonb_array_length(public.get_staff_campuses(p_actor,p_mfa,'university_admin'))=0)) then
    raise exception 'Workspace status unavailable' using errcode='42501';end if;
  if record_id is null then return jsonb_build_object('found',false);end if;
  return jsonb_build_object('found',true,'operationId',p_operation,'kind',p_kind,'id',record_id,'status',state,'active',active);
end;
$$;
revoke all on function public.resolve_staff_workflow(uuid,boolean,uuid,text) from public,anon,authenticated,service_role;
grant execute on function public.resolve_staff_workflow(uuid,boolean,uuid,text) to service_role;
revoke all on function sathchalo_private.staff_has_scope(uuid,boolean,text,uuid),
  public.get_staff_campuses(uuid,boolean,text),public.get_campus_dashboard(uuid,boolean,uuid),public.get_report_queue(uuid,boolean,uuid),
  public.get_report_detail(uuid,boolean,uuid),public.review_report(uuid,boolean,uuid,uuid,text,text),public.get_my_moderation(),
  public.submit_moderation_appeal(uuid,uuid,text),public.get_appeal_queue(uuid,boolean,uuid),public.review_moderation_appeal(uuid,boolean,uuid,uuid,boolean,text),
  public.get_system_staff(uuid,boolean),public.set_campus_staff(uuid,boolean,uuid,uuid,text,uuid,boolean,timestamptz,text) from public,anon,authenticated,service_role;
grant execute on function public.get_my_moderation(),public.submit_moderation_appeal(uuid,uuid,text) to authenticated;
grant execute on function public.get_staff_campuses(uuid,boolean,text),public.get_campus_dashboard(uuid,boolean,uuid),public.get_report_queue(uuid,boolean,uuid),
  public.get_report_detail(uuid,boolean,uuid),public.review_report(uuid,boolean,uuid,uuid,text,text),public.get_appeal_queue(uuid,boolean,uuid),
  public.review_moderation_appeal(uuid,boolean,uuid,uuid,boolean,text),public.get_system_staff(uuid,boolean),
  public.set_campus_staff(uuid,boolean,uuid,uuid,text,uuid,boolean,timestamptz,text) to service_role;
commit;
