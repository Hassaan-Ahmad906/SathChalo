-- REVIEW ONLY until the owner explicitly approves activation.
-- First confirm SMTP, Confirm email ON, Confirm Signup OTP template saved,
-- correct redirects, and an updated app available for the controlled beta.
-- Run only as a trusted operator in the existing development project.
begin;
do $$
declare changed integer;
begin
  perform 1 from sathchalo_private.email_auth_control where singleton for update;
  if not found then raise exception 'Email admission configuration is missing'; end if;
  update sathchalo_private.email_auth_control set enabled=true where singleton and not enabled;
  get diagnostics changed = row_count;
  if changed=1 then
    insert into public.audit_logs(action,target_type,reason) values
      ('auth.email_registration.enabled','auth_configuration','Trusted operator activated the controlled beta after explicit owner approval and sender/template checks.');
  end if;
end $$;
select public.get_email_sign_up_setup();
commit;
-- Rollback, only if later authorized: update sathchalo_private.email_auth_control set enabled=false where singleton;
