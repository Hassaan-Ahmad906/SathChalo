begin;
-- Tokens and installation proofs are never readable through application roles.
-- The client retains a random v4 UUID in native secure storage; only its hash
-- is stored here. Changing accounts requires that same installation proof.
create table sathchalo_private.push_control (
  id integer primary key check(id=1),
  enabled boolean not null default false
);
insert into sathchalo_private.push_control(id) values(1);
create table sathchalo_private.push_devices (
  id uuid primary key default gen_random_uuid(),
  installation_hash bytea not null unique check(octet_length(installation_hash)=32),
  user_id uuid not null references public.profiles(id) on delete restrict,
  token text unique,
  enabled boolean not null default true,
  created_at timestamptz not null default clock_timestamp(),
  updated_at timestamptz not null default clock_timestamp(),
  expires_at timestamptz not null default clock_timestamp()+interval '7 days',
  check(token is null or (octet_length(token) between 32 and 4096 and token ~ '^[A-Za-z0-9_:/+=.-]+$')),
  check(not enabled or token is not null),
  check(isfinite(expires_at) and isfinite(updated_at) and expires_at>updated_at)
);
create index push_devices_owner on sathchalo_private.push_devices(user_id);
alter table sathchalo_private.push_control enable row level security;
alter table sathchalo_private.push_devices enable row level security;
revoke all on sathchalo_private.push_control,sathchalo_private.push_devices from public,anon,authenticated,service_role;

create function sathchalo_private.push_installation_hash(p_installation uuid)
returns bytea language plpgsql immutable set search_path=pg_catalog as $$
begin
  if p_installation is null or p_installation::text !~ '^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$' then
    raise exception 'Check notification setup' using errcode='22023';
  end if;
  return sha256(convert_to(p_installation::text,'UTF8'));
end;
$$;

create function public.get_push_setup(p_installation uuid default null)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare actor uuid:=auth.uid(); fingerprint bytea; available boolean;
begin
  if actor is null then raise exception 'Sign in to manage notifications' using errcode='42501'; end if;
  if p_installation is not null then fingerprint:=sathchalo_private.push_installation_hash(p_installation); end if;
  select enabled and sathchalo_private.current_student(actor) into available from sathchalo_private.push_control where id=1;
  return jsonb_build_object('available',coalesce(available,false),'registered',coalesce(available,false) and exists(
    select 1 from sathchalo_private.push_devices where installation_hash=fingerprint and user_id=actor
      and enabled and expires_at>clock_timestamp()));
end;
$$;

create function public.register_push_device(p_installation uuid,p_token text)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare actor uuid:=auth.uid(); fingerprint bytea; device sathchalo_private.push_devices%rowtype;
begin
  perform sathchalo_private.lock_chat_reader(actor);
  fingerprint:=sathchalo_private.push_installation_hash(p_installation);
  if p_token is null or octet_length(p_token) not between 32 and 4096 or p_token !~ '^[A-Za-z0-9_:/+=.-]+$' then
    raise exception 'Check notification setup' using errcode='22023';
  end if;
  -- All registry writers take this mutex after any profile/directory locks.
  -- Atomic ownership transfer cannot leave the same token on two accounts.
  perform pg_advisory_xact_lock(hashtextextended('sathchalo:push-devices',0));
  if not (select enabled from sathchalo_private.push_control where id=1) then
    raise exception 'Push notifications are unavailable' using errcode='55000';
  end if;
  select * into device from sathchalo_private.push_devices where installation_hash=fingerprint for update;
  if exists(select 1 from sathchalo_private.push_devices where token=p_token and installation_hash<>fingerprint) then
    raise exception 'Notification registration could not be completed' using errcode='42501';
  end if;
  if device.id is not null and device.user_id=actor and device.token=p_token and device.enabled
    and device.expires_at>clock_timestamp()+interval '1 day' then
    return jsonb_build_object('registered',true);
  end if;
  if (select count(*) from sathchalo_private.push_devices where user_id=actor and enabled and expires_at>clock_timestamp()
    and (device.id is null or id<>device.id))>=2 then
    raise exception 'Two notification devices are already enabled' using errcode='54000';
  end if;
  if (device.id is null or device.user_id<>actor) and
    (select count(*) from sathchalo_private.push_devices where user_id=actor)>=4 then
    raise exception 'Ask your university to reset notification devices' using errcode='54000';
  end if;
  if device.id is null then
    if (select count(*) from sathchalo_private.push_devices)>=120 then
      raise exception 'Academic device allowance reached' using errcode='54000';
    end if;
    insert into sathchalo_private.push_devices(installation_hash,user_id,token) values(fingerprint,actor,p_token);
  else
    update sathchalo_private.push_devices set user_id=actor,token=p_token,enabled=true,
      updated_at=clock_timestamp(),expires_at=clock_timestamp()+interval '7 days' where id=device.id;
  end if;
  return jsonb_build_object('registered',true);
end;
$$;

create function public.unregister_push_device(p_installation uuid)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare actor uuid:=auth.uid(); fingerprint bytea;
begin
  if actor is null then raise exception 'Sign in to manage notifications' using errcode='42501'; end if;
  fingerprint:=sathchalo_private.push_installation_hash(p_installation);
  perform pg_advisory_xact_lock(hashtextextended('sathchalo:push-devices',0));
  -- Revoked/expired students must still be able to opt out. A delayed logout
  -- from the old account cannot unregister the new account's transferred token.
  update sathchalo_private.push_devices set enabled=false,token=null
    where installation_hash=fingerprint and user_id=actor;
  return jsonb_build_object('registered',false);
end;
$$;

revoke all on function sathchalo_private.push_installation_hash(uuid) from public,anon,authenticated,service_role;
revoke all on function public.get_push_setup(uuid),public.register_push_device(uuid,text),public.unregister_push_device(uuid)
  from public,anon,authenticated,service_role;
grant execute on function public.get_push_setup(uuid),public.register_push_device(uuid,text),public.unregister_push_device(uuid) to authenticated;
commit;
