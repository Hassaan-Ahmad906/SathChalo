-- Owner-approved staff escalation. No role is silently granted or auto-approved.
begin;

create function sathchalo_private.staff_assignment_usable(a public.staff_assignments)
returns boolean language sql volatile security definer set search_path=pg_catalog as $$
  select a.is_active and (a.expires_at is null or a.expires_at>clock_timestamp())
    and exists(select 1 from auth.users u where u.id=a.user_id
      and (not(to_jsonb(u)?'email_confirmed_at') or to_jsonb(u)->>'email_confirmed_at' is not null)
      and to_jsonb(u)->>'deleted_at' is null
      and coalesce((to_jsonb(u)->>'banned_until')::timestamptz,'-infinity')<=clock_timestamp())
    and ((a.role='system_admin' and a.campus_id is null and a.university_id is null)
      or (a.role in('university_admin','coordinator') and exists(
        select 1 from public.campuses c join public.universities u on u.id=c.university_id
        where c.id=a.campus_id and c.university_id=a.university_id and c.is_active and u.is_active)));
$$;

create function sathchalo_private.review_route_role(p_campus uuid,p_subject uuid)
returns text language sql volatile security definer set search_path=pg_catalog as $$
  select case when exists(select 1 from public.staff_assignments a where a.campus_id=p_campus
    and a.user_id is distinct from p_subject and a.role='university_admin' and sathchalo_private.staff_assignment_usable(a)) then 'university_admin'
  when exists(select 1 from public.staff_assignments a where a.campus_id=p_campus
    and a.user_id is distinct from p_subject and a.role='coordinator' and sathchalo_private.staff_assignment_usable(a)) then 'coordinator'
  else 'system_admin' end;
$$;

create function sathchalo_private.can_review_application(p_actor uuid,p_mfa boolean,p_campus uuid,p_subject uuid)
returns boolean language plpgsql security definer set search_path=pg_catalog as $$
declare route text;
begin
  if p_actor is null or p_mfa is distinct from true or p_campus is null or p_actor=p_subject then return false;end if;
  -- Serializes absence checks with the only application staff-assignment writer.
  perform pg_advisory_xact_lock(hashtextextended('sathchalo:staff-roles',0));
  perform 1 from public.campuses c join public.universities u on u.id=c.university_id
    where c.id=p_campus and c.is_active and u.is_active for share of c,u;
  if not found then return false;end if;
  route:=sathchalo_private.review_route_role(p_campus,p_subject);
  perform 1 from public.staff_assignments a where a.user_id=p_actor and sathchalo_private.staff_assignment_usable(a)
    and ((a.campus_id=p_campus and a.role='university_admin')
      or (a.campus_id=p_campus and a.role='coordinator' and route='coordinator')
      or (a.role='system_admin' and route='system_admin')) for share of a;
  return found;
end;
$$;

create function public.get_staff_coverage(p_actor uuid,p_mfa boolean)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare result jsonb;
begin
  if p_actor is null or p_mfa is distinct from true or not exists(select 1 from public.staff_assignments a
    where a.user_id=p_actor and sathchalo_private.staff_assignment_usable(a)) then raise exception 'Staff access unavailable' using errcode='42501';end if;
  perform pg_advisory_xact_lock(hashtextextended('sathchalo:staff-roles',0));
  select coalesce(jsonb_agg(jsonb_build_object('id',c.id,'universityId',c.university_id,'name',c.name,'universityName',u.name,
    'canReview',sathchalo_private.can_review_application(p_actor,p_mfa,c.id,null) or exists(select 1 from public.verification_requests r where r.campus_id=c.id and r.status='pending' and sathchalo_private.can_review_application(p_actor,p_mfa,c.id,r.user_id)) or exists(select 1 from public.driver_verification_requests r where r.campus_id=c.id and r.status='pending' and sathchalo_private.can_review_application(p_actor,p_mfa,c.id,r.user_id)),
    'canManageStaff',exists(select 1 from public.staff_assignments a where a.user_id=p_actor and sathchalo_private.staff_assignment_usable(a) and (a.role='system_admin' or (a.role='coordinator' and a.campus_id=c.id))),
    'reviewers',(select count(*) from public.staff_assignments a where a.campus_id=c.id and a.role='university_admin' and sathchalo_private.staff_assignment_usable(a)),
    'coordinators',(select count(*) from public.staff_assignments a where a.campus_id=c.id and a.role='coordinator' and sathchalo_private.staff_assignment_usable(a)),
    'students',(select count(*) from public.verification_requests r where r.campus_id=c.id and r.status='pending'),
    'drivers',(select count(*) from public.driver_verification_requests r where r.campus_id=c.id and r.status='pending'),
    'coordinatorQueue',(select count(*) from public.verification_requests r where r.campus_id=c.id and r.status='pending' and sathchalo_private.review_route_role(c.id,r.user_id)='coordinator')
      +(select count(*) from public.driver_verification_requests r where r.campus_id=c.id and r.status='pending' and sathchalo_private.review_route_role(c.id,r.user_id)='coordinator'),
    'adminQueue',(select count(*) from public.verification_requests r where r.campus_id=c.id and r.status='pending' and sathchalo_private.review_route_role(c.id,r.user_id)='system_admin')
      +(select count(*) from public.driver_verification_requests r where r.campus_id=c.id and r.status='pending' and sathchalo_private.review_route_role(c.id,r.user_id)='system_admin')) order by u.name,c.name),'[]')
    into result from public.campuses c join public.universities u on u.id=c.university_id where c.is_active and u.is_active
      and exists(select 1 from public.staff_assignments a where a.user_id=p_actor and sathchalo_private.staff_assignment_usable(a)
        and (a.role='system_admin' or a.campus_id=c.id));
  return result;
