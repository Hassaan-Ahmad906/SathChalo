# University staff workflow

The 26 December owner-approved update extends the original coordinator role.
All campus work is explicitly tagged with its university and campus. A staff
member can hold assignments for several campuses; an assignment never silently
extends to another campus of the same university. The system administrator can
select any active university/campus. Directory membership does not appoint staff.

## Who can do what

| Role | Portal and controls | Private identity evidence |
| --- | --- | --- |
| Student / approved driver | Own university details, own read-only ride profile, trip/rating summaries, Requests and published support contacts | Own submission only; no staff authority |
| University reviewer | Assigned-campus student/driver review, member directory, reports/appeals, aggregate analytics, own office contact; reasoned member/driver restrictions | A specific current eligible application, with MFA and short preview leases |
| Campus coordinator | Assigned-campus coverage, member/driver profiles, actual ratings/trip counts, reports/appeals and aggregates; appoint/remove reviewers; restrict members/drivers and allow driver reapplication | Fallback applications only when no eligible campus reviewer is assigned |
| System administrator | Cross-university coverage alerts, campus selection, member/driver controls, reviewer/coordinator assignments, audit activity, analytics and published platform support | Fallback applications only when neither eligible reviewer nor coordinator covers the applicant |

Staff always use separate confirmed accounts and TOTP MFA. No role may review
its own application, moderate its own report/counterpart case or grant itself
campus staff authority. Coordinators cannot appoint coordinators/system admins,
edit a higher-role account or act outside assigned campuses. The app does not
grant system-administrator roles; trusted owner provisioning retains that gate.

## Review routing

1. A student submits the existing complete application. Driver/licence/vehicle
   approval remains a separate request after current student approval.
2. An active, unexpired, eligible reviewer for that campus receives it first.
3. If none exists, the campus coordinator receives it. They can review using the
   same evidence/manual checks or appoint a separate confirmed reviewer.
4. If neither campus role covers the applicant, the system administrator receives
   it. University operations identifies missing roles and routed queue counts.
5. Once coverage changes, the next queue/document/decision request rechecks it.
   A coordinator's open preview cannot bypass a newly appointed reviewer.

Availability means assignment/account eligibility, not online presence. Banned,
deleted, expired and revoked staff do not count. An applicant holding the only
reviewer role does not block escalation. Nothing is auto-approved or assigned.
Pending counts exclude currently restricted or mismatched applications; lifting
an eligible pending restriction makes the request reviewable again.

One staff-assignment transaction lock serializes absence checks with assignment
changes. Final decisions still recheck current state, require evidence and manual
confirmations, retain exact operation receipts and audit the fallback. Real
PostgreSQL tests exercise both assignment/decision arrival orders.

## Portal tasks

- **University operations:** select university/campus, see coverage and queues,
  open eligible reviews and member/team tasks. Administrators see universities
  with pending fallback work across their global scope.
- **Member directory:** search name/student number with bounded pagination.
  Open a profile for actual rating distribution, bounded recent feedback with rater identities omitted,
  driver/vehicle state and completed/cancelled trip counts. Identity/address,
  phone, email, licence number, document paths and rater identities are absent.
- **Campus team:** appoint or edit confirmed staff by UID, campus role, access,
  expiry within 90 days and reason. Coordinators get reviewer choices only.
  Display names use staff-published office names; Auth login emails stay private.
- **Reports & appeals:** bounded campus case context and existing independent
  backend authorization, decisions and appeal receipts. No free browsing of chat.
- **Campus overview:** actual ride/queue counts and coarse demand groups with
  at least five distinct students. No fabricated demand or safety scores.
- **Support contact:** staff explicitly publish their own official work details.
  The platform administrator can publish a fallback office without exposing a
  personal login address.
- **Staff & activity:** global administrator's existing assignment/audit view.

Each private operational view clears on background/blur or its one-minute lease.
Resume rechecks the same selected task. Identity/document previews keep their
separate thirty-second boundary. Uncertain mutations retain an opaque operation
reference, offer status reconciliation and never automatically replay a write.

## Restriction and recovery

Every change requires an explicit person, campus, action, reason and confirmation.
“Remove access” means revocation/restriction, not deleting an account or its trip
history. Current backend checks and existing revocation triggers block affected
new ride actions, chat sending, calls and live locations. Previous media sessions are never revived.
The new controls do not silently alter agreed seats, fares or historical trips.

Only the original restricting coordinator or a system administrator can lift a
direct account restriction. A newer moderation suspension must use its original
appeal/review path. An expired student approval is not renewed by restoration.
Revoking driving preserves student status; allowing reapplication does not approve
the licence/vehicle. The student must submit and pass the existing driver review.

Students can open **Requests → Contact university team** or **Account support**.
They see only published contacts from their campus, labelled reviewer/coordinator,
and published platform contact when platform fallback applies. No contact is
invented if the office has not published one. Direct access-change notices appear
there as well. **Account → My ride profile** is read-only and always bound to the
signed-in user, including while protected ride functions are restricted.

## Deployment and testing

The development rollout uses migrations `20261226000200` through `20261226000500`
and four existing staff function bundles. No provider, SMTP, Auth hook, billing,
service secret or real staff assignment needs changing. `scripts/staff-development.mjs`
accepts only fixed migration/deployment/metadata operations. Apply each migration
once; inspect metadata after an uncertain CLI result. Use the independent schema
audit before metadata-only history recording. Do not replay applied DDL.

Existing academic guards remain: 120 staff assignments, 500 staff-role operations,
500 direct member-control operations, bounded profiles/feedback and free-provider
limits. Real institutional nomination, account provisioning, operating policy and
physical-device acceptance remain required before real deployment. See TEST_REPORT.md.

Authorization follows [OWASP's per-request, least-privilege guidance](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html).
Direct table access remains protected by [PostgreSQL row security](https://www.postgresql.org/docs/current/ddl-rowsecurity.html)
and explicit grants; service-only interfaces independently enforce action and tenant.
