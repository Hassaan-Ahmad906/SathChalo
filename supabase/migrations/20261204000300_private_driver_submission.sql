begin;
create table public.driver_verification_requests (
  id uuid primary key,
  user_id uuid not null references public.driver_credentials(user_id) on delete restrict,
  vehicle_id uuid not null references public.vehicles(id) on delete restrict,
  university_id uuid not null references public.universities(id) on delete restrict,
  campus_id uuid not null,
  status text not null default 'pending' check(status in ('pending','verified','rejected')),
  review_reason text check(review_reason is null or char_length(review_reason)<=300),
  licence_class text not null,
  expires_on date not null,
  vehicle_type text not null,
  model text not null,
  color text not null,
  passenger_capacity integer not null,
  submitted_at timestamptz not null default clock_timestamp(),
  foreign key(campus_id,university_id) references public.campuses(id,university_id) on delete restrict
);
create unique index driver_one_pending on public.driver_verification_requests(user_id) where status='pending';
create index driver_request_owner_time on public.driver_verification_requests(user_id,submitted_at desc);
create index driver_request_campus_queue on public.driver_verification_requests(campus_id,status,submitted_at);
alter table public.driver_verification_requests enable row level security;
revoke all on public.driver_verification_requests from public,anon,authenticated,service_role;
grant select on public.driver_verification_requests to authenticated,service_role;
create policy driver_requests_read_own on public.driver_verification_requests for select to authenticated using(user_id=(select auth.uid()));
create table sathchalo_private.driver_upload_attempts (
  request_id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.driver_credentials(user_id) on delete restrict,
  vehicle_id uuid not null references public.vehicles(id) on delete restrict,
  university_id uuid not null,
  campus_id uuid not null,
  driver_updated_at timestamptz not null,
  vehicle_updated_at timestamptz not null,
  snapshot jsonb not null check(jsonb_typeof(snapshot)='object'),
  state text not null default 'uploading' check(state in ('uploading','submitted','failed')),
  created_at timestamptz not null default clock_timestamp(),
  expires_at timestamptz not null default clock_timestamp()+interval '5 minutes'
);
create index driver_upload_owner_time on sathchalo_private.driver_upload_attempts(user_id,created_at desc);
create table sathchalo_private.driver_private_details (
  request_id uuid primary key references public.driver_verification_requests(id) on delete restrict,
  sealed_details bytea not null check(octet_length(sealed_details) between 29 and 8192),
  key_version smallint not null check(key_version>0)
);
create table sathchalo_private.driver_documents (
  request_id uuid not null references public.driver_verification_requests(id) on delete restrict,
  kind text not null check(kind in ('licence_front','licence_back','vehicle_registration','vehicle_photo')),
  private_path text not null unique,
  mime_type text not null check(mime_type in ('image/jpeg','image/png')),
  file_size integer not null check(file_size between 1 and 500000),
  primary key(request_id,kind),
  check(private_path='driver/'||request_id::text||'/'||kind||case mime_type when 'image/jpeg' then '.jpg' else '.png' end)
);
alter table sathchalo_private.driver_upload_attempts enable row level security;
alter table sathchalo_private.driver_private_details enable row level security;
alter table sathchalo_private.driver_documents enable row level security;
revoke all on sathchalo_private.driver_upload_attempts,sathchalo_private.driver_private_details,sathchalo_private.driver_documents from public,anon,authenticated,service_role;

create function public.begin_driver_verification_upload(p_user_id uuid,p_vehicle_id uuid)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare p public.profiles%rowtype; d public.driver_credentials%rowtype; v public.vehicles%rowtype;
  request_id uuid:=gen_random_uuid(); snapshot jsonb;