end;
$$;

revoke all on function sathchalo_private.staff_assignment_usable(public.staff_assignments),
  sathchalo_private.review_route_role(uuid,uuid),sathchalo_private.can_review_application(uuid,boolean,uuid,uuid),
  public.get_staff_coverage(uuid,boolean) from public,anon,authenticated,service_role;
grant execute on function public.get_staff_coverage(uuid,boolean) to service_role;

-- Review interfaces below retain all existing evidence, consent, revision,
-- expiry, self-review and idempotency checks. Only the authority predicate changes.
create or replace function public.review_student_verification(
  p_operation_id uuid, p_request_id uuid, p_reviewer_id uuid, p_mfa_verified boolean,
  p_decision text, p_reason_code text, p_checks jsonb,
  p_card_back_required boolean, p_valid_until timestamptz
) returns uuid language plpgsql security definer set search_path = pg_catalog as $$
declare
  request_row public.verification_requests%rowtype;
  profile_row public.profiles%rowtype;
  previous sathchalo_private.student_review_decisions%rowtype;
  required_checks text[] := array['identity_matches','enrollment_confirmed','email_checked','address_confirmed','student_card_current','evidence_readable'];
  student_reason text;
begin
  if p_mfa_verified is distinct from true or p_operation_id is null or p_request_id is null or p_reviewer_id is null then
    raise exception 'Review is not authorized' using errcode = '42501';
  end if;
  select * into request_row from public.verification_requests where id = p_request_id;
  if not found or request_row.user_id = p_reviewer_id then
    raise exception 'Review is not authorized' using errcode = '42501';
  end if;
  -- Match submission/abort lock order: profile first, then request.
  select * into profile_row from public.profiles where id = request_row.user_id for update;
  select * into request_row from public.verification_requests where id = p_request_id for update;
  if profile_row.university_id <> request_row.university_id or profile_row.campus_id <> request_row.campus_id then
    raise exception 'Review is not authorized' using errcode = '42501';
  end if;
  if not sathchalo_private.can_review_application(p_reviewer_id,p_mfa_verified,request_row.campus_id,request_row.user_id) then
    raise exception 'Review is not authorized' using errcode = '42501'; end if;

  if p_decision is null or p_decision not in ('verified', 'rejected') or p_checks is null or jsonb_typeof(p_checks) <> 'object' then
    raise exception 'Check the review decision' using errcode = '22023';
  end if;
  if exists (select 1 from jsonb_each(p_checks) item
    where not (item.key = any(required_checks)) or jsonb_typeof(item.value) <> 'boolean') then
    raise exception 'Check the review confirmations' using errcode = '22023';
  end if;
  if p_decision = 'verified' then
    if p_reason_code is not null or p_valid_until is null or p_valid_until <= clock_timestamp()
      or p_card_back_required is null or exists (
        select 1 from unnest(required_checks) required(check_name) where p_checks -> required.check_name is distinct from 'true'::jsonb
      ) then
      raise exception 'Complete the approval checks and validity date' using errcode = '22023';
    end if;
  else
    student_reason := case p_reason_code
      when 'unreadable_evidence' then 'Upload clearer photos with every corner and all text visible.'
      when 'identity_mismatch' then 'Check that your private details and both CNIC sides match.'
      when 'enrollment_unconfirmed' then 'Your current enrollment could not be confirmed. Contact your university reviewer.'
      when 'university_email_unconfirmed' then 'Your university email could not be confirmed against authorized records. Contact your reviewer.'
      when 'address_evidence_invalid' then 'Provide current address evidence or an accepted university-authorized confirmation.'
      when 'student_card_expired' then 'Upload a current student card or contact your reviewer about accepted enrollment evidence.'
      when 'student_card_back_missing' then 'Upload the reverse side of your student card.'
      when 'contact_reviewer' then 'Contact your university reviewer for the required corrections before resubmitting.'
      else null end;
    if student_reason is null or p_valid_until is not null then
      raise exception 'Choose an actionable rejection reason' using errcode = '22023';
    end if;
  end if;

  select * into previous from sathchalo_private.student_review_decisions where operation_id = p_operation_id;
  if found then
    if previous.request_id = p_request_id and previous.reviewer_id = p_reviewer_id and previous.decision = p_decision
      and previous.reason_code is not distinct from p_reason_code and previous.checks = p_checks
      and previous.card_back_required is not distinct from p_card_back_required
      and previous.valid_until is not distinct from p_valid_until then return p_operation_id; end if;
    raise exception 'Review operation is unavailable' using errcode = '22023';
  end if;
  if request_row.status <> 'pending' or profile_row.verification_status <> 'pending' then
    raise exception 'This application is no longer awaiting review' using errcode = '22023';
  end if;
  if p_decision = 'verified' then
    if not exists (select 1 from sathchalo_private.private_identities where user_id = request_row.user_id)
      or exists (select 1 from unnest(array['cnic_front','cnic_back','student_card_front','address_proof']) required(kind_name)
        where not exists (select 1 from sathchalo_private.verification_documents d where d.request_id = p_request_id and d.kind = required.kind_name))
      or (p_card_back_required and not exists (select 1 from sathchalo_private.verification_documents
        where request_id = p_request_id and kind = 'student_card_back')) then
      raise exception 'Required evidence is incomplete' using errcode = '22023';
    end if;
  end if;

  insert into sathchalo_private.student_review_decisions
    (operation_id, request_id, reviewer_id, decision, reason_code, checks, card_back_required, valid_until)
  values (p_operation_id, p_request_id, p_reviewer_id, p_decision, p_reason_code, p_checks, p_card_back_required, p_valid_until);
  update public.profiles set
    verification_status = p_decision::public.student_verification_status,
    verified_by = case when p_decision = 'verified' then p_reviewer_id else null end,
    verified_at = case when p_decision = 'verified' then clock_timestamp() else null end,
    verification_valid_until = p_valid_until,
    review_reason = student_reason
  where id = request_row.user_id;
  update public.verification_requests set status = p_decision::public.student_verification_status where id = p_request_id;
  insert into public.audit_logs(actor_id, action, target_type, target_id, reason)
  values(p_reviewer_id, 'student_verification.' || p_decision, 'verification_request', p_request_id,
    coalesce(p_reason_code, 'enrollment_and_evidence_checked'));
  if sathchalo_private.review_route_role(request_row.campus_id,request_row.user_id)<>'university_admin' then
    insert into public.audit_logs(actor_id,action,target_type,target_id,reason) values(p_reviewer_id,'student_verification.fallback_used','verification_request',p_request_id,'Missing campus review coverage; privileged fallback recorded.');
  end if;
  return p_operation_id;
