begin;
create table sathchalo_private.driver_review_decisions (
 operation_id uuid primary key,
 request_id uuid not null unique references public.driver_verification_requests(id) on delete restrict,
 reviewer_id uuid not null references auth.users(id) on delete restrict,
 decision text not null check(decision in ('verified','rejected')),
 reason_code text,
 checks jsonb not null check(jsonb_typeof(checks)='object'),
 approved_vehicle_types text[],
 approved_capacity integer check(approved_capacity between 1 and 8),
 reviewed_at timestamptz not null default clock_timestamp(),
 evidence_delete_after timestamptz not null default clock_timestamp()+interval '30 days',
 retention_hold boolean not null default false,
 check((decision='verified' and reason_code is null and approved_vehicle_types is not null and approved_capacity is not null)
   or (decision='rejected' and reason_code is not null and approved_vehicle_types is null and approved_capacity is null))
);
alter table sathchalo_private.driver_review_decisions enable row level security;
revoke all on sathchalo_private.driver_review_decisions from public,anon,authenticated,service_role;
-- The service endpoint must derive reviewer and MFA from verified signed TOTP AAL2.
-- No normal API caller may supply this trusted flag or choose a reviewer identity.
create function public.review_driver_verification(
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
 perform 1 from public.staff_assignments a join public.campuses c on c.id=a.campus_id and c.university_id=a.university_id
  join public.universities u on u.id=c.university_id
  where a.user_id=p_reviewer_id and a.role='university_admin' and a.is_active and (a.expires_at is null or a.expires_at>clock_timestamp())
    and a.university_id=r.university_id and a.campus_id=r.campus_id and c.is_active and u.is_active for share of a,c,u;
 if not found then raise exception 'Driver review is not authorized' using errcode='42501';end if;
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
 return p_operation_id;
end;
$$;
revoke all on function public.review_driver_verification(uuid,uuid,uuid,boolean,text,text,jsonb,text[],integer) from public,anon,authenticated,service_role;
grant execute on function public.review_driver_verification(uuid,uuid,uuid,boolean,text,text,jsonb,text[],integer) to service_role;
commit;
