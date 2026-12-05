-- Owner-only metadata drafts. Licence numbers and registration evidence belong
-- in the upcoming encrypted private submission, never these readable tables.
begin;
create table public.driver_credentials (
  user_id uuid primary key references public.profiles(id) on delete restrict,
  university_id uuid not null references public.universities(id) on delete restrict,
  campus_id uuid not null,
  licence_class text not null check (char_length(btrim(licence_class)) between 2 and 80 and licence_class !~ '[[:cntrl:]]' and licence_class ~ '[A-Za-z]'),
  expires_on date not null,
  status text not null default 'draft' check (status in ('draft','pending','verified','rejected','suspended','revoked')),
  approved_vehicle_types text[] not null default '{}' check (approved_vehicle_types <@ array['car','motorcycle']::text[]),
  verified_by uuid references auth.users(id) on delete restrict,
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key(campus_id,university_id) references public.campuses(id,university_id) on delete restrict,
  check (verified_by is null or verified_by<>user_id),
  check (status<>'verified' or (verified_by is not null and verified_at is not null and cardinality(approved_vehicle_types) between 1 and 2))
);
create table public.vehicles (
  id uuid primary key default gen_random_uuid(),
  driver_id uuid not null references public.driver_credentials(user_id) on delete restrict,
  university_id uuid not null references public.universities(id) on delete restrict,
  campus_id uuid not null,
  vehicle_type text not null check(vehicle_type in ('car','motorcycle')),
  model text not null check(char_length(btrim(model)) between 2 and 100 and model !~ '[[:cntrl:]]'),
  color text not null check(char_length(btrim(color)) between 2 and 40 and color !~ '[[:cntrl:]]'),
  passenger_capacity integer not null check(passenger_capacity between 1 and 8),
  status text not null default 'draft' check(status in ('draft','pending','verified','rejected','suspended','revoked')),
  verified_by uuid references auth.users(id) on delete restrict,
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key(campus_id,university_id) references public.campuses(id,university_id) on delete restrict,
  check(vehicle_type<>'motorcycle' or passenger_capacity=1),
  check(verified_by is null or verified_by<>driver_id),
  check(status<>'verified' or (verified_by is not null and verified_at is not null))
);
create index vehicles_owner_status on public.vehicles(driver_id,status);
alter table public.driver_credentials enable row level security;
alter table public.vehicles enable row level security;
revoke all on public.driver_credentials,public.vehicles from public,anon,authenticated,service_role;
grant select on public.driver_credentials,public.vehicles to authenticated,service_role;
create policy driver_credentials_read_own on public.driver_credentials for select to authenticated using(user_id=(select auth.uid()));
create policy vehicles_read_own on public.vehicles for select to authenticated using(driver_id=(select auth.uid()));
create trigger driver_credentials_touch before update on public.driver_credentials for each row execute function sathchalo_private.touch_updated_at();
create trigger vehicles_touch before update on public.vehicles for each row execute function sathchalo_private.touch_updated_at();

create function public.save_driver_draft(p_licence_class text,p_expires_on date)
returns uuid language plpgsql security definer set search_path=pg_catalog as $$
declare profile_row public.profiles%rowtype; previous public.driver_credentials%rowtype; owner_id uuid:=auth.uid();
begin
  select * into profile_row from public.profiles where id=owner_id for update;
  if not found or profile_row.verification_status<>'verified' or profile_row.verification_valid_until<=clock_timestamp() then
    raise exception 'Current student verification is required' using errcode='42501';
  end if;
  perform 1 from public.campuses c join public.universities u on u.id=c.university_id
    where c.id=profile_row.campus_id and c.university_id=profile_row.university_id and c.is_active and u.is_active for share of c,u;
  if not found then raise exception 'Current student verification is required' using errcode='42501'; end if;
  if p_licence_class is null or char_length(btrim(p_licence_class)) not between 2 and 80
    or p_licence_class ~ '[[:cntrl:]]' or p_licence_class !~ '[A-Za-z]' or p_expires_on is null
    or p_expires_on<(clock_timestamp() at time zone 'Asia/Karachi')::date then
    raise exception 'Check licence class and expiry' using errcode='22023';
  end if;
  select * into previous from public.driver_credentials where user_id=owner_id for update;
  if found and previous.status in ('pending','suspended','revoked') then raise exception 'Driver details are review-locked' using errcode='42501'; end if;
  if previous.user_id is not null and previous.licence_class=btrim(p_licence_class) and previous.expires_on=p_expires_on
    and previous.university_id=profile_row.university_id and previous.campus_id=profile_row.campus_id then return owner_id; end if;
  insert into public.driver_credentials(user_id,university_id,campus_id,licence_class,expires_on)
    values(owner_id,profile_row.university_id,profile_row.campus_id,btrim(p_licence_class),p_expires_on)
  on conflict(user_id) do update set university_id=excluded.university_id,campus_id=excluded.campus_id,licence_class=excluded.licence_class,
    expires_on=excluded.expires_on,status='draft',approved_vehicle_types='{}',verified_by=null,verified_at=null;
  insert into public.audit_logs(actor_id,action,target_type,target_id,reason)
    values(owner_id,'driver_draft.saved','driver_credentials',owner_id,'details_require_manual_review');
  return owner_id;
