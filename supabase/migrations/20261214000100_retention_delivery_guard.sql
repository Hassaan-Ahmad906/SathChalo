begin;
-- Reauthorize each removal after claiming, preserving the already-applied
-- retention migration. Pausing prevents subsequent Storage calls in a batch.
create function public.prepare_evidence_retention(p_key text,p_lease uuid,p_kind text,p_request uuid) returns boolean
language plpgsql security definer set search_path=pg_catalog as $$
begin
  perform pg_advisory_xact_lock(hashtextextended('sathchalo:evidence-retention',0));
  return exists(select 1 from sathchalo_private.retention_control c join sathchalo_private.retention_jobs j on j.lease=c.lease
    join sathchalo_private.retention_due d on d.kind=j.kind and d.request_id=j.request_id
    where c.id=1 and c.enabled and p_key is not null and c.proof_hash=sha256(convert_to(p_key,'UTF8'))
      and c.lease=p_lease and c.lease_until>clock_timestamp()+interval '10 seconds'
      and j.kind=p_kind and j.request_id=p_request and j.completed_at is null and d.paths is not null);
end;
$$;
revoke all on function public.prepare_evidence_retention(text,uuid,text,uuid) from public,anon,authenticated,service_role;
grant execute on function public.prepare_evidence_retention(text,uuid,text,uuid) to service_role;
commit;
