begin;

-- Service endpoints derive reviewer identity and verified AAL2; API roles cannot
-- execute these functions. Lock order matches submit/review: profile, request,
-- then assignment/catalog. A completed revocation denies the next access.
create function sathchalo_private.student_review_accessible(p_reviewer uuid,p_mfa boolean,p_request uuid)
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
  perform 1 from public.staff_assignments a
    join public.campuses c on c.id=a.campus_id and c.university_id=a.university_id
    join public.universities u on u.id=c.university_id
    where a.user_id=p_reviewer and a.role='university_admin' and a.is_active
      and (a.expires_at is null or a.expires_at>clock_timestamp())
      and a.university_id=university and a.campus_id=campus and c.is_active and u.is_active
    for share of a,c,u;
  return found;
end;
$$;
revoke all on function sathchalo_private.student_review_accessible(uuid,boolean,uuid) from public,anon,authenticated,service_role;

create function sathchalo_private.audit_student_review_access(p_reviewer uuid,p_request uuid,p_action text,p_reason text)
returns void language plpgsql security definer set search_path = pg_catalog as $$
begin
  if exists(select 1 from auth.users where id=p_reviewer) then
    insert into public.audit_logs(actor_id,action,target_type,target_id,reason)
    values(p_reviewer,p_action,case when p_request is null then 'verification_queue' else 'verification_request' end,p_request,p_reason);
  end if;
end;
$$;
revoke all on function sathchalo_private.audit_student_review_access(uuid,uuid,text,text) from public,anon,authenticated,service_role;

create function public.get_student_review_queue(p_reviewer_id uuid,p_mfa_verified boolean)
returns jsonb language plpgsql security definer set search_path = pg_catalog as $$
declare items jsonb;
begin
  if p_mfa_verified is true then
    perform 1 from public.staff_assignments a
      join public.campuses c on c.id=a.campus_id and c.university_id=a.university_id
      join public.universities u on u.id=c.university_id
      where a.user_id=p_reviewer_id and a.role='university_admin' and a.is_active
        and (a.expires_at is null or a.expires_at>clock_timestamp()) and c.is_active and u.is_active
      for share of a,c,u;
    if found then
      select coalesce(jsonb_agg(row_data order by submitted_at,request_id),'[]'::jsonb) into items from (
        select r.id request_id,r.submitted_at,jsonb_build_object('requestId',r.id,'fullName',p.full_name,
          'studentNo',p.student_no,'campusName',c.name,'universityName',u.name,'submittedAt',r.submitted_at) row_data
        from public.verification_requests r
        join public.profiles p on p.id=r.user_id and p.campus_id=r.campus_id and p.university_id=r.university_id
        join public.campuses c on c.id=r.campus_id and c.university_id=r.university_id
        join public.universities u on u.id=r.university_id
        where r.status='pending' and p.verification_status='pending' and r.user_id<>p_reviewer_id
          and c.is_active and u.is_active and exists(select 1 from public.staff_assignments a
            where a.user_id=p_reviewer_id and a.role='university_admin' and a.is_active
              and (a.expires_at is null or a.expires_at>clock_timestamp())
              and a.campus_id=r.campus_id and a.university_id=r.university_id)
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

-- Ciphertext/paths are returned only to the trusted endpoint, never to the app.
create function public.open_student_review(p_reviewer_id uuid,p_mfa_verified boolean,p_request_id uuid)
returns jsonb language plpgsql security definer set search_path = pg_catalog as $$
declare result jsonb;
begin
  if sathchalo_private.student_review_accessible(p_reviewer_id,p_mfa_verified,p_request_id) then
    select jsonb_build_object('allowed',true,'requestId',r.id,'studentId',r.user_id,
      'fullName',p.full_name,'studentNo',p.student_no,'email',a.email,'submittedAt',r.submitted_at,
      'universityName',u.name,'campusName',c.name,
      'sealedIdentity',encode(i.sealed_identity,'hex'),'keyVersion',i.key_version,
      'documentKinds',(select coalesce(jsonb_agg(d.kind order by d.kind),'[]'::jsonb)
        from sathchalo_private.verification_documents d where d.request_id=r.id)) into result
    from public.verification_requests r join public.profiles p on p.id=r.user_id
    join auth.users a on a.id=r.user_id
    join public.campuses c on c.id=r.campus_id join public.universities u on u.id=r.university_id
    join sathchalo_private.private_identities i on i.user_id=r.user_id where r.id=p_request_id;
    if result is not null then
      perform sathchalo_private.audit_student_review_access(p_reviewer_id,p_request_id,'student_verification.identity_viewed','manual_enrollment_review');
      return result;
    end if;
  end if;
  perform sathchalo_private.audit_student_review_access(p_reviewer_id,p_request_id,'student_verification.access_denied','scope_or_state');
  return jsonb_build_object('allowed',false);
end;
$$;

create function public.open_student_review_document(p_reviewer_id uuid,p_mfa_verified boolean,p_request_id uuid,p_kind text)
returns jsonb language plpgsql security definer set search_path = pg_catalog as $$
declare result jsonb;
begin
  if p_kind in ('cnic_front','cnic_back','student_card_front','student_card_back','address_proof')
    and sathchalo_private.student_review_accessible(p_reviewer_id,p_mfa_verified,p_request_id) then
    select jsonb_build_object('allowed',true,'kind',kind,'path',private_path,'mimeType',mime_type,'size',file_size)
      into result from sathchalo_private.verification_documents where request_id=p_request_id and kind=p_kind;
    if result is not null then
      perform sathchalo_private.audit_student_review_access(p_reviewer_id,p_request_id,'student_verification.document_viewed',p_kind);
      return result;
    end if;
  end if;
  -- Return denial instead of raising, so the denial audit survives the RPC transaction.
  perform sathchalo_private.audit_student_review_access(p_reviewer_id,p_request_id,'student_verification.access_denied','scope_or_evidence');
  return jsonb_build_object('allowed',false);
end;
$$;

revoke all on function public.get_student_review_queue(uuid,boolean),
  public.open_student_review(uuid,boolean,uuid),public.open_student_review_document(uuid,boolean,uuid,text)
  from public,anon,authenticated,service_role;
grant execute on function public.get_student_review_queue(uuid,boolean),
  public.open_student_review(uuid,boolean,uuid),public.open_student_review_document(uuid,boolean,uuid,text)
  to service_role;
commit;
