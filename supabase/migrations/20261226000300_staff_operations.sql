-- Campus operations are service-mediated, MFA-bound and reasoned; no hard deletes.
begin;
create function sathchalo_private.can_operate_campus(p_actor uuid,p_mfa boolean,p_campus uuid)
returns boolean language plpgsql security definer set search_path=pg_catalog as $$
begin
  if p_actor is null or p_mfa is distinct from true then return false;end if;
  perform 1 from public.staff_assignments a where a.user_id=p_actor and sathchalo_private.staff_assignment_usable(a)
    and (a.role='system_admin' or a.campus_id=p_campus) for share of a;
  return found;
end;
$$;

create table sathchalo_private.member_controls (
  actor_id uuid not null references auth.users(id),operation_id uuid not null,
  user_id uuid not null references public.profiles(id),campus_id uuid not null references public.campuses(id),
  action text not null check(action in('suspend','restore','revoke_driver','allow_driver_reapply')),
  previous_status public.student_verification_status not null,
  reason text not null check(char_length(reason) between 10 and 1000 and reason !~ '[[:cntrl:]]'),
  result jsonb not null,created_at timestamptz not null default clock_timestamp(),primary key(actor_id,operation_id)
);
alter table sathchalo_private.member_controls enable row level security;
revoke all on sathchalo_private.member_controls from public,anon,authenticated,service_role;

create function sathchalo_private.member_profile_data(p_user uuid)
returns jsonb language sql stable security definer set search_path=pg_catalog as $$
  select jsonb_build_object('id',p.id,'name',p.full_name,'studentNo',p.student_no,'status',p.verification_status,
    'campusId',p.campus_id,'universityId',p.university_id,'validUntil',p.verification_valid_until,
    'driving',(select status from public.driver_credentials where user_id=p.id),
    'vehicles',(select coalesce(jsonb_agg(jsonb_build_object('id',v.id,'model',v.model,'color',v.color,'type',v.vehicle_type,'status',v.status) order by v.created_at),'[]') from public.vehicles v where v.driver_id=p.id),
    'ratingCount',(select count(*) from public.ratings where reviewee_id=p.id),
    'ratingAverage',(select round(avg(score),2) from public.ratings where reviewee_id=p.id),
    'histogram',(select jsonb_agg(jsonb_build_object('score',s,'count',(select count(*) from public.ratings where reviewee_id=p.id and score=s)) order by s desc) from generate_series(1,5)s),
    'reviews',(select coalesce(jsonb_agg(jsonb_build_object('score',r.score,'comment',r.comment,'createdAt',r.created_at) order by r.created_at desc),'[]') from(select score,comment,created_at from public.ratings where reviewee_id=p.id order by created_at desc,id desc limit 10)r),
    'completedRides',(select count(*) from public.rides where driver_id=p.id and status='completed'),
    'cancelledRides',(select count(*) from public.rides where driver_id=p.id and status='cancelled'),
    'completedBookings',(select count(*) from public.bookings where passenger_id=p.id and status='completed'),
    'canControl',false,'canRestore',false) from public.profiles p where p.id=p_user;
$$;
revoke all on function sathchalo_private.member_profile_data(uuid) from public,anon,authenticated,service_role;
create function public.get_my_trip_profile()
returns jsonb language plpgsql stable security definer set search_path=pg_catalog as $$
begin
  if auth.uid() is null then raise exception 'Sign in required' using errcode='42501';end if;
  return sathchalo_private.member_profile_data(auth.uid());
end;
$$;
revoke all on function public.get_my_trip_profile() from public,anon,authenticated,service_role;
grant execute on function public.get_my_trip_profile() to authenticated;

