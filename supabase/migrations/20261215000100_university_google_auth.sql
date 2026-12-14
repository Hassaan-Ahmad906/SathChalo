-- Google account admission is separate from student/driver verification.
-- Activate BOTH Auth hooks before enabling Google in the provider dashboard.
begin;

create table sathchalo_private.google_auth_control (
  singleton boolean primary key default true check (singleton),
  enabled boolean not null default false
);
insert into sathchalo_private.google_auth_control(singleton) values(true);
alter table sathchalo_private.google_auth_control enable row level security;
revoke all on sathchalo_private.google_auth_control from public, anon, authenticated, service_role;
grant usage on schema public, sathchalo_private to supabase_auth_admin;
grant select on sathchalo_private.google_auth_control to supabase_auth_admin;
create policy auth_reads_google_control on sathchalo_private.google_auth_control
  for select to supabase_auth_admin using (true);

-- Auth can invoke before-create outside its eventual user-insert transaction.
-- Reserve capacity instead of assuming a hook lock survives that insertion.
create table sathchalo_private.google_signup_reservations (
  user_id uuid primary key,
  expires_at timestamptz not null
);
alter table sathchalo_private.google_signup_reservations enable row level security;
revoke all on sathchalo_private.google_signup_reservations from public,anon,authenticated,service_role;
grant select,insert,delete on sathchalo_private.google_signup_reservations to supabase_auth_admin;
create policy auth_manages_google_reservations on sathchalo_private.google_signup_reservations
  for all to supabase_auth_admin using(true) with check(true);

create function sathchalo_private.university_google_email(p_email text)
returns boolean language sql immutable set search_path = '' as $$
  select coalesce(
    octet_length(p_email) between 6 and 254
    and length(split_part(p_email, '@', 1)) between 1 and 64
    and p_email ~ '^[A-Za-z0-9.!#$%&''*+/=?^_`{|}~-]+@[A-Za-z0-9.-]+$'
    and lower(split_part(p_email, '@', 2)) ~ '^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+edu\.pk$'
    and split_part(p_email, '@', 1) !~ '^\.|\.$|\.\.', false);
$$;
revoke all on function sathchalo_private.university_google_email(text) from public, anon, authenticated, service_role;
grant execute on function sathchalo_private.university_google_email(text) to supabase_auth_admin;

create function public.before_university_google_user_created(event jsonb)
returns jsonb language plpgsql security invoker set search_path = '' as $$
begin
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

create function public.university_google_access_token(event jsonb)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  needs_google_check boolean;
begin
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

revoke all on function public.before_university_google_user_created(jsonb),
  public.university_google_access_token(jsonb) from public,anon,authenticated,service_role;
grant execute on function public.before_university_google_user_created(jsonb),
  public.university_google_access_token(jsonb) to supabase_auth_admin;

create function public.get_google_sign_in_setup()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('enabled',coalesce((select enabled
    from sathchalo_private.google_auth_control where singleton),false),'emailSuffix','.edu.pk');
$$;
revoke all on function public.get_google_sign_in_setup() from public,anon,authenticated,service_role;
grant execute on function public.get_google_sign_in_setup() to anon,authenticated;
commit;
