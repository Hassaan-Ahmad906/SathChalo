-- Email registration is opt-in only after custom SMTP and confirmation-template acceptance.
-- Preserve the installed hook names, Google policy and shared 30-account ceiling.
begin;
create table sathchalo_private.email_auth_control (
  singleton boolean primary key default true check(singleton),
  enabled boolean not null default false
);
insert into sathchalo_private.email_auth_control(singleton) values(true);
alter table sathchalo_private.email_auth_control enable row level security;
revoke all on sathchalo_private.email_auth_control from public,anon,authenticated,service_role;
grant select on sathchalo_private.email_auth_control to supabase_auth_admin;
create policy auth_reads_email_control on sathchalo_private.email_auth_control for select to supabase_auth_admin using(true);

-- No FK: Auth may invoke before-create before inserting the auth.users row.
create table sathchalo_private.email_signup_admissions (
  user_id uuid primary key,
  created_at timestamptz not null default clock_timestamp()
);
alter table sathchalo_private.email_signup_admissions enable row level security;
revoke all on sathchalo_private.email_signup_admissions from public,anon,authenticated,service_role;
grant select,insert,delete on sathchalo_private.email_signup_admissions to supabase_auth_admin;
create policy auth_manages_email_admissions on sathchalo_private.email_signup_admissions for all to supabase_auth_admin using(true) with check(true);