create function public.get_campus_members(p_actor uuid,p_mfa boolean,p_campus uuid,p_query text,p_after uuid)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare rows jsonb;next_id uuid;total integer;
begin
  if not sathchalo_private.can_operate_campus(p_actor,p_mfa,p_campus) then raise exception 'Campus access unavailable' using errcode='42501';end if;
  if p_query is null or char_length(p_query)>80 or p_query ~ '[[:cntrl:]]' then raise exception 'Check search' using errcode='22023';end if;
  with page as(select p.id,p.full_name,p.student_no,p.verification_status,d.status driving
    from public.profiles p left join public.driver_credentials d on d.user_id=p.id
    where p.campus_id=p_campus and (p_after is null or p.id>p_after)
      and (p_query='' or strpos(lower(p.full_name),lower(p_query))>0 or strpos(lower(p.student_no),lower(p_query))>0)
    order by p.id limit 51)
  select coalesce(jsonb_agg(jsonb_build_object('id',id,'name',full_name,'studentNo',student_no,'status',verification_status,'driving',driving) order by id)
    filter(where n<=50),'[]'),max(id::text) filter(where n=50)::uuid,count(*) into rows,next_id,total
    from(select page.*,row_number()over(order by id)n from page) p;
  return jsonb_build_object('items',rows,'next',case when total>50 then next_id else null end);
end;
$$;

create function public.get_campus_member(p_actor uuid,p_mfa boolean,p_user uuid)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare p public.profiles%rowtype;result jsonb;
begin
  select * into p from public.profiles where id=p_user;
  if p.id is null or not sathchalo_private.can_operate_campus(p_actor,p_mfa,p.campus_id) then raise exception 'Member unavailable' using errcode='42501';end if;
  result:=sathchalo_private.member_profile_data(p.id)||jsonb_build_object('canControl',p_actor<>p.id,'canRestore',p_actor<>p.id and exists(select 1 from public.staff_assignments a where a.user_id=p_actor and sathchalo_private.staff_assignment_usable(a) and(a.role='system_admin' or(a.role='coordinator' and a.campus_id=p.campus_id))));
  insert into public.audit_logs(actor_id,action,target_type,target_id,reason) values(p_actor,'staff.member_viewed','profile',p.id,'Campus operational profile; no private identity evidence.');
  return result;
end;
$$;

