begin;
-- Match the displayed capability to the existing write policy. A coordinator
-- cannot offer to lift another administrator's restriction or bypass an appeal.
create function sathchalo_private.can_restore_member(p_actor uuid,p_mfa boolean,p_user uuid,p_campus uuid)
returns boolean language sql volatile security definer set search_path=pg_catalog as $$
  select p_actor is not null and p_mfa is true and p_actor<>p_user
    and exists(select 1 from public.profiles p where p.id=p_user and p.campus_id=p_campus and p.verification_status='suspended')
    and exists(select 1 from public.staff_assignments a where a.user_id=p_actor and sathchalo_private.staff_assignment_usable(a)
      and (a.role='system_admin' or(a.role='coordinator' and a.campus_id=p_campus)))
    and exists(select 1 from(select * from sathchalo_private.member_controls where user_id=p_user and action='suspend' order by created_at desc,operation_id desc limit 1) r
      where (r.actor_id=p_actor or exists(select 1 from public.staff_assignments a where a.user_id=p_actor and a.role='system_admin' and sathchalo_private.staff_assignment_usable(a)))
        and not exists(select 1 from sathchalo_private.moderation_decisions d where d.target_id=p_user and d.action='suspend' and d.created_at>=r.created_at));
$$;
revoke all on function sathchalo_private.can_restore_member(uuid,boolean,uuid,uuid) from public,anon,authenticated,service_role;

create or replace function public.get_campus_member(p_actor uuid,p_mfa boolean,p_user uuid)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare p public.profiles%rowtype;result jsonb;
begin
  select * into p from public.profiles where id=p_user;
  if p.id is null or not sathchalo_private.can_operate_campus(p_actor,p_mfa,p.campus_id) then raise exception 'Member unavailable' using errcode='42501';end if;
  result:=sathchalo_private.member_profile_data(p.id)||jsonb_build_object('canControl',p_actor<>p.id,
    'canRestore',sathchalo_private.can_restore_member(p_actor,p_mfa,p.id,p.campus_id));
  insert into public.audit_logs(actor_id,action,target_type,target_id,reason) values(p_actor,'staff.member_viewed','profile',p.id,'Campus operational profile; no private identity evidence.');
  return result;
end;
$$;
commit;