create function sathchalo_private.admit_university_email(event jsonb)
returns jsonb language plpgsql security invoker set search_path='' as $$
begin
  if event #>> '{user,app_metadata,provider}' is distinct from 'email'
    or not sathchalo_private.university_google_email(event #>> '{user,email}')
    or not coalesce((select enabled from sathchalo_private.email_auth_control where singleton),false) then
    return jsonb_build_object('error',jsonb_build_object('http_code',403,'message','University email registration is unavailable. Use Google or contact your reviewer.'));
  end if;
  if coalesce(event #>> '{user,id}','') !~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$' then
    return jsonb_build_object('error',jsonb_build_object('http_code',403,'message','Unable to prepare registration.'));
  end if;
  perform pg_advisory_xact_lock(20261215,1);
  delete from sathchalo_private.google_signup_reservations r where r.expires_at<=clock_timestamp()
    or exists(select 1 from auth.users u where u.id=r.user_id);
  delete from sathchalo_private.email_signup_admissions a where a.created_at<clock_timestamp()-interval '10 minutes'
    and not exists(select 1 from auth.users u where u.id=a.user_id);
  if not exists(select 1 from sathchalo_private.google_signup_reservations where user_id=(event #>> '{user,id}')::uuid) then
    if (select (select count(*) from auth.users)+count(*) from sathchalo_private.google_signup_reservations r
      where not exists(select 1 from auth.users u where u.id=r.user_id))>=30 then
      return jsonb_build_object('error',jsonb_build_object('http_code',403,'message','The academic pilot is full. Contact your reviewer.'));
    end if;
    insert into sathchalo_private.google_signup_reservations values((event #>> '{user,id}')::uuid,clock_timestamp()+interval '10 minutes');
  end if;
  insert into sathchalo_private.email_signup_admissions(user_id) values((event #>> '{user,id}')::uuid) on conflict(user_id) do nothing;
  return '{}'::jsonb;
end;
$$;
revoke all on function sathchalo_private.admit_university_email(jsonb) from public,anon,authenticated,service_role;
grant execute on function sathchalo_private.admit_university_email(jsonb) to supabase_auth_admin;

create or replace function public.before_university_google_user_created(event jsonb)
returns jsonb language plpgsql security invoker set search_path = '' as $$
begin
  if event #>> '{user,app_metadata,provider}' = 'email' then
    return sathchalo_private.admit_university_email(event);
  end if;
  -- app_metadata is supplied by Auth, never raw_user_meta_data/client input.
  if event #>> '{user,app_metadata,provider}' is distinct from 'google'
    or not sathchalo_private.university_google_email(event #>> '{user,email}') then
    return jsonb_build_object('error', jsonb_build_object('http_code',403,
      'message','Use Google with your university .edu.pk email, or contact your reviewer for account access.'));
  end if;
  if not coalesce((select enabled from sathchalo_private.google_auth_control where singleton),false) then
    return jsonb_build_object('error',jsonb_build_object('http_code',403,'message','University Google sign-in is not available yet.'));
  end if;
  if coalesce(event #>> '{user,id}','') !~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$' then
    return jsonb_build_object('error',jsonb_build_object('http_code',403,'message','Unable to prepare university sign-in. Please try again.'));
  end if;
  perform pg_advisory_xact_lock(20261215,1);
  delete from sathchalo_private.google_signup_reservations r
    where r.expires_at<=clock_timestamp() or exists(select 1 from auth.users u where u.id=r.user_id);
  if exists(select 1 from sathchalo_private.google_signup_reservations where user_id=(event #>> '{user,id}')::uuid) then
    return '{}'::jsonb;
  end if;
  if (select (select count(*) from auth.users) + count(*)
      from sathchalo_private.google_signup_reservations r where not exists(select 1 from auth.users u where u.id=r.user_id)) >= 30 then
    return jsonb_build_object('error',jsonb_build_object('http_code',403,'message','The academic pilot is full. Contact your university reviewer.'));
  end if;
  insert into sathchalo_private.google_signup_reservations values((event #>> '{user,id}')::uuid,clock_timestamp()+interval '10 minutes');
  return '{}'::jsonb;
end;
$$;

create or replace function public.university_google_access_token(event jsonb)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  needs_google_check boolean;
begin
  -- Only new public email accounts are marked; provisioned staff are unaffected.
  if exists(select 1 from sathchalo_private.email_signup_admissions a where a.user_id::text=event->>'user_id') then
    if not exists(select 1 from auth.users u where u.id::text=event->>'user_id'
      and u.email_confirmed_at is not null and sathchalo_private.university_google_email(u.email)
      and lower(event #>> '{claims,email}')=lower(u.email)) then
      return jsonb_build_object('error',jsonb_build_object('http_code',403,'message','Confirm your university email before signing in.'));
    end if;
  end if;
  -- Recheck OAuth sessions on refresh and after MFA. A before-create hook alone
  -- cannot restrict an existing account or a linked Google identity.
  needs_google_check := coalesce(event->>'authentication_method' in ('oauth','oauth_provider/authorization_code'),false)
    or coalesce(event #>> '{claims,app_metadata,provider}' = 'google',false)
    or exists(select 1 from jsonb_array_elements(
      case when jsonb_typeof(event #> '{claims,amr}')='array' then event #> '{claims,amr}' else '[]'::jsonb end
    ) a where a->>'method'='oauth');
  if needs_google_check and (
    not coalesce((select enabled from sathchalo_private.google_auth_control where singleton),false)
    or not exists (
      select 1 from auth.users u join auth.identities i on i.user_id=u.id
      where u.id::text=event->>'user_id'
        and i.provider='google'
        and i.identity_data->>'email_verified'='true'
        and lower(i.identity_data->>'email')=lower(u.email)
        and lower(event #>> '{claims,email}')=lower(u.email)
        and sathchalo_private.university_google_email(u.email)
    )
  ) then
    return jsonb_build_object('error',jsonb_build_object('http_code',403,
      'message','Google sign-in requires a verified university .edu.pk email.'));
  end if;
  -- Preserve every signed Auth claim, including MFA/AMR; grant no app role.
  return jsonb_build_object('claims',event->'claims');
end;
$$;

create function public.get_email_sign_up_setup()
returns jsonb language sql stable security definer set search_path='' as $$
  select jsonb_build_object('enabled',coalesce((select enabled from sathchalo_private.email_auth_control where singleton),false),'emailSuffix','.edu.pk');
$$;
revoke all on function public.get_email_sign_up_setup() from public,anon,authenticated,service_role;
grant execute on function public.get_email_sign_up_setup() to anon,authenticated;
commit;