begin
  select * into p from public.profiles where id=p_user_id for update;
  if not found or p.verification_status<>'verified' or p.verification_valid_until<=clock_timestamp() then raise exception 'Driver submission is unavailable' using errcode='22023'; end if;
  select * into d from public.driver_credentials where user_id=p_user_id for update;
  if not found or d.status not in ('draft','rejected','verified') or d.university_id<>p.university_id or d.campus_id<>p.campus_id
    or d.expires_on<(clock_timestamp() at time zone 'Asia/Karachi')::date then raise exception 'Driver submission is unavailable' using errcode='22023'; end if;
  select * into v from public.vehicles where id=p_vehicle_id and driver_id=p_user_id for update;
  if not found or v.status not in ('draft','rejected','verified') or v.university_id<>p.university_id or v.campus_id<>p.campus_id
    then raise exception 'Driver submission is unavailable' using errcode='22023'; end if;
  perform 1 from public.campuses c join public.universities u on u.id=c.university_id
    where c.id=p.campus_id and c.university_id=p.university_id and c.is_active and u.is_active for share of c,u;
  if not found or exists(select 1 from public.driver_verification_requests where user_id=p_user_id and status='pending')
    then raise exception 'Driver submission is unavailable' using errcode='22023'; end if;
  if exists(select 1 from sathchalo_private.driver_upload_attempts where user_id=p_user_id and
    ((state='uploading' and expires_at>clock_timestamp()) or created_at>clock_timestamp()-interval '1 minute'))
    or (select count(*) from sathchalo_private.driver_upload_attempts where user_id=p_user_id and created_at>clock_timestamp()-interval '1 hour')>=5
    then raise exception 'Please wait before submitting again' using errcode='P0001'; end if;
  snapshot:=jsonb_build_object('licenceClass',d.licence_class,'expiresOn',d.expires_on,'vehicleType',v.vehicle_type,'model',v.model,'color',v.color,'passengerCapacity',v.passenger_capacity);
  insert into sathchalo_private.driver_upload_attempts(request_id,user_id,vehicle_id,university_id,campus_id,driver_updated_at,vehicle_updated_at,snapshot)
    values(request_id,p_user_id,p_vehicle_id,p.university_id,p.campus_id,d.updated_at,v.updated_at,snapshot);
  return jsonb_build_object('requestId',request_id,'snapshot',snapshot);
end;
$$;

create function public.submit_driver_verification(p_request_id uuid,p_user_id uuid,p_vehicle_id uuid,p_sealed_details bytea,p_key_version smallint)
returns uuid language plpgsql security definer set search_path=pg_catalog as $$
declare p public.profiles%rowtype; d public.driver_credentials%rowtype; v public.vehicles%rowtype; a sathchalo_private.driver_upload_attempts%rowtype;
  evidence record; kind text; mime text; size_text text; seen text[]:='{}';