create function public.control_campus_member(p_actor uuid,p_mfa boolean,p_operation uuid,p_user uuid,p_action text,p_reason text)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare p public.profiles%rowtype;old sathchalo_private.member_controls%rowtype;restriction sathchalo_private.member_controls%rowtype;result jsonb;restored public.student_verification_status;
begin
  if p_actor is null or p_mfa is distinct from true or p_actor=p_user then raise exception 'Member control unavailable' using errcode='42501';end if;
  select * into p from public.profiles where id=p_user for update;
  perform pg_advisory_xact_lock(hashtextextended('sathchalo:staff-roles',0));
  if p.id is null or not sathchalo_private.can_operate_campus(p_actor,p_mfa,p.campus_id) then raise exception 'Member control unavailable' using errcode='42501';end if;
  if p_operation is null or p_action is null or p_action not in('suspend','restore','revoke_driver','allow_driver_reapply') or p_reason is null
    or char_length(btrim(p_reason)) not between 10 and 1000 or p_reason ~ '[[:cntrl:]]' then raise exception 'Explain member action' using errcode='22023';end if;
  select * into old from sathchalo_private.member_controls where actor_id=p_actor and operation_id=p_operation;
  if found then
    if old.user_id<>p_user or old.action<>p_action or old.reason<>btrim(p_reason) then raise exception 'Operation reference conflict' using errcode='23505';end if;
    return old.result;
  end if;
  if (select count(*) from sathchalo_private.member_controls)>=500 then raise exception 'Academic operations allowance reached' using errcode='54000';end if;
  if p_action='suspend' then
    if p.verification_status in('suspended','deactivated') then raise exception 'Account already restricted' using errcode='55000';end if;
    update public.profiles set verification_status='suspended',review_reason='Your university restricted account access. Contact university support.' where id=p.id;
  elsif p_action='restore' then
    if not exists(select 1 from public.staff_assignments a where a.user_id=p_actor and sathchalo_private.staff_assignment_usable(a)
      and (a.role='system_admin' or(a.role='coordinator' and a.campus_id=p.campus_id))) then raise exception 'Restoration unavailable' using errcode='42501';end if;
    select * into restriction from sathchalo_private.member_controls where user_id=p.id and action='suspend' order by created_at desc,operation_id desc limit 1;
    if p.verification_status<>'suspended' or restriction.user_id is null or exists(select 1 from sathchalo_private.moderation_decisions d
      where d.target_id=p.id and d.action='suspend' and d.created_at>=restriction.created_at) then raise exception 'Use the original moderation appeal or review' using errcode='55000';end if;
    if restriction.actor_id<>p_actor and not sathchalo_private.staff_has_scope(p_actor,p_mfa,'system_admin',null) then raise exception 'Only the restricting coordinator or administrator may restore' using errcode='42501';end if;
    restored:=restriction.previous_status;
    if restored='verified' and(p.verification_valid_until is null or p.verification_valid_until<=clock_timestamp()) then restored:='rejected';end if;
    update public.profiles set verification_status=restored,review_reason='Restriction lifted. Renew expired verification before using protected features.' where id=p.id;
  else
    perform 1 from public.driver_credentials where user_id=p.id for update;
    if not found then raise exception 'No driver profile' using errcode='55000';end if;
    if p_action='revoke_driver' then
      update public.driver_credentials set status='revoked',approved_vehicle_types='{}',verified_by=null,verified_at=null where user_id=p.id;
      update public.vehicles set status='revoked',verified_by=null,verified_at=null where driver_id=p.id;
      update public.driver_verification_requests set status='rejected',review_reason='Driver access revoked. Contact university support.' where user_id=p.id and status='pending';
    else
      if not exists(select 1 from public.driver_credentials where user_id=p.id and status in('revoked','suspended')) then raise exception 'Reapplication is not required' using errcode='55000';end if;
      update public.driver_credentials set status='rejected',approved_vehicle_types='{}',verified_by=null,verified_at=null where user_id=p.id;
      update public.vehicles set status='rejected',verified_by=null,verified_at=null where driver_id=p.id and status in('revoked','suspended');
    end if;
  end if;
  result:=jsonb_build_object('id',p.id,'action',p_action,'operationId',p_operation);
  insert into sathchalo_private.member_controls(actor_id,operation_id,user_id,campus_id,action,previous_status,reason,result) values(p_actor,p_operation,p.id,p.campus_id,p_action,p.verification_status,btrim(p_reason),result);
  insert into public.audit_logs(actor_id,action,target_type,target_id,reason) values(p_actor,'staff.member_'||p_action,'profile',p.id,btrim(p_reason));
  return result;
end;
$$;

create function public.get_campus_staff_directory(p_actor uuid,p_mfa boolean,p_campus uuid)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare result jsonb;
begin
  if not sathchalo_private.can_operate_campus(p_actor,p_mfa,p_campus) then raise exception 'Campus staff unavailable' using errcode='42501';end if;
  select coalesce(jsonb_agg(jsonb_build_object('id',a.id,'userId',a.user_id,'role',a.role,'active',a.is_active,'expiresAt',a.expires_at,
    'name',coalesce(d.office_name,'Staff account '||right(a.user_id::text,8)),
    'canEdit',p_actor<>a.user_id and(sathchalo_private.staff_has_scope(p_actor,p_mfa,'system_admin',null)
      or(a.role='university_admin' and sathchalo_private.staff_has_scope(p_actor,p_mfa,'coordinator',p_campus)
        and not exists(select 1 from public.staff_assignments higher where higher.user_id=a.user_id and higher.role in('coordinator','system_admin') and sathchalo_private.staff_assignment_usable(higher))))) order by a.role,a.created_at),'[]') into result
    from public.staff_assignments a left join sathchalo_private.reviewer_support_contacts d on d.assignment_id=a.id
    where a.campus_id=p_campus;
  return result;
end;
$$;

create function public.get_my_staff_notices()
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare result jsonb;
begin
  if auth.uid() is null then raise exception 'Sign in required' using errcode='42501';end if;
  select coalesce(jsonb_agg(jsonb_build_object('action',action,'reason',reason,'createdAt',created_at) order by created_at desc),'[]') into result
    from(select action,reason,created_at from sathchalo_private.member_controls where user_id=auth.uid() order by created_at desc,operation_id desc limit 10)x;
  return result;
