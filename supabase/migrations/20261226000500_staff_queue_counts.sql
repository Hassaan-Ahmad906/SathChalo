-- Coverage totals must match reviewable state, including current member restrictions.
begin;
create function sathchalo_private.pending_review_candidates(p_campus uuid)
returns table(kind text,request_id uuid,user_id uuid) language sql stable security definer set search_path=pg_catalog as $$
 select 'student'::text,r.id,r.user_id from public.verification_requests r join public.profiles p
  on p.id=r.user_id and p.campus_id=r.campus_id and p.university_id=r.university_id
  where r.campus_id=p_campus and r.status='pending' and p.verification_status='pending'
 union all
 select 'driver'::text,r.id,r.user_id from public.driver_verification_requests r
  join public.profiles p on p.id=r.user_id and p.campus_id=r.campus_id and p.university_id=r.university_id
  join public.driver_credentials d on d.user_id=r.user_id and d.campus_id=r.campus_id and d.university_id=r.university_id
  join public.vehicles v on v.id=r.vehicle_id and v.driver_id=r.user_id and v.campus_id=r.campus_id and v.university_id=r.university_id
  where r.campus_id=p_campus and r.status='pending' and p.verification_status='verified' and p.verification_valid_until>clock_timestamp()
    and d.status='pending' and v.status='pending' and d.licence_class=r.licence_class and d.expires_on=r.expires_on
    and v.vehicle_type=r.vehicle_type and v.model=r.model and v.color=r.color and v.passenger_capacity=r.passenger_capacity;
$$;
revoke all on function sathchalo_private.pending_review_candidates(uuid) from public,anon,authenticated,service_role;
create or replace function public.get_staff_coverage(p_actor uuid,p_mfa boolean)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare result jsonb;
begin
  if p_actor is null or p_mfa is distinct from true or not exists(select 1 from public.staff_assignments a
    where a.user_id=p_actor and sathchalo_private.staff_assignment_usable(a)) then raise exception 'Staff access unavailable' using errcode='42501';end if;
  perform pg_advisory_xact_lock(hashtextextended('sathchalo:staff-roles',0));
  select coalesce(jsonb_agg(jsonb_build_object('id',c.id,'universityId',c.university_id,'name',c.name,'universityName',u.name,
    'canReview',sathchalo_private.can_review_application(p_actor,p_mfa,c.id,null) or exists(select 1 from sathchalo_private.pending_review_candidates(c.id) r where r.kind='student' and sathchalo_private.can_review_application(p_actor,p_mfa,c.id,r.user_id)) or exists(select 1 from sathchalo_private.pending_review_candidates(c.id) r where r.kind='driver' and sathchalo_private.can_review_application(p_actor,p_mfa,c.id,r.user_id)),
    'canManageStaff',exists(select 1 from public.staff_assignments a where a.user_id=p_actor and sathchalo_private.staff_assignment_usable(a) and (a.role='system_admin' or (a.role='coordinator' and a.campus_id=c.id))),
    'reviewers',(select count(*) from public.staff_assignments a where a.campus_id=c.id and a.role='university_admin' and sathchalo_private.staff_assignment_usable(a)),
    'coordinators',(select count(*) from public.staff_assignments a where a.campus_id=c.id and a.role='coordinator' and sathchalo_private.staff_assignment_usable(a)),
    'students',(select count(*) from sathchalo_private.pending_review_candidates(c.id) r where r.kind='student'),
    'drivers',(select count(*) from sathchalo_private.pending_review_candidates(c.id) r where r.kind='driver'),
    'coordinatorQueue',(select count(*) from sathchalo_private.pending_review_candidates(c.id) r where r.kind='student' and sathchalo_private.review_route_role(c.id,r.user_id)='coordinator')
      +(select count(*) from sathchalo_private.pending_review_candidates(c.id) r where r.kind='driver' and sathchalo_private.review_route_role(c.id,r.user_id)='coordinator'),
    'adminQueue',(select count(*) from sathchalo_private.pending_review_candidates(c.id) r where r.kind='student' and sathchalo_private.review_route_role(c.id,r.user_id)='system_admin')
      +(select count(*) from sathchalo_private.pending_review_candidates(c.id) r where r.kind='driver' and sathchalo_private.review_route_role(c.id,r.user_id)='system_admin')) order by u.name,c.name),'[]')
    into result from public.campuses c join public.universities u on u.id=c.university_id where c.is_active and u.is_active
      and exists(select 1 from public.staff_assignments a where a.user_id=p_actor and sathchalo_private.staff_assignment_usable(a)
        and (a.role='system_admin' or a.campus_id=c.id));
  return result;
end;
$$;
commit;