end;
$$;

create or replace function public.review_driver_verification(
 p_operation_id uuid,p_request_id uuid,p_reviewer_id uuid,p_mfa_verified boolean,p_decision text,p_reason_code text,p_checks jsonb,
 p_approved_vehicle_types text[],p_approved_capacity integer
) returns uuid language plpgsql security definer set search_path=pg_catalog as $$
declare r public.driver_verification_requests%rowtype;p public.profiles%rowtype;d public.driver_credentials%rowtype;v public.vehicles%rowtype;
 previous sathchalo_private.driver_review_decisions%rowtype;student_reason text;
 required text[]:=array['licence_identity_matches','licence_current','licence_class_permits_vehicle','vehicle_registration_valid','vehicle_evidence_matches','capacity_checked'];
begin
 if p_mfa_verified is distinct from true or p_operation_id is null or p_request_id is null or p_reviewer_id is null then raise exception 'Driver review is not authorized' using errcode='42501';end if;
 select * into r from public.driver_verification_requests where id=p_request_id;
 if not found or r.user_id=p_reviewer_id then raise exception 'Driver review is not authorized' using errcode='42501';end if;
 select * into p from public.profiles where id=r.user_id for update;
 select * into d from public.driver_credentials where user_id=r.user_id for update;
 select * into v from public.vehicles where id=r.vehicle_id and driver_id=r.user_id for update;
 select * into r from public.driver_verification_requests where id=p_request_id for update;
 if p.verification_status<>'verified' or p.verification_valid_until<=clock_timestamp() or p.university_id<>r.university_id or p.campus_id<>r.campus_id
   or d.university_id<>r.university_id or d.campus_id<>r.campus_id or v.id is null or v.university_id<>r.university_id or v.campus_id<>r.campus_id
   then raise exception 'Driver review is not authorized' using errcode='42501';end if;
  if not sathchalo_private.can_review_application(p_reviewer_id,p_mfa_verified,r.campus_id,r.user_id) then
    raise exception 'Driver review is not authorized' using errcode='42501';end if;
 if p_decision is null or p_decision not in ('verified','rejected') or p_checks is null or jsonb_typeof(p_checks)<>'object'
   or exists(select 1 from jsonb_each(p_checks) item where not(item.key=any(required)) or jsonb_typeof(item.value)<>'boolean')
   then raise exception 'Check the driver review decision' using errcode='22023';end if;
 if p_decision='verified' then
  if p_reason_code is not null or p_approved_vehicle_types is null or cardinality(p_approved_vehicle_types) not between 1 and 2
    or not(p_approved_vehicle_types <@ array['car','motorcycle']::text[]) or array_position(p_approved_vehicle_types,null) is not null
    or cardinality(p_approved_vehicle_types)<>(select count(distinct t) from unnest(p_approved_vehicle_types)t)
    or not(r.vehicle_type=any(p_approved_vehicle_types)) or p_approved_capacity is null or p_approved_capacity not between 1 and 8
    or p_approved_capacity>r.passenger_capacity or (r.vehicle_type='motorcycle' and p_approved_capacity<>1)
    or exists(select 1 from unnest(required) x(check_name) where p_checks->x.check_name is distinct from 'true'::jsonb)
    then raise exception 'Complete the driver checks, permitted class and capacity' using errcode='22023';end if;
 else
  student_reason:=case p_reason_code
   when 'unreadable_licence' then 'Upload clear photos of both sides of your driving licence.'
   when 'expired_licence' then 'Provide a current driving licence and its expiry date.'
   when 'licence_identity_mismatch' then 'Your licence details do not match your verified identity. Contact your university reviewer.'
   when 'licence_class_mismatch' then 'Provide a licence permitting this vehicle class.'
   when 'registration_unconfirmed' then 'Provide readable registration evidence and authorization to use this vehicle.'
   when 'vehicle_evidence_invalid' then 'Provide a clear photo matching your vehicle and registration evidence.'
   when 'capacity_mismatch' then 'Correct the vehicle capacity to match its registration evidence.'
   when 'contact_reviewer' then 'Contact your university reviewer for driver verification guidance.'
   else null end;
  if student_reason is null or p_approved_vehicle_types is not null or p_approved_capacity is not null then raise exception 'Choose an actionable driver review reason' using errcode='22023';end if;
 end if;
 select * into previous from sathchalo_private.driver_review_decisions where operation_id=p_operation_id or request_id=p_request_id;
 if found then
  if previous.operation_id=p_operation_id and previous.request_id=p_request_id and previous.reviewer_id=p_reviewer_id and previous.decision=p_decision
   and previous.reason_code is not distinct from p_reason_code and previous.checks=p_checks
   and previous.approved_vehicle_types is not distinct from p_approved_vehicle_types and previous.approved_capacity is not distinct from p_approved_capacity then return p_operation_id;end if;
  raise exception 'Driver review changed' using errcode='22023';
 end if;
 if r.status<>'pending' or d.status<>'pending' or v.status<>'pending' or d.licence_class<>r.licence_class or d.expires_on<>r.expires_on
   or v.vehicle_type<>r.vehicle_type or v.model<>r.model or v.color<>r.color or v.passenger_capacity<>r.passenger_capacity
   then raise exception 'Driver application changed' using errcode='22023';end if;
 if p_decision='verified' then
  if d.expires_on<(clock_timestamp() at time zone 'Asia/Karachi')::date or not exists(select 1 from sathchalo_private.driver_private_details where request_id=p_request_id)
    or (select count(*) from sathchalo_private.driver_documents x join storage.objects o on o.bucket_id='verification-evidence' and o.name=x.private_path
       and o.metadata->>'mimetype'=x.mime_type and o.metadata->>'size'=x.file_size::text where x.request_id=p_request_id)<>4
    then raise exception 'Current licence and complete evidence are required' using errcode='22023';end if;
  update public.driver_credentials set status='verified',approved_vehicle_types=p_approved_vehicle_types,verified_by=p_reviewer_id,verified_at=clock_timestamp() where user_id=r.user_id;
  update public.vehicles set status='verified',passenger_capacity=p_approved_capacity,verified_by=p_reviewer_id,verified_at=clock_timestamp() where id=r.vehicle_id;
 else
  update public.driver_credentials set status='rejected',approved_vehicle_types='{}',verified_by=null,verified_at=null where user_id=r.user_id;
  update public.vehicles set status='rejected',verified_by=null,verified_at=null where id=r.vehicle_id;
 end if;
 update public.driver_verification_requests set status=p_decision,review_reason=student_reason where id=p_request_id;
 insert into sathchalo_private.driver_review_decisions(operation_id,request_id,reviewer_id,decision,reason_code,checks,approved_vehicle_types,approved_capacity)
   values(p_operation_id,p_request_id,p_reviewer_id,p_decision,p_reason_code,p_checks,p_approved_vehicle_types,p_approved_capacity);
 insert into public.audit_logs(actor_id,action,target_type,target_id,reason)
   values(p_reviewer_id,'driver_verification.'||p_decision,'driver_verification_request',p_request_id,coalesce(p_reason_code,'licence_and_vehicle_checked'));
  if sathchalo_private.review_route_role(r.campus_id,r.user_id)<>'university_admin' then
    insert into public.audit_logs(actor_id,action,target_type,target_id,reason) values(p_reviewer_id,'driver_verification.fallback_used','driver_verification_request',p_request_id,'Missing campus review coverage; privileged fallback recorded.');
  end if;
 return p_operation_id;
