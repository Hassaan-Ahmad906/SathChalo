# Scoped staff workflows

Migration `20261213000400_scoped_staff_workflows.sql` and the
`staff-workflows` Edge Function are deployed to the development project.
Run `npm run check:staff` and the metadata-only
`supabase/checks/staff-workflows.sql` to check the deployed boundaries.
Reconcile migration history before using `db push`.

Staff workspace links follow current server assignments. Every privileged
request requires online authentication, signed AAL2/TOTP claims, a verified
factor and a current unexpired assignment. Client-supplied actor/MFA fields
are rejected. Ordinary clients and direct service-table operations cannot
read cases or change roles. No new real staff assignment was made by this task.

- University reviewers handle campus reports and appeals. Case access is
  audited and exposes at most 30 booking messages, only after deliberate
  expansion in the UI. Reviewers cannot handle their own disputes.
- Coordinators and university reviewers see campus counts and coarse public
  pickup/time groups over 30 days. Groups below five distinct students are
  suppressed; private addresses and student identifiers are absent.
- Existing system administrators manage separate confirmed campus staff
  accounts with a reason and expiry within 90 days. The UI cannot grant global
  system-admin authority, grant access to the actor, or repurpose a student
  account. Recent audit activity is read-only.

Warning, restriction and dismissal require explicit confirmation and a reason.
Restrictions retain account support while blocking protected ride, chat and
call actions. Account notices let the affected account submit one private
appeal within 30 days. Accepted appeals cannot renew expired verification or
reactivate terminated media. Exact operation references reconcile uncertain
results; the client never automatically replays a write.

Private staff text clears on background, denial and display-lease expiry.
Expiry keeps the current case and decision stage, with an inline Resume
workspace action. Identity-document review retains its separate 30-second
lease. No private content is persisted by these screens.

Local SQL/HTTP/client, real concurrent PostgreSQL and browser tests pass; see
TEST_REPORT.md for counts and the caught expiry-format defect. Hosted metadata
and public denial probes pass. Actual signed staff interaction and these new
screens in the final Android APK remain integration checks; local fixtures
are not live staff acceptance.
