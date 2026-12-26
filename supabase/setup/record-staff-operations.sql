-- Bookkeeping only AFTER the independent full deployed-schema audit passes.
begin;
do $$
begin
 if to_regprocedure('sathchalo_private.can_restore_member(uuid,boolean,uuid,uuid)') is null
  or not has_function_privilege('service_role','public.control_campus_member(uuid,boolean,uuid,uuid,text,text)','execute')
  or has_function_privilege('authenticated','public.control_campus_member(uuid,boolean,uuid,uuid,text,text)','execute')
  or not(select relrowsecurity from pg_class where oid='sathchalo_private.member_controls'::regclass)
 then raise exception 'Staff schema must be independently verified';end if;
 if(select count(*) from supabase_migrations.schema_migrations where version not in('20261226000200','20261226000300','20261226000400','20261226000500'))<>35 then raise exception 'Review migration history first';end if;
 insert into supabase_migrations.schema_migrations(version,name) values
 ('20261226000200','review_fallbacks'),('20261226000300','staff_operations'),('20261226000400','staff_restore_capability'),('20261226000500','staff_queue_counts') on conflict(version)do nothing;
end;
$$;
commit;
