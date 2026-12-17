begin;
create function sathchalo_private.driver_review_accessible(p_reviewer uuid,p_mfa boolean,p_request uuid)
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
 perform 1 from public.staff_assignments a join public.campuses c on c.id=a.campus_id and c.university_id=a.university_id
   join public.universities u on u.id=c.university_id
   where a.user_id=p_reviewer and a.role='university_admin' and a.is_active and (a.expires_at is null or a.expires_at>clock_timestamp())
     and a.university_id=r.university_id and a.campus_id=r.campus_id and c.is_active and u.is_active for share of a,c,u;
 return found;
end;
$$;
create function sathchalo_private.audit_driver_review_access(p_reviewer uuid,p_request uuid,p_action text,p_reason text)
returns void language plpgsql security definer set search_path=pg_catalog as $$
begin
 if exists(select 1 from auth.users where id=p_reviewer) then
  insert into public.audit_logs(actor_id,action,target_type,target_id,reason)
   values(p_reviewer,p_action,case when p_request is null then 'driver_verification_queue' else 'driver_verification_request' end,p_request,p_reason);
 end if;
end;
$$;
revoke all on function sathchalo_private.driver_review_accessible(uuid,boolean,uuid),sathchalo_private.audit_driver_review_access(uuid,uuid,text,text) from public,anon,authenticated,service_role;

create function public.get_driver_review_queue(p_reviewer_id uuid,p_mfa_verified boolean)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare items jsonb;
begin
 if p_mfa_verified is true then
  perform 1 from public.staff_assignments a join public.campuses c on c.id=a.campus_id and c.university_id=a.university_id
   join public.universities u on u.id=c.university_id where a.user_id=p_reviewer_id and a.role='university_admin' and a.is_active
   and (a.expires_at is null or a.expires_at>clock_timestamp()) and c.is_active and u.is_active for share of a,c,u;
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
      and exists(select 1 from public.staff_assignments a where a.user_id=p_reviewer_id and a.role='university_admin' and a.is_active
        and (a.expires_at is null or a.expires_at>clock_timestamp()) and a.university_id=r.university_id and a.campus_id=r.campus_id)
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

create function public.open_driver_review(p_reviewer_id uuid,p_mfa_verified boolean,p_request_id uuid)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare result jsonb;
begin
 if sathchalo_private.driver_review_accessible(p_reviewer_id,p_mfa_verified,p_request_id) then
  select jsonb_build_object('allowed',true,'requestId',r.id,'ownerId',r.user_id,'vehicleId',r.vehicle_id,
   'fullName',p.full_name,'studentNo',p.student_no,'email',a.email,'campusName',c.name,'universityName',u.name,'submittedAt',r.submitted_at,
   'licenceClass',r.licence_class,'expiresOn',r.expires_on,'vehicleType',r.vehicle_type,'model',r.model,'color',r.color,'passengerCapacity',r.passenger_capacity,
   'sealedDetails',encode(x.sealed_details,'hex'),'keyVersion',x.key_version,
   'documentKinds',(select coalesce(jsonb_agg(kind order by kind),'[]'::jsonb) from sathchalo_private.driver_documents where request_id=r.id)) into result
   from public.driver_verification_requests r join public.profiles p on p.id=r.user_id join auth.users a on a.id=r.user_id
   join public.campuses c on c.id=r.campus_id join public.universities u on u.id=r.university_id
   join sathchalo_private.driver_private_details x on x.request_id=r.id where r.id=p_request_id;
  if result is not null then
   perform sathchalo_private.audit_driver_review_access(p_reviewer_id,p_request_id,'driver_verification.details_viewed','manual_licence_vehicle_review');return result;
  end if;
 end if;
 perform sathchalo_private.audit_driver_review_access(p_reviewer_id,p_request_id,'driver_verification.access_denied','scope_or_state');
 return jsonb_build_object('allowed',false);
end;
$$;

create function public.open_driver_review_document(p_reviewer_id uuid,p_mfa_verified boolean,p_request_id uuid,p_kind text)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare result jsonb;
begin
 if p_kind in ('licence_front','licence_back','vehicle_registration','vehicle_photo') and sathchalo_private.driver_review_accessible(p_reviewer_id,p_mfa_verified,p_request_id) then
  select jsonb_build_object('allowed',true,'kind',kind,'path',private_path,'mimeType',mime_type,'size',file_size) into result
   from sathchalo_private.driver_documents where request_id=p_request_id and kind=p_kind;
  if result is not null then
   perform sathchalo_private.audit_driver_review_access(p_reviewer_id,p_request_id,'driver_verification.document_viewed','manual_document_comparison');return result;
  end if;
 end if;
 perform sathchalo_private.audit_driver_review_access(p_reviewer_id,p_request_id,'driver_verification.access_denied','scope_or_evidence');
 return jsonb_build_object('allowed',false);
end;
$$;
revoke all on function public.get_driver_review_queue(uuid,boolean),public.open_driver_review(uuid,boolean,uuid),public.open_driver_review_document(uuid,boolean,uuid,text) from public,anon,authenticated,service_role;
grant execute on function public.get_driver_review_queue(uuid,boolean),public.open_driver_review(uuid,boolean,uuid),public.open_driver_review_document(uuid,boolean,uuid,text) to service_role;
commit;