end;
$$;
create function public.resolve_member_control(p_actor uuid,p_mfa boolean,p_operation uuid)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare record sathchalo_private.member_controls%rowtype;
begin
  if p_actor is null or p_mfa is distinct from true then raise exception 'Status unavailable' using errcode='42501';end if;
  select * into record from sathchalo_private.member_controls where actor_id=p_actor and operation_id=p_operation;
  if record.user_id is null then
    if not exists(select 1 from public.staff_assignments a where a.user_id=p_actor and sathchalo_private.staff_assignment_usable(a)) then raise exception 'Status unavailable' using errcode='42501';end if;
    return jsonb_build_object('found',false);
  end if;
  if not sathchalo_private.can_operate_campus(p_actor,p_mfa,record.campus_id) then raise exception 'Status unavailable' using errcode='42501';end if;
  return jsonb_build_object('found',true,'result',record.result);
end;
$$;
revoke all on function public.resolve_member_control(uuid,boolean,uuid) from public,anon,authenticated,service_role;
grant execute on function public.resolve_member_control(uuid,boolean,uuid) to service_role;
create or replace function public.get_my_verification_support()
returns jsonb language plpgsql stable security definer set search_path=pg_catalog as $$
declare site uuid;site_name text;university_name text;contacts jsonb;handler text;
begin
  if auth.uid() is null then raise exception 'Sign in required' using errcode='42501';end if;
  select p.campus_id,c.name,u.name into site,site_name,university_name from public.profiles p
    join public.campuses c on c.id=p.campus_id and c.university_id=p.university_id and c.is_active
    join public.universities u on u.id=c.university_id and u.is_active where p.id=auth.uid();
  handler:=case when site is null then null else sathchalo_private.review_route_role(site,auth.uid()) end;
  select coalesce(jsonb_agg(x.contact order by x.priority,x.name),'[]') into contacts from(
    select d.office_name name,case a.role when 'university_admin' then 1 when 'coordinator' then 2 else 3 end priority,
      jsonb_build_object('name',d.office_name,'email',d.email,'phone',d.phone,'location',d.location,'hours',d.office_hours,'role',a.role)contact
    from public.staff_assignments a join sathchalo_private.reviewer_support_contacts d on d.assignment_id=a.id
    where site is not null and sathchalo_private.staff_assignment_usable(a) and d.published
      and (a.campus_id=site or(a.role='system_admin' and handler='system_admin'))
    order by priority,d.office_name,a.id limit 20)x;
  return jsonb_build_object('campusName',site_name,'universityName',university_name,'contacts',contacts,'handledBy',handler,'notices',public.get_my_staff_notices());
end;
$$;
revoke all on function sathchalo_private.can_operate_campus(uuid,boolean,uuid),public.get_campus_members(uuid,boolean,uuid,text,uuid),
  public.get_campus_member(uuid,boolean,uuid),public.control_campus_member(uuid,boolean,uuid,uuid,text,text),
  public.get_campus_staff_directory(uuid,boolean,uuid),public.get_my_staff_notices() from public,anon,authenticated,service_role;
grant execute on function public.get_campus_members(uuid,boolean,uuid,text,uuid),public.get_campus_member(uuid,boolean,uuid),
  public.control_campus_member(uuid,boolean,uuid,uuid,text,text),public.get_campus_staff_directory(uuid,boolean,uuid) to service_role;
grant execute on function public.get_my_staff_notices() to authenticated;
create or replace function public.set_campus_staff(p_actor uuid,p_mfa boolean,p_operation uuid,p_user uuid,p_role text,p_campus uuid,p_active boolean,p_expires timestamptz,p_reason text)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare old sathchalo_private.staff_role_operations%rowtype; payload jsonb; assigned public.staff_assignments%rowtype; university uuid;
begin
  perform pg_advisory_xact_lock(hashtextextended('sathchalo:staff-roles',0));
  if p_user is null or p_user=p_actor or not(sathchalo_private.staff_has_scope(p_actor,p_mfa,'system_admin',null) or (p_role='university_admin' and sathchalo_private.staff_has_scope(p_actor,p_mfa,'coordinator',p_campus) and not exists(select 1 from public.staff_assignments a where a.user_id=p_user and a.role in('coordinator','system_admin') and sathchalo_private.staff_assignment_usable(a)))) then raise exception 'Staff assignment unavailable' using errcode='42501';end if;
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