begin
  select * into p from public.profiles where id=p_user_id for update;
  if not found then raise exception 'Driver upload is unavailable' using errcode='22023'; end if;
  select * into d from public.driver_credentials where user_id=p_user_id for update;
  select * into v from public.vehicles where id=p_vehicle_id and driver_id=p_user_id for update;
  select * into a from sathchalo_private.driver_upload_attempts where request_id=p_request_id and user_id=p_user_id and vehicle_id=p_vehicle_id for update;
  if not found then raise exception 'Driver upload is unavailable' using errcode='22023'; end if;
  if a.state='submitted' then
    if exists(select 1 from sathchalo_private.driver_private_details where request_id=p_request_id and sealed_details=p_sealed_details and key_version=p_key_version) then return p_request_id; end if;
    raise exception 'Driver submission changed' using errcode='22023';
  end if;
  if a.state<>'uploading' or a.expires_at<=clock_timestamp() or p.verification_status<>'verified' or p.verification_valid_until<=clock_timestamp()
    or d.user_id is null or v.id is null or d.status not in ('draft','rejected','verified') or v.status not in ('draft','rejected','verified')
    or p.university_id<>a.university_id or p.campus_id<>a.campus_id or d.university_id<>a.university_id or d.campus_id<>a.campus_id
    or v.university_id<>a.university_id or v.campus_id<>a.campus_id or d.updated_at<>a.driver_updated_at or v.updated_at<>a.vehicle_updated_at
    or d.expires_on<(clock_timestamp() at time zone 'Asia/Karachi')::date
    or p_sealed_details is null or octet_length(p_sealed_details) not between 29 and 8192 or p_key_version is null or p_key_version<1
    then raise exception 'Driver upload is unavailable' using errcode='22023'; end if;
  perform 1 from public.campuses c join public.universities u on u.id=c.university_id
    where c.id=p.campus_id and c.university_id=p.university_id and c.is_active and u.is_active for share of c,u;
  if not found then raise exception 'Driver upload is unavailable' using errcode='22023'; end if;
  insert into public.driver_verification_requests(id,user_id,vehicle_id,university_id,campus_id,licence_class,expires_on,vehicle_type,model,color,passenger_capacity)
    values(p_request_id,p_user_id,p_vehicle_id,a.university_id,a.campus_id,d.licence_class,d.expires_on,v.vehicle_type,v.model,v.color,v.passenger_capacity);
  for evidence in select name,metadata from storage.objects where bucket_id='verification-evidence' and name like 'driver/'||p_request_id::text||'/%' limit 5 loop
    kind:=split_part(split_part(evidence.name,'/',3),'.',1);mime:=evidence.metadata->>'mimetype';size_text:=evidence.metadata->>'size';
    if kind not in ('licence_front','licence_back','vehicle_registration','vehicle_photo') or kind=any(seen) or mime is null or mime not in ('image/jpeg','image/png')
      or size_text is null or size_text!~'^[0-9]{1,6}$' then raise exception 'Invalid driver evidence' using errcode='22023'; end if;
    if size_text::integer not between 1 and 500000 or evidence.name<>('driver/'||p_request_id::text||'/'||kind||(case mime when 'image/jpeg' then '.jpg' else '.png' end))
      then raise exception 'Invalid driver evidence' using errcode='22023'; end if;
    seen:=array_append(seen,kind);
    insert into sathchalo_private.driver_documents(request_id,kind,private_path,mime_type,file_size) values(p_request_id,kind,evidence.name,mime,size_text::integer);
  end loop;
  if cardinality(seen)<>4 then raise exception 'Required driver evidence is incomplete' using errcode='22023'; end if;
  insert into sathchalo_private.driver_private_details values(p_request_id,p_sealed_details,p_key_version);
  update public.driver_credentials set status='pending',approved_vehicle_types='{}',verified_by=null,verified_at=null where user_id=p_user_id;
  update public.vehicles set status='pending',verified_by=null,verified_at=null where id=p_vehicle_id;
  update sathchalo_private.driver_upload_attempts set state='submitted' where request_id=p_request_id;
  insert into public.audit_logs(actor_id,action,target_type,target_id,reason) values(p_user_id,'driver_verification.submitted','driver_verification_request',p_request_id,'manual_driver_review_required');
  return p_request_id;
end;
$$;

create function public.abort_driver_verification_upload(p_request_id uuid,p_user_id uuid)
returns boolean language plpgsql security definer set search_path=pg_catalog as $$
declare a sathchalo_private.driver_upload_attempts%rowtype;
begin
  perform 1 from public.profiles where id=p_user_id for update;
  if not found then return false; end if;
  perform 1 from public.driver_credentials where user_id=p_user_id for update;
  select * into a from sathchalo_private.driver_upload_attempts where request_id=p_request_id and user_id=p_user_id;
  if not found then return false; end if;
  perform 1 from public.vehicles where id=a.vehicle_id and driver_id=p_user_id for update;
  select * into a from sathchalo_private.driver_upload_attempts where request_id=p_request_id and user_id=p_user_id for update;
  if a.state='submitted' or exists(select 1 from public.driver_verification_requests where id=p_request_id) then return false; end if;
  update sathchalo_private.driver_upload_attempts set state='failed' where request_id=p_request_id;
  return true;
end;
$$;
revoke all on function public.begin_driver_verification_upload(uuid,uuid),public.submit_driver_verification(uuid,uuid,uuid,bytea,smallint),public.abort_driver_verification_upload(uuid,uuid) from public,anon,authenticated,service_role;
grant execute on function public.begin_driver_verification_upload(uuid,uuid),public.submit_driver_verification(uuid,uuid,uuid,bytea,smallint),public.abort_driver_verification_upload(uuid,uuid) to service_role;
commit;