end;
$$;

create or replace function sathchalo_private.student_review_accessible(p_reviewer uuid,p_mfa boolean,p_request uuid)
returns boolean language plpgsql security definer set search_path = pg_catalog as $$
declare applicant uuid; university uuid; campus uuid;
begin
  if p_mfa is distinct from true or p_reviewer is null or p_request is null then return false; end if;
  select user_id into applicant from public.verification_requests where id=p_request;
  if applicant is null or applicant=p_reviewer then return false; end if;
  select university_id,campus_id into university,campus from public.profiles
    where id=applicant and verification_status='pending' for share;
  if not found then return false; end if;
  perform 1 from public.verification_requests where id=p_request and user_id=applicant
    and university_id=university and campus_id=campus and status='pending' for share;
  if not found then return false; end if;
  return sathchalo_private.can_review_application(p_reviewer,p_mfa,campus,applicant);
end;
$$;

create or replace function sathchalo_private.driver_review_accessible(p_reviewer uuid,p_mfa boolean,p_request uuid)
returns boolean language plpgsql security definer set search_path=pg_catalog as $$
declare r public.driver_verification_requests%rowtype;p public.profiles%rowtype;d public.driver_credentials%rowtype;v public.vehicles%rowtype;
begin
 if p_mfa is distinct from true or p_reviewer is null or p_request is null then return false;end if;
 select * into r from public.driver_verification_requests where id=p_request;
 if not found or r.user_id=p_reviewer then return false;end if;
 select * into p from public.profiles where id=r.user_id for share;
 if not found or p.verification_status<>'verified' or p.verification_valid_until<=clock_timestamp() or p.university_id<>r.university_id or p.campus_id<>r.campus_id then return false;end if;
 select * into d from public.driver_credentials where user_id=r.user_id for share;
 if not found or d.status<>'pending' or d.university_id<>r.university_id or d.campus_id<>r.campus_id or d.licence_class<>r.licence_class or d.expires_on<>r.expires_on then return false;end if;
 select * into v from public.vehicles where id=r.vehicle_id and driver_id=r.user_id for share;
 if not found or v.status<>'pending' or v.university_id<>r.university_id or v.campus_id<>r.campus_id
   or v.vehicle_type<>r.vehicle_type or v.model<>r.model or v.color<>r.color or v.passenger_capacity<>r.passenger_capacity then return false;end if;
 perform 1 from public.driver_verification_requests where id=p_request and status='pending' for share;
 if not found then return false;end if;
  return sathchalo_private.can_review_application(p_reviewer,p_mfa,r.campus_id,r.user_id);