create or replace function public.resolve_staff_workflow(p_actor uuid,p_mfa boolean,p_operation uuid,p_kind text)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare record_id uuid; campus uuid; state text; active boolean;
begin
  if p_actor is null or p_mfa is distinct from true or p_operation is null or p_kind is null or p_kind not in('report','appeal','staff') then
    raise exception 'Workspace status unavailable' using errcode='42501';end if;
  if p_kind='staff' then
    if not exists(select 1 from public.staff_assignments a where a.user_id=p_actor and a.role in('system_admin','coordinator') and sathchalo_private.staff_assignment_usable(a)) then raise exception 'Workspace status unavailable' using errcode='42501';end if;
    select a.id,a.is_active,a.campus_id into record_id,active,campus from sathchalo_private.staff_role_operations o join public.staff_assignments a on a.id=o.assignment_id
      where o.actor_id=p_actor and o.operation_id=p_operation;
    if record_id is not null and not sathchalo_private.can_operate_campus(p_actor,p_mfa,campus) then raise exception 'Workspace status unavailable' using errcode='42501';end if;
  elsif p_kind='report' then
    select r.id,r.campus_id,r.status into record_id,campus,state from sathchalo_private.moderation_decisions d join public.reports r on r.id=d.report_id
      where d.actor_id=p_actor and d.operation_id=p_operation;
  else
    select a.id,r.campus_id,a.status into record_id,campus,state from sathchalo_private.moderation_appeals a join sathchalo_private.moderation_decisions d on d.id=a.decision_id
      join public.reports r on r.id=d.report_id where a.reviewed_by=p_actor and a.review_operation=p_operation;
  end if;
  if p_kind<>'staff' and ((record_id is not null and not sathchalo_private.can_operate_campus(p_actor,p_mfa,campus))
    or (record_id is null and not exists(select 1 from public.staff_assignments a where a.user_id=p_actor and sathchalo_private.staff_assignment_usable(a)))) then
    raise exception 'Workspace status unavailable' using errcode='42501';end if;
  if record_id is null then return jsonb_build_object('found',false);end if;
  return jsonb_build_object('found',true,'operationId',p_operation,'kind',p_kind,'id',record_id,'status',state,'active',active);
end;
$$;

create or replace function public.get_reviewer_support_contacts(p_actor uuid,p_mfa boolean)
returns jsonb language plpgsql stable security definer set search_path=pg_catalog as $$
declare items jsonb;
begin
  if p_actor is null or p_mfa is distinct from true then raise exception 'Reviewer access required' using errcode='42501';end if;
  select coalesce(jsonb_agg(jsonb_build_object('assignmentId',a.id,'campusName',coalesce(c.name,'All campuses'),'universityName',coalesce(u.name,'SathChalo'),
    'name',coalesce(d.office_name,''),'email',coalesce(d.email,''),'phone',coalesce(d.phone,''),
    'location',coalesce(d.location,''),'hours',coalesce(d.office_hours,''),'published',coalesce(d.published,false)) order by c.name,a.id),'[]'::jsonb)
    into items from public.staff_assignments a left join public.campuses c on c.id=a.campus_id and c.university_id=a.university_id and c.is_active
    left join public.universities u on u.id=c.university_id and u.is_active
    left join sathchalo_private.reviewer_support_contacts d on d.assignment_id=a.id
    where a.user_id=p_actor and sathchalo_private.staff_assignment_usable(a);
  if jsonb_array_length(items)=0 then raise exception 'Reviewer access required' using errcode='42501';end if;
  if jsonb_array_length(items)>120 then raise exception 'Too many assignments' using errcode='54000';end if;
  return items;
end;
$$;

