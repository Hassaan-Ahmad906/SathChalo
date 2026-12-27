# Scoped staff workflows

26 December update: [Staff operations](STAFF_OPERATIONS.md) is the current
permission matrix. Coordinators now manage assigned-campus reviewers/member
access and eligible fallback applications; global administrators handle uncovered
applications and cross-university operations. The earlier aggregate-only and
reviewer-only contact restrictions below are historical. Staff may publish only
their own official work contact; no role may impersonate another staff member.
Use migrations20261226000200 through20261226000500 and the current four staff
bundles; development schema/history is verified. Existing provisioned accounts,
TOTP and explicit expiry/campus assignments remain required.

## Reviewer contact for verification support

Migration `20261215000200_reviewer_support_contacts.sql` and the updated
`staff-workflows` function are installed in development. An assigned campus
reviewer confirms TOTP, opens **Reviewer contact**, enters their official
office/name and work email or phone, optionally adds location/hours, enables
publication and saves. The contact belongs to that reviewer's own current
campus assignment. Each reviewer controls their own contact; coordinators and
system administrators cannot publish as a reviewer without that assignment.

Students use Account → Account support or Verification support on their
application status. The app reads only contacts for their saved campus and
never displays private staff login details automatically. Without a published
contact it shows an honest empty state. Staff must supply the real office
details; there is no seeded phone/email or automatic institutional endorsement.
Publication can be disabled; inactive/expired assignments disappear from new
student reads. Email/dialer actions use the device's installed apps.

Read-only permissions check: `supabase/checks/reviewer-support-security.sql`.
New staff operations `support` and `setSupport` use the existing online/signed
MFA verifier; their SQL functions remain service-only. Student read RPC
`get_my_verification_support` takes no campus or user ID from the client.
Exact repeated saves do not duplicate audit entries. Reconcile an uncertain
save by reloading before editing again. No role assignments are made by setup.

## Existing reports, roles and campus views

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
