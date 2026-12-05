-- University/campus directory and restricted profile drafts.
-- No client can approve verification, assign staff or write audit records.
begin;

create schema if not exists sathchalo_private;
revoke all on schema sathchalo_private from public, anon, authenticated;

create type public.student_verification_status as enum (
  'draft', 'pending', 'verified', 'rejected', 'suspended', 'deactivated'
);
revoke all on type public.student_verification_status from public;
grant usage on type public.student_verification_status to authenticated, service_role;

create table public.universities (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (char_length(btrim(name)) between 3 and 180),
  country_code text not null default 'PK' check (country_code = 'PK'),
  is_active boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.campuses (
  id uuid primary key default gen_random_uuid(),
  university_id uuid not null references public.universities(id) on delete restrict,
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (char_length(btrim(name)) between 2 and 180),
  city text not null check (char_length(btrim(city)) between 2 and 100),
  is_active boolean not null default false,
  created_at timestamptz not null default now(),
  unique (university_id, slug),
  unique (id, university_id)
);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete restrict,
  university_id uuid not null references public.universities(id) on delete restrict,
  campus_id uuid not null,
  full_name text not null check (char_length(btrim(full_name)) between 2 and 120 and full_name !~ '[[:cntrl:]]'),
  student_no text not null check (char_length(btrim(student_no)) between 2 and 64 and student_no !~ '[[:cntrl:]]'),
  verification_status public.student_verification_status not null default 'draft',
  verified_by uuid references auth.users(id) on delete restrict,
  verified_at timestamptz,
  verification_valid_until timestamptz,
  review_reason text check (review_reason is null or char_length(review_reason) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (campus_id, university_id) references public.campuses(id, university_id) on delete restrict,
  check (verified_by is null or verified_by <> id),
  check (verification_status <> 'verified' or (
    verified_by is not null and verified_at is not null
    and verification_valid_until is not null and verification_valid_until > verified_at
  ))
);
-- A draft must not reserve another student's roll number or reveal an existing
-- account through a uniqueness error. Apply this constraint only at staff approval.
create unique index profiles_verified_campus_student_no
  on public.profiles (campus_id, lower(btrim(student_no)))
  where verification_status = 'verified';
create index profiles_campus_verification on public.profiles (campus_id, verification_status);

create table public.staff_assignments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete restrict,
  role text not null check (role in ('university_admin', 'coordinator', 'system_admin')),
  university_id uuid references public.universities(id) on delete restrict,
  campus_id uuid,
  is_active boolean not null default true,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  foreign key (campus_id, university_id) references public.campuses(id, university_id) on delete restrict,
  check ((role = 'system_admin' and university_id is null and campus_id is null)
    or (role <> 'system_admin' and university_id is not null and campus_id is not null)),
  unique nulls not distinct (user_id, role, campus_id)
);
create index staff_assignments_scope on public.staff_assignments (campus_id, role, is_active);

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references auth.users(id) on delete restrict,
  action text not null check (char_length(action) between 1 and 100),
  target_type text not null check (char_length(target_type) between 1 and 80),
  target_id uuid,
  reason text check (reason is null or char_length(reason) <= 2000),
  created_at timestamptz not null default now()
);
create index audit_logs_target_time on public.audit_logs (target_type, target_id, created_at desc);

create function sathchalo_private.touch_updated_at()
returns trigger language plpgsql set search_path = pg_catalog as $$
begin
  new.updated_at = clock_timestamp();
  return new;
end;
$$;
revoke all on function sathchalo_private.touch_updated_at() from public, anon, authenticated;
create trigger profiles_touch_updated_at before update on public.profiles
for each row execute function sathchalo_private.touch_updated_at();

-- Supabase projects can have permissive default table grants. Override them
-- explicitly; RLS and column grants are independent layers of authorization.
revoke all on public.universities, public.campuses, public.profiles,
  public.staff_assignments, public.audit_logs from public, anon, authenticated;
grant usage on schema public to anon, authenticated, service_role;
grant select on public.universities, public.campuses to anon, authenticated;
grant select on public.profiles, public.staff_assignments to authenticated;
grant insert (id, university_id, campus_id, full_name, student_no)
  on public.profiles to authenticated;
grant update (university_id, campus_id, full_name, student_no)
  on public.profiles to authenticated;
revoke all on public.universities, public.campuses, public.profiles,
  public.staff_assignments, public.audit_logs from service_role;
grant select, insert, update on public.universities, public.campuses,
  public.profiles, public.staff_assignments to service_role;
grant select, insert on public.audit_logs to service_role;

alter table public.universities enable row level security;
alter table public.campuses enable row level security;
alter table public.profiles enable row level security;
alter table public.staff_assignments enable row level security;
alter table public.audit_logs enable row level security;

create policy universities_active_catalog on public.universities for select
to anon, authenticated using (is_active);
create policy campuses_active_catalog on public.campuses for select
to anon, authenticated using (is_active and exists (
  select 1 from public.universities u where u.id = campuses.university_id and u.is_active
));
create policy profiles_read_own on public.profiles for select
to authenticated using (id = (select auth.uid()));
create policy profiles_create_own_draft on public.profiles for insert
to authenticated with check (
  id = (select auth.uid()) and verification_status = 'draft'
  and exists (select 1 from public.campuses c
    where c.id = profiles.campus_id and c.university_id = profiles.university_id and c.is_active)
);
create policy profiles_edit_own_draft on public.profiles for update
to authenticated using (
  id = (select auth.uid()) and verification_status in ('draft', 'rejected')
) with check (
  id = (select auth.uid()) and verification_status in ('draft', 'rejected')
  and exists (select 1 from public.campuses c
    where c.id = profiles.campus_id and c.university_id = profiles.university_id and c.is_active)
);
create policy staff_read_own_assignment on public.staff_assignments for select
to authenticated using (user_id = (select auth.uid()));
-- Audit, role writes, approval fields and profile deletion have no client grant.
-- Authorized, MFA-protected review/role RPCs are a later migration.
commit;