create or replace function public.set_reviewer_support_contact(p_actor uuid,p_mfa boolean,p_assignment uuid,p_name text,
  p_email text,p_phone text,p_location text,p_hours text,p_published boolean)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare assignment public.staff_assignments; changed uuid;
begin
  if p_actor is null or p_mfa is distinct from true then raise exception 'Reviewer access required' using errcode='42501';end if;
  select a.* into assignment from public.staff_assignments a where a.id=p_assignment for update;
  if assignment.id is null or assignment.user_id<>p_actor or assignment.role not in('university_admin','coordinator','system_admin') or not assignment.is_active
    or (assignment.expires_at is not null and assignment.expires_at<=now())
    or (assignment.role<>'system_admin' and not exists(select 1 from public.campuses c join public.universities u on u.id=c.university_id and u.is_active
      where c.id=assignment.campus_id and c.university_id=assignment.university_id and c.is_active))
    then raise exception 'Reviewer access required' using errcode='42501';end if;
  p_name:=btrim(p_name);p_email:=btrim(p_email);p_phone:=btrim(p_phone);p_location:=btrim(p_location);p_hours:=btrim(p_hours);
  if p_name is null or p_email is null or p_phone is null or p_location is null or p_hours is null or p_published is null
    or char_length(p_name) not between 2 and 120 or char_length(p_email)>254 or char_length(p_phone)>24
    or char_length(p_location)>180 or char_length(p_hours)>120
    or concat(p_name,p_email,p_phone,p_location,p_hours) ~ '[[:cntrl:]]'
    or (p_email<>'' and (p_email !~ '^[A-Za-z0-9.!#$%&''*+/=?^_`{|}~-]+@([A-Za-z0-9]([A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z]{2,63}$'
      or split_part(p_email,'@',1) ~ '^\.|\.$|\.\.'))
    or (p_phone<>'' and (p_phone !~ '^\+?[0-9 ()-]{7,24}$' or char_length(regexp_replace(p_phone,'[^0-9]','','g')) not between 7 and 15))
    or (p_published and p_email='' and p_phone='') then raise exception 'Check contact details' using errcode='22023';end if;
  insert into sathchalo_private.reviewer_support_contacts as d(assignment_id,office_name,email,phone,location,office_hours,published)
    values(p_assignment,p_name,p_email,p_phone,p_location,p_hours,p_published)
    on conflict(assignment_id) do update set office_name=excluded.office_name,email=excluded.email,phone=excluded.phone,
      location=excluded.location,office_hours=excluded.office_hours,published=excluded.published,updated_at=clock_timestamp()
    where (d.office_name,d.email,d.phone,d.location,d.office_hours,d.published) is distinct from
      (excluded.office_name,excluded.email,excluded.phone,excluded.location,excluded.office_hours,excluded.published)
    returning assignment_id into changed;
  if changed is not null then
    insert into public.audit_logs(actor_id,action,target_type,target_id)
      values(p_actor,case when p_published then 'support.contact_published' else 'support.contact_hidden' end,'staff_assignment',p_assignment);
  end if;
  return jsonb_build_object('saved',true);
end;
$$;

create or replace function public.get_campus_dashboard(p_actor uuid,p_mfa boolean,p_campus uuid)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare demand jsonb;
begin
  if not (sathchalo_private.staff_has_scope(p_actor,p_mfa,'coordinator',p_campus)
    or sathchalo_private.staff_has_scope(p_actor,p_mfa,'university_admin',p_campus) or sathchalo_private.staff_has_scope(p_actor,p_mfa,'system_admin',null)) then raise exception 'Campus access unavailable' using errcode='42501';end if;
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

create or replace function public.get_report_queue(p_actor uuid,p_mfa boolean,p_campus uuid)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare result jsonb;
begin
  if not sathchalo_private.can_operate_campus(p_actor,p_mfa,p_campus) then raise exception 'Campus access unavailable' using errcode='42501';end if;
  select coalesce(jsonb_agg(jsonb_build_object('id',q.id,'category',q.category,'createdAt',q.created_at) order by q.created_at,q.id),'[]') into result
    from (select * from public.reports where campus_id=p_campus and status='open' and reporter_id<>p_actor and reported_user_id<>p_actor order by created_at,id limit 50) q;
  return result;
