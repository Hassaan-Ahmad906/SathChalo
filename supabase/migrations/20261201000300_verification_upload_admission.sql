begin;

-- Private admission records serialize upload attempts across Edge workers.
create table sathchalo_private.verification_upload_attempts (
  request_id uuid primary key,
  user_id uuid not null references public.profiles(id) on delete restrict,
  state text not null default 'uploading' check (state in ('uploading', 'submitted', 'failed')),
  created_at timestamptz not null default clock_timestamp(),
  expires_at timestamptz not null default clock_timestamp() + interval '5 minutes'
);
create index verification_upload_attempts_owner_time
  on sathchalo_private.verification_upload_attempts(user_id, created_at desc);
alter table sathchalo_private.verification_upload_attempts enable row level security;
revoke all on sathchalo_private.verification_upload_attempts from public, anon, authenticated, service_role;

create function public.begin_student_verification_upload(p_user_id uuid)
returns uuid language plpgsql security definer set search_path = pg_catalog as $$
declare
  profile_row public.profiles%rowtype;
  attempt_id uuid := gen_random_uuid();
begin
  select * into profile_row from public.profiles where id = p_user_id for update;
  if not found or profile_row.verification_status not in ('draft', 'rejected') or not exists (
    select 1 from public.campuses c join public.universities u on u.id = c.university_id
    where c.id = profile_row.campus_id and u.id = profile_row.university_id and c.is_active and u.is_active
  ) then
    raise exception 'Profile cannot be submitted' using errcode = '22023';
  end if;
  if exists (select 1 from sathchalo_private.verification_upload_attempts
    where user_id = p_user_id and (
      (state = 'uploading' and expires_at > clock_timestamp())
      or created_at > clock_timestamp() - interval '1 minute'
    )) or (select count(*) from sathchalo_private.verification_upload_attempts
      where user_id = p_user_id and created_at > clock_timestamp() - interval '1 hour') >= 5 then
    raise exception 'Please wait before submitting again' using errcode = 'P0001';
  end if;
  insert into sathchalo_private.verification_upload_attempts(request_id, user_id)
  values(attempt_id, p_user_id);
  return attempt_id;
end;
$$;

-- Keep the existing atomic submission implementation inaccessible through the API.
alter function public.submit_student_verification(uuid, uuid, bytea, bytea, smallint)
  set schema sathchalo_private;
revoke all on function sathchalo_private.submit_student_verification(uuid, uuid, bytea, bytea, smallint)
  from public, anon, authenticated, service_role;

create function public.submit_student_verification(
  p_request_id uuid, p_user_id uuid, p_sealed_identity bytea, p_cnic_digest bytea, p_key_version smallint
) returns uuid language plpgsql security definer set search_path = pg_catalog as $$
declare
  attempt sathchalo_private.verification_upload_attempts%rowtype;
begin
  -- All three entrypoints take locks in the same order.
  perform 1 from public.profiles where id = p_user_id for update;
  select * into attempt from sathchalo_private.verification_upload_attempts
    where request_id = p_request_id and user_id = p_user_id for update;
  if not found then
    raise exception 'Upload is unavailable' using errcode = '22023';
  end if;
  if attempt.state = 'submitted' then return p_request_id; end if;
  if attempt.state <> 'uploading' or attempt.expires_at <= clock_timestamp() then
    raise exception 'Upload is unavailable' using errcode = '22023';
  end if;
  perform sathchalo_private.submit_student_verification(
    p_request_id, p_user_id, p_sealed_identity, p_cnic_digest, p_key_version);
  update sathchalo_private.verification_upload_attempts set state = 'submitted' where request_id = p_request_id;
  return p_request_id;
end;
$$;

-- Return true only when deleting this attempt's objects is safe. A timed-out
-- submit may have committed; never remove evidence for a submitted request.
create function public.abort_student_verification_upload(p_request_id uuid, p_user_id uuid)
returns boolean language plpgsql security definer set search_path = pg_catalog as $$
declare
  attempt sathchalo_private.verification_upload_attempts%rowtype;
begin
  perform 1 from public.profiles where id = p_user_id for update;
  select * into attempt from sathchalo_private.verification_upload_attempts
    where request_id = p_request_id and user_id = p_user_id for update;
  if not found or attempt.state = 'submitted' or exists (
    select 1 from public.verification_requests where id = p_request_id
  ) then return false; end if;
  update sathchalo_private.verification_upload_attempts set state = 'failed' where request_id = p_request_id;
  return true;
end;
$$;

revoke all on function public.begin_student_verification_upload(uuid) from public, anon, authenticated, service_role;
revoke all on function public.submit_student_verification(uuid, uuid, bytea, bytea, smallint) from public, anon, authenticated, service_role;
revoke all on function public.abort_student_verification_upload(uuid, uuid) from public, anon, authenticated, service_role;
grant execute on function public.begin_student_verification_upload(uuid) to service_role;
grant execute on function public.submit_student_verification(uuid, uuid, bytea, bytea, smallint) to service_role;
grant execute on function public.abort_student_verification_upload(uuid, uuid) to service_role;

commit;
