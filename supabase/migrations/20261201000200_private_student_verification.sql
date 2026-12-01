begin;

-- The client sees request status. Identity ciphertext and evidence locations stay private.
create table public.verification_requests (
  id uuid primary key,
  user_id uuid not null references public.profiles(id) on delete restrict,
  university_id uuid not null,
  campus_id uuid not null,
  kind text not null default 'student' check (kind = 'student'),
  status public.student_verification_status not null default 'pending'
    check (status in ('pending', 'verified', 'rejected')),
  submitted_at timestamptz not null default now(),
  foreign key (campus_id, university_id) references public.campuses(id, university_id) on delete restrict
);
create unique index verification_requests_one_pending_student
  on public.verification_requests (user_id) where status = 'pending';
create index verification_requests_owner_history on public.verification_requests (user_id, submitted_at desc);
create index verification_requests_campus_queue on public.verification_requests (campus_id, status, submitted_at);

create table sathchalo_private.private_identities (
  user_id uuid primary key references public.profiles(id) on delete restrict,
  sealed_identity bytea not null check (octet_length(sealed_identity) between 29 and 8192),
  cnic_digest bytea not null unique check (octet_length(cnic_digest) = 32),
  key_version smallint not null check (key_version > 0),
  updated_at timestamptz not null default now()
);

create table sathchalo_private.verification_documents (
  request_id uuid not null references public.verification_requests(id) on delete restrict,
  kind text not null check (kind in ('cnic_front', 'cnic_back', 'student_card_front', 'student_card_back', 'address_proof')),
  private_path text not null unique,
  mime_type text not null check (mime_type in ('image/jpeg','image/png')),
  file_size integer not null check (file_size between 1 and 500000),
  created_at timestamptz not null default now(),
  primary key (request_id, kind),
  check (private_path = request_id::text || '/' || kind || case mime_type when 'image/jpeg' then '.jpg' else '.png' end)
);

revoke all on public.verification_requests from public, anon, authenticated, service_role;
revoke all on sathchalo_private.private_identities, sathchalo_private.verification_documents
  from public, anon, authenticated, service_role;
grant select on public.verification_requests to authenticated, service_role;
alter table public.verification_requests enable row level security;
alter table sathchalo_private.private_identities enable row level security;
alter table sathchalo_private.verification_documents enable row level security;

create policy verification_requests_read_own on public.verification_requests
for select to authenticated using (user_id = (select auth.uid()));

-- Only the server may upload, list or download evidence. The restrictive policy
-- also applies if another migration introduces a permissive Storage policy.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('verification-evidence', 'verification-evidence', false, 500000, array['image/jpeg', 'image/png']);

create policy verification_evidence_server_only on storage.objects
as restrictive for all to anon, authenticated
using (bucket_id <> 'verification-evidence')
with check (bucket_id <> 'verification-evidence');

create policy verification_bucket_server_only on storage.buckets
as restrictive for all to anon, authenticated
using (id <> 'verification-evidence')
with check (id <> 'verification-evidence');

-- Called by a trusted backend after verifying the current user, validating image
-- bytes and encrypting the identity. This function never receives plaintext.
create function public.submit_student_verification(
  p_request_id uuid,
  p_user_id uuid,
  p_sealed_identity bytea,
  p_cnic_digest bytea,
  p_key_version smallint
)
returns uuid language plpgsql security definer set search_path = pg_catalog as $$
declare
  profile_row public.profiles%rowtype;
  existing_owner uuid;
  evidence record;
  document_kind text;
  document_count integer := 0;
  seen_kinds text[] := array[]::text[];
  size_text text;
  document_mime text;
  expected_path text;
begin
  if p_request_id is null or p_user_id is null then
    raise exception 'Verification request and user are required' using errcode = '22023';
  end if;

  select * into profile_row from public.profiles where id = p_user_id for update;
  if not found then
    raise exception 'Profile is unavailable' using errcode = '22023';
  end if;

  select user_id into existing_owner from public.verification_requests where id = p_request_id;
  if found then
    if existing_owner = p_user_id then return p_request_id; end if;
    raise exception 'Verification request is unavailable' using errcode = '22023';
  end if;

  if profile_row.verification_status not in ('draft', 'rejected') or not exists (
    select 1 from public.campuses c join public.universities u on u.id = c.university_id
    where c.id = profile_row.campus_id and u.id = profile_row.university_id and c.is_active and u.is_active
  ) then
    raise exception 'Profile cannot be submitted' using errcode = '22023';
  end if;

  insert into public.verification_requests (id, user_id, university_id, campus_id)
  values (p_request_id, p_user_id, profile_row.university_id, profile_row.campus_id);

  for evidence in
    select name, metadata from storage.objects
    where bucket_id = 'verification-evidence' and name like p_request_id::text || '/%'
    limit 6
  loop
    document_count := document_count + 1;
    document_kind := split_part(split_part(evidence.name, '/', 2), '.', 1);
    document_mime := evidence.metadata ->> 'mimetype';
    size_text := evidence.metadata ->> 'size';
    if document_count > 5 or size_text is null or size_text !~ '^[0-9]{1,6}$'
      or document_kind not in ('cnic_front', 'cnic_back', 'student_card_front', 'student_card_back', 'address_proof')
      or document_kind = any(seen_kinds) or document_mime is null
      or document_mime not in ('image/jpeg','image/png') then
      raise exception 'Invalid verification evidence' using errcode = '22023';
    end if;
    expected_path := p_request_id::text || '/' || document_kind ||
      case document_mime when 'image/jpeg' then '.jpg' else '.png' end;
    if size_text::integer not between 1 and 500000 or evidence.name <> expected_path then
      raise exception 'Invalid verification evidence' using errcode = '22023';
    end if;
    seen_kinds := array_append(seen_kinds, document_kind);
    insert into sathchalo_private.verification_documents (request_id, kind, private_path, mime_type, file_size)
    values (p_request_id, document_kind, evidence.name, document_mime, size_text::integer);
  end loop;

  if not seen_kinds @> array['cnic_front', 'cnic_back', 'student_card_front', 'address_proof'] then
    raise exception 'Required verification evidence is incomplete' using errcode = '22023';
  end if;

  insert into sathchalo_private.private_identities (user_id, sealed_identity, cnic_digest, key_version)
  values (p_user_id, p_sealed_identity, p_cnic_digest, p_key_version)
  on conflict (user_id) do update set
    sealed_identity = excluded.sealed_identity,
    cnic_digest = excluded.cnic_digest,
    key_version = excluded.key_version,
    updated_at = clock_timestamp();

  update public.profiles set verification_status = 'pending', review_reason = null
  where id = p_user_id;
  insert into public.audit_logs (actor_id, action, target_type, target_id)
  values (p_user_id, 'student_verification.submitted', 'verification_request', p_request_id);
  return p_request_id;
end;
$$;

revoke all on function public.submit_student_verification(uuid, uuid, bytea, bytea, smallint)
  from public, anon, authenticated, service_role;
grant execute on function public.submit_student_verification(uuid, uuid, bytea, bytea, smallint)
  to service_role;

commit;