end;
$$;

create or replace function public.get_report_detail(p_actor uuid,p_mfa boolean,p_report uuid)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare r public.reports%rowtype; history jsonb;
begin
  select * into r from public.reports where id=p_report;
  if r.id is null or p_actor in(r.reporter_id,r.reported_user_id) or not sathchalo_private.can_operate_campus(p_actor,p_mfa,r.campus_id)
    then raise exception 'Report access unavailable' using errcode='42501';end if;
  select coalesce(jsonb_agg(jsonb_build_object('role',case when x.sender_id=r.reporter_id then 'Reporter' else 'Counterpart' end,'body',x.body,'createdAt',x.created_at) order by x.seq),'[]')
    into history from (select * from public.messages where booking_id=r.booking_id order by seq desc limit 30) x;
  insert into public.audit_logs(actor_id,action,target_type,target_id,reason) values(p_actor,'moderation.case_viewed','report',r.id,'Campus misconduct case and bounded booking messages viewed.');
  return jsonb_build_object('id',r.id,'category',r.category,'details',r.details,'status',r.status,'createdAt',r.created_at,
    'reporter',(select full_name from public.profiles where id=r.reporter_id),'counterpart',(select full_name from public.profiles where id=r.reported_user_id),
    'decision',r.decision,'messages',history);
end;
$$;

create or replace function public.review_report(p_actor uuid,p_mfa boolean,p_report uuid,p_operation uuid,p_action text,p_reason text)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare r public.reports%rowtype; target public.profiles%rowtype; previous sathchalo_private.moderation_decisions%rowtype;
begin
  select * into r from public.reports where id=p_report;
  if r.id is null or p_actor is null or p_actor in(r.reporter_id,r.reported_user_id) then raise exception 'Review unavailable' using errcode='42501';end if;
  select * into strict target from public.profiles where id=r.reported_user_id for update;
  select * into strict r from public.reports where id=p_report for update;
  if not sathchalo_private.can_operate_campus(p_actor,p_mfa,r.campus_id) then raise exception 'Review unavailable' using errcode='42501';end if;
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

create or replace function public.get_appeal_queue(p_actor uuid,p_mfa boolean,p_campus uuid)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare result jsonb;
begin
  if not sathchalo_private.can_operate_campus(p_actor,p_mfa,p_campus) then raise exception 'Campus access unavailable' using errcode='42501';end if;
  select coalesce(jsonb_agg(jsonb_build_object('id',a.id,'action',d.action,'reason',d.reason,'details',a.details,'createdAt',a.created_at) order by a.created_at,a.id),'[]') into result
    from (select * from sathchalo_private.moderation_appeals where status='open' and user_id<>p_actor order by created_at,id limit 200) a
    join sathchalo_private.moderation_decisions d on d.id=a.decision_id join public.reports r on r.id=d.report_id
    where r.campus_id=p_campus and r.reporter_id<>p_actor;
  return result;
end;
$$;

create or replace function public.review_moderation_appeal(p_actor uuid,p_mfa boolean,p_appeal uuid,p_operation uuid,p_accept boolean,p_reason text)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare a sathchalo_private.moderation_appeals%rowtype; d sathchalo_private.moderation_decisions%rowtype; r public.reports%rowtype; target public.profiles%rowtype;
begin
  select * into a from sathchalo_private.moderation_appeals where id=p_appeal;
  if a.id is null or p_actor is null or a.user_id=p_actor then raise exception 'Appeal unavailable' using errcode='42501';end if;
  select * into strict target from public.profiles where id=a.user_id for update;
  select * into strict a from sathchalo_private.moderation_appeals where id=p_appeal for update;
  select * into strict d from sathchalo_private.moderation_decisions where id=a.decision_id;
  select * into strict r from public.reports where id=d.report_id;
  if p_actor=r.reporter_id or target.campus_id<>r.campus_id or not sathchalo_private.can_operate_campus(p_actor,p_mfa,r.campus_id) then raise exception 'Appeal unavailable' using errcode='42501';end if;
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
commit;