end;
$$;

create function public.save_vehicle_draft(p_vehicle_id uuid,p_vehicle_type text,p_model text,p_color text,p_passenger_capacity integer)
returns uuid language plpgsql security definer set search_path=pg_catalog as $$
declare profile_row public.profiles%rowtype; previous public.vehicles%rowtype; owner_id uuid:=auth.uid(); vehicle_id uuid;
begin
  select * into profile_row from public.profiles where id=owner_id for update;
  if not found or profile_row.verification_status<>'verified' or profile_row.verification_valid_until<=clock_timestamp() then
    raise exception 'Current student verification is required' using errcode='42501';
  end if;
  perform 1 from public.campuses c join public.universities u on u.id=c.university_id
    where c.id=profile_row.campus_id and c.university_id=profile_row.university_id and c.is_active and u.is_active for share of c,u;
  if not found then raise exception 'Current student verification is required' using errcode='42501'; end if;
  perform 1 from public.driver_credentials where user_id=owner_id and status not in ('suspended','revoked') for update;
  if not found then raise exception 'Driver details are required' using errcode='42501'; end if;
  if p_vehicle_type is null or p_vehicle_type not in ('car','motorcycle') or p_model is null or char_length(btrim(p_model)) not between 2 and 100 or p_model ~ '[[:cntrl:]]'
    or p_color is null or char_length(btrim(p_color)) not between 2 and 40 or p_color ~ '[[:cntrl:]]'
    or p_passenger_capacity is null or p_passenger_capacity not between 1 and 8 or (p_vehicle_type='motorcycle' and p_passenger_capacity<>1) then
    raise exception 'Check vehicle details and passenger capacity' using errcode='22023';
  end if;
  if p_vehicle_id is not null then
    select * into previous from public.vehicles where id=p_vehicle_id and driver_id=owner_id for update;
    if not found or previous.status in ('pending','suspended','revoked') then raise exception 'Vehicle details are unavailable or review-locked' using errcode='42501'; end if;
    if previous.vehicle_type=p_vehicle_type and previous.model=btrim(p_model) and previous.color=btrim(p_color) and previous.passenger_capacity=p_passenger_capacity
      and previous.university_id=profile_row.university_id and previous.campus_id=profile_row.campus_id then return previous.id; end if;
    update public.vehicles set vehicle_type=p_vehicle_type,model=btrim(p_model),color=btrim(p_color),passenger_capacity=p_passenger_capacity,
      university_id=profile_row.university_id,campus_id=profile_row.campus_id,status='draft',verified_by=null,verified_at=null where id=previous.id;
    vehicle_id:=previous.id;
  else
    if (select count(*) from public.vehicles where driver_id=owner_id and status<>'revoked')>=3 then
      raise exception 'The development pilot allows three current vehicles per driver' using errcode='22023';
    end if;
    insert into public.vehicles(driver_id,university_id,campus_id,vehicle_type,model,color,passenger_capacity)
      values(owner_id,profile_row.university_id,profile_row.campus_id,p_vehicle_type,btrim(p_model),btrim(p_color),p_passenger_capacity) returning id into vehicle_id;
  end if;
  insert into public.audit_logs(actor_id,action,target_type,target_id,reason)
    values(owner_id,'vehicle_draft.saved','vehicle',vehicle_id,'details_require_manual_review');
  return vehicle_id;
end;
$$;

-- Used by future ride transactions only AFTER locking profile -> credential -> vehicle.
-- A metadata approval is trusted only when written by the upcoming evidence-review RPC.
create function sathchalo_private.driver_is_eligible(p_user_id uuid,p_vehicle_id uuid)
returns boolean language sql security definer set search_path=pg_catalog as $$
  select exists(select 1 from public.profiles p
    join public.campuses c on c.id=p.campus_id and c.university_id=p.university_id and c.is_active
    join public.universities u on u.id=p.university_id and u.is_active
    join public.driver_credentials d on d.user_id=p.id and d.university_id=p.university_id and d.campus_id=p.campus_id
    join public.vehicles v on v.driver_id=d.user_id and v.university_id=d.university_id and v.campus_id=d.campus_id
    where p.id=p_user_id and p.verification_status='verified' and p.verification_valid_until>clock_timestamp()
      and d.status='verified' and d.expires_on>=(clock_timestamp() at time zone 'Asia/Karachi')::date
      and v.id=p_vehicle_id and v.status='verified' and v.vehicle_type=any(d.approved_vehicle_types));
$$;
create function public.get_my_driver_eligibility(p_vehicle_id uuid)
returns boolean language sql security definer set search_path=pg_catalog as $$
  select sathchalo_private.driver_is_eligible(auth.uid(),p_vehicle_id);
$$;
revoke all on function public.save_driver_draft(text,date),public.save_vehicle_draft(uuid,text,text,text,integer),public.get_my_driver_eligibility(uuid)
  from public,anon,authenticated,service_role;
grant execute on function public.save_driver_draft(text,date),public.save_vehicle_draft(uuid,text,text,text,integer),public.get_my_driver_eligibility(uuid) to authenticated;
revoke all on function sathchalo_private.driver_is_eligible(uuid,uuid) from public,anon,authenticated,service_role;
commit;