end;
$$;

create or replace function public.get_student_review_queue(p_reviewer_id uuid,p_mfa_verified boolean)
returns jsonb language plpgsql security definer set search_path = pg_catalog as $$
declare items jsonb;
begin
  if p_mfa_verified is true then
  perform pg_advisory_xact_lock(hashtextextended('sathchalo:staff-roles',0));
  perform 1 from public.staff_assignments a where a.user_id=p_reviewer_id and sathchalo_private.staff_assignment_usable(a) for share of a;
    if found then
      select coalesce(jsonb_agg(row_data order by submitted_at,request_id),'[]'::jsonb) into items from (
        select r.id request_id,r.submitted_at,jsonb_build_object('requestId',r.id,'fullName',p.full_name,
          'studentNo',p.student_no,'campusName',c.name,'universityName',u.name,'submittedAt',r.submitted_at) row_data
        from public.verification_requests r
        join public.profiles p on p.id=r.user_id and p.campus_id=r.campus_id and p.university_id=r.university_id
        join public.campuses c on c.id=r.campus_id and c.university_id=r.university_id
        join public.universities u on u.id=r.university_id
        where r.status='pending' and p.verification_status='pending' and r.user_id<>p_reviewer_id
          and c.is_active and u.is_active and sathchalo_private.can_review_application(p_reviewer_id,p_mfa_verified,r.campus_id,r.user_id)
        order by r.submitted_at,r.id limit 50
      ) queue_rows;
      perform sathchalo_private.audit_student_review_access(p_reviewer_id,null,'student_verification.queue_viewed','pending_campus_queue');
      return jsonb_build_object('allowed',true,'items',items);
    end if;
  end if;
  perform sathchalo_private.audit_student_review_access(p_reviewer_id,null,'student_verification.access_denied','scope_or_assurance');
  return jsonb_build_object('allowed',false);
