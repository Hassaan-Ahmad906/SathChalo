begin;

create table sathchalo_private.student_review_decisions (
  operation_id uuid primary key,
  request_id uuid not null unique references public.verification_requests(id) on delete restrict,
  reviewer_id uuid not null references auth.users(id) on delete restrict,
  decision text not null check (decision in ('verified', 'rejected')),
  reason_code text check (reason_code is null or reason_code in (
    'unreadable_evidence','identity_mismatch','enrollment_unconfirmed','university_email_unconfirmed',
    'address_evidence_invalid','student_card_expired','student_card_back_missing','contact_reviewer')),
  checks jsonb not null check (jsonb_typeof(checks) = 'object'),
  card_back_required boolean,
  valid_until timestamptz,
  reviewed_at timestamptz not null default clock_timestamp(),
  evidence_delete_after timestamptz not null default clock_timestamp() + interval '30 days',
  retention_hold boolean not null default false,
  check (valid_until is null or valid_until > reviewed_at),
  check ((decision = 'verified' and valid_until is not null and reason_code is null and card_back_required is not null)
    or (decision = 'rejected' and valid_until is null and reason_code is not null))
);
alter table sathchalo_private.student_review_decisions enable row level security;
revoke all on sathchalo_private.student_review_decisions from public, anon, authenticated, service_role;

-- The trusted staff endpoint must derive reviewer ID and MFA from a verified
-- session, never from request JSON. API clients have no EXECUTE privilege.
create function public.review_student_verification(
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
  perform 1 from public.staff_assignments a
    join public.campuses c on c.id = a.campus_id and c.university_id = a.university_id
    join public.universities u on u.id = c.university_id
    where a.user_id = p_reviewer_id and a.role = 'university_admin' and a.is_active
      and (a.expires_at is null or a.expires_at > clock_timestamp())
      and a.campus_id = request_row.campus_id and a.university_id = request_row.university_id
      and c.is_active and u.is_active
    for share of a, c, u;
  if not found then raise exception 'Review is not authorized' using errcode = '42501'; end if;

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
  return p_operation_id;
end;
$$;
revoke all on function public.review_student_verification(uuid,uuid,uuid,boolean,text,text,jsonb,boolean,timestamptz)
  from public, anon, authenticated, service_role;
grant execute on function public.review_student_verification(uuid,uuid,uuid,boolean,text,text,jsonb,boolean,timestamptz)
  to service_role;

commit;
