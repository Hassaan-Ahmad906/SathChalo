-- Only explicitly published work contacts are shown to students, never Auth data.
begin;
create table sathchalo_private.reviewer_support_contacts (
  assignment_id uuid primary key references public.staff_assignments(id) on delete restrict,
  office_name text not null check(char_length(office_name) between 2 and 120 and office_name !~ '[[:cntrl:]]'),
  email text not null default '' check(char_length(email)<=254 and email !~ '[[:cntrl:]]'),
  phone text not null default '' check(char_length(phone)<=24 and phone !~ '[[:cntrl:]]'),
  location text not null default '' check(char_length(location)<=180 and location !~ '[[:cntrl:]]'),
  office_hours text not null default '' check(char_length(office_hours)<=120 and office_hours !~ '[[:cntrl:]]'),
  published boolean not null default false,
  updated_at timestamptz not null default clock_timestamp(),
  check(not published or email<>'' or phone<>'')
);
alter table sathchalo_private.reviewer_support_contacts enable row level security;
revoke all on sathchalo_private.reviewer_support_contacts from public,anon,authenticated,service_role;

create function public.get_my_verification_support()
returns jsonb language plpgsql stable security definer set search_path=pg_catalog as $$
declare site uuid; site_name text; university_name text; contacts jsonb;
begin
  if auth.uid() is null then raise exception 'Sign in required' using errcode='42501';end if;
  select p.campus_id,c.name,u.name into site,site_name,university_name
    from public.profiles p join public.campuses c on c.id=p.campus_id and c.university_id=p.university_id and c.is_active
    join public.universities u on u.id=c.university_id and u.is_active where p.id=auth.uid();
  select coalesce(jsonb_agg(x.contact order by x.office_name,x.assignment_id),'[]'::jsonb) into contacts from (
    select a.id assignment_id,d.office_name,jsonb_build_object('name',d.office_name,'email',d.email,'phone',d.phone,
      'location',d.location,'hours',d.office_hours) contact
    from public.staff_assignments a join sathchalo_private.reviewer_support_contacts d on d.assignment_id=a.id
    where a.campus_id=site and a.role='university_admin' and a.is_active and (a.expires_at is null or a.expires_at>now())
      and d.published order by d.office_name,a.id limit 20
  ) x;
  return jsonb_build_object('campusName',site_name,'universityName',university_name,'contacts',contacts);
end;
$$;

create function public.get_reviewer_support_contacts(p_actor uuid,p_mfa boolean)
returns jsonb language plpgsql stable security definer set search_path=pg_catalog as $$
declare items jsonb;
begin
  if p_actor is null or p_mfa is distinct from true then raise exception 'Reviewer access required' using errcode='42501';end if;
  select coalesce(jsonb_agg(jsonb_build_object('assignmentId',a.id,'campusName',c.name,'universityName',u.name,
    'name',coalesce(d.office_name,''),'email',coalesce(d.email,''),'phone',coalesce(d.phone,''),
    'location',coalesce(d.location,''),'hours',coalesce(d.office_hours,''),'published',coalesce(d.published,false)) order by c.name,a.id),'[]'::jsonb)
    into items from public.staff_assignments a join public.campuses c on c.id=a.campus_id and c.university_id=a.university_id and c.is_active
    join public.universities u on u.id=c.university_id and u.is_active
    left join sathchalo_private.reviewer_support_contacts d on d.assignment_id=a.id
    where a.user_id=p_actor and a.role='university_admin' and a.is_active and (a.expires_at is null or a.expires_at>now());
  if jsonb_array_length(items)=0 then raise exception 'Reviewer access required' using errcode='42501';end if;
  if jsonb_array_length(items)>120 then raise exception 'Too many assignments' using errcode='54000';end if;
  return items;
end;
$$;

create function public.set_reviewer_support_contact(p_actor uuid,p_mfa boolean,p_assignment uuid,p_name text,
  p_email text,p_phone text,p_location text,p_hours text,p_published boolean)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare assignment public.staff_assignments; changed uuid;
begin
  if p_actor is null or p_mfa is distinct from true then raise exception 'Reviewer access required' using errcode='42501';end if;
  select a.* into assignment from public.staff_assignments a where a.id=p_assignment for update;
  if assignment.id is null or assignment.user_id<>p_actor or assignment.role<>'university_admin' or not assignment.is_active
    or (assignment.expires_at is not null and assignment.expires_at<=now())
    or not exists(select 1 from public.campuses c join public.universities u on u.id=c.university_id and u.is_active
      where c.id=assignment.campus_id and c.university_id=assignment.university_id and c.is_active)
    then raise exception 'Reviewer access required' using errcode='42501';end if;
  p_name:=btrim(p_name);p_email:=btrim(p_email);p_phone:=btrim(p_phone);p_location:=btrim(p_location);p_hours:=btrim(p_hours);
  if p_name is null or p_email is null or p_phone is null or p_location is null or p_hours is null or p_published is null
    or char_length(p_name) not between 2 and 120 or char_length(p_email)>254 or char_length(p_phone)>24
    or char_length(p_location)>180 or char_length(p_hours)>120
    or concat(p_name,p_email,p_phone,p_location,p_hours) ~ '[[:cntrl:]]'
    or (p_email<>'' and (p_email !~ '^[A-Za-z0-9.!#$%&''*+/=?^_`{|}~-]+@([A-Za-z0-9]([A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z]{2,63}$'
      or split_part(p_email,'@',1) ~ '^\.|\.$|\.\.'))
    or (p_phone<>'' and (p_phone !~ '^\+?[0-9 ()-]{7,24}$' or char_length(regexp_replace(p_phone,'[^0-9]','','g')) not between 7 and 15))
    or (p_published and p_email='' and p_phone='') then raise exception 'Check contact details' using errcode='22023';end if;
  insert into sathchalo_private.reviewer_support_contacts as d(assignment_id,office_name,email,phone,location,office_hours,published)
    values(p_assignment,p_name,p_email,p_phone,p_location,p_hours,p_published)
    on conflict(assignment_id) do update set office_name=excluded.office_name,email=excluded.email,phone=excluded.phone,
      location=excluded.location,office_hours=excluded.office_hours,published=excluded.published,updated_at=clock_timestamp()
    where (d.office_name,d.email,d.phone,d.location,d.office_hours,d.published) is distinct from
      (excluded.office_name,excluded.email,excluded.phone,excluded.location,excluded.office_hours,excluded.published)
    returning assignment_id into changed;
  if changed is not null then
    insert into public.audit_logs(actor_id,action,target_type,target_id)
      values(p_actor,case when p_published then 'support.contact_published' else 'support.contact_hidden' end,'staff_assignment',p_assignment);
  end if;
  return jsonb_build_object('saved',true);
end;
$$;
revoke all on function public.get_my_verification_support(),public.get_reviewer_support_contacts(uuid,boolean),
  public.set_reviewer_support_contact(uuid,boolean,uuid,text,text,text,text,text,boolean) from public,anon,authenticated,service_role;
grant execute on function public.get_my_verification_support() to authenticated;
grant execute on function public.get_reviewer_support_contacts(uuid,boolean),
  public.set_reviewer_support_contact(uuid,boolean,uuid,text,text,text,text,text,boolean) to service_role;
commit;