end;
$$;

create or replace function public.get_driver_review_queue(p_reviewer_id uuid,p_mfa_verified boolean)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare items jsonb;
begin
 if p_mfa_verified is true then
  perform pg_advisory_xact_lock(hashtextextended('sathchalo:staff-roles',0));
  perform 1 from public.staff_assignments a where a.user_id=p_reviewer_id and sathchalo_private.staff_assignment_usable(a) for share of a;
  if found then
   select coalesce(jsonb_agg(row_data order by submitted_at,request_id),'[]'::jsonb) into items from (
    select r.id request_id,r.submitted_at,jsonb_build_object('requestId',r.id,'fullName',p.full_name,'studentNo',p.student_no,
      'campusName',c.name,'universityName',u.name,'submittedAt',r.submitted_at) row_data
     from public.driver_verification_requests r
     join public.profiles p on p.id=r.user_id and p.university_id=r.university_id and p.campus_id=r.campus_id
     join public.driver_credentials d on d.user_id=r.user_id and d.university_id=r.university_id and d.campus_id=r.campus_id
     join public.vehicles v on v.id=r.vehicle_id and v.driver_id=r.user_id and v.university_id=r.university_id and v.campus_id=r.campus_id
     join public.campuses c on c.id=r.campus_id and c.university_id=r.university_id join public.universities u on u.id=r.university_id
     where r.status='pending' and p.verification_status='verified' and p.verification_valid_until>clock_timestamp() and r.user_id<>p_reviewer_id
      and d.status='pending' and v.status='pending' and c.is_active and u.is_active
      and d.licence_class=r.licence_class and d.expires_on=r.expires_on and v.vehicle_type=r.vehicle_type and v.model=r.model
      and v.color=r.color and v.passenger_capacity=r.passenger_capacity
      and sathchalo_private.can_review_application(p_reviewer_id,p_mfa_verified,r.campus_id,r.user_id)
     order by r.submitted_at,r.id limit 50
   ) queue_rows;
   perform sathchalo_private.audit_driver_review_access(p_reviewer_id,null,'driver_verification.queue_viewed','pending_campus_queue');
   return jsonb_build_object('allowed',true,'items',items);
  end if;
 end if;
 perform sathchalo_private.audit_driver_review_access(p_reviewer_id,null,'driver_verification.access_denied','scope_or_assurance');
 return jsonb_build_object('allowed',false);
end;
$$;
commit;
