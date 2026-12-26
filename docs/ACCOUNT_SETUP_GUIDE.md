# SathChalo account setup

15 December setup checkpoint: the owner-provided separate coordinator and
system-administrator accounts are confirmed and now have audited assignments
until29 December2026. Coordinator scope is Demo Main Campus at Demo Lahore
University (fictional); system-admin scope is global staff management. The current escalation and member/team permissions are defined in
[Staff operations](STAFF_OPERATIONS.md); no blanket reviewer role is granted. Each must sign in, open
Account → Staff workspace, set up its own authenticator and verify privately.
These are staff-only test accounts; student verification is not a prerequisite
for entering their assigned workspace. Actual IDs/passwords are not in this guide.

There are five user capabilities: student passenger, approved student driver,
university reviewer, transport coordinator and system administrator. Driver
access is an extra approval for a student, not a staff role. Staff has exactly
three role types; the number of people assigned to each type is configurable.

| Account to prepare | Login | Required approval/assignment | Allowed work |
| --- | --- | --- | --- |
| Student A | University `.edu.pk` Google, or a university-provisioned email/password account | Student profile and manual campus enrollment/identity approval | Find rides, request seats, manage own bookings, authorized chat/calls and post-trip feedback |
| Student B / driver | Separate university student account | Student approval, separate licence and vehicle approval | Student actions plus publish rides, accept/reject seat requests and manage own trips |
| Campus reviewer | Separate confirmed staff account | `university_admin` for the exact university/campus; TOTP MFA | Review student/driver evidence, approve/reject/request resubmission, handle campus reports and publish work support contact |
| Transport coordinator | Separate confirmed staff account | `coordinator` for the exact university/campus; TOTP MFA | Scoped member/team operations and aggregates; reviewer assignment; application review only when eligible campus reviewers are absent |
| Platform administrator | Separate confirmed administrative account | `system_admin`; TOTP MFA | Cross-university coverage, campus staff/member controls and audit; application fallback review when both campus roles are absent |
| Optional isolation-test student | Separate synthetic account for Campus B | Separate student verification at Campus B | Prove that Campus A staff and ride participants cannot access Campus B's protected records |

For the smallest two-person ride demo, prepare Student A, Student B/driver and
a separate reviewer. Add coordinator and platform administrator accounts to
demonstrate all staff workspaces. Use different accounts for these tests;
reviewers cannot approve their own application. All accounts count toward the
30-account academic pilot limit. Directory growth does not raise that limit.

## Creation and campus assignment

1. Create a university Google account through the app's Google sign-in flow,
   or use the documented staff-provisioned password fallback. Keep passwords
   private. Google Cloud is still in Testing, so eligible Google test users
   must be entered privately in its audience settings.
2. For students, save the correct university and campus in the profile, submit
   synthetic evidence and wait for an actual reviewer decision. Choosing an
   institution or signing in does not approve enrollment or driver access.
3. A trusted project operator bootstraps the first system-administrator role
   through the administrative process in STAFF_SETUP.md. Students cannot
   select or grant themselves staff roles.
4. A confirmed system administrator opens Staff workspace → Staff & activity
   → Assign campus staff. Select the existing account ID, reviewer/coordinator
   role, exact campus, expiry and reason; confirm and submit. No secret is
   entered into the app or committed to Git.
5. Campus assignments include the parent university. A reviewer/coordinator
   covering multiple campuses needs explicit assignments for those campuses;
   one campus assignment does not grant access to every university or campus.
6. Each staff member enrolls/confirms their own authenticator, then publishes their
   official office/work email or phone under Staff workspace → Reviewer contact.

Use only real institutional authorizations for deployment. A university head's
title alone does not confer an application role. Public catalogue inclusion
does not imply that the institution has appointed a reviewer or endorses this
project. No private staff/student email list is committed in this guide.

## New email registration

Public `.edu.pk` email/password signup is implemented and enabled after the
owner-approved Gmail SMTP/template setup22 December. Select university/campus,
use university email and confirm the emailed code. Fresh unused-address inbox
confirmation remains an owner acceptance step; an already registered address
may produce a generic signup response without a new code. Use Sign in for it.

Beta.6 includes Forgot password? with a numeric inbox code. The owner confirms
PC recovery, password update and new-password Home for a Google-origin account.
That sets a SathChalo password; the Google password is unchanged. Google sign-in
remains available. Physical-phone recovery and old-password rejection are not
claimed passed. See AUTH_AUDIT.md and AUTH_EMAIL_TEMPLATES.md.

Keep Confirm email ON, campus authorization and staff MFA intact. SMTP and
provider secrets belong only in Supabase's secure settings, never in chat/Git.

References: [staff setup](STAFF_SETUP.md), [staff workflows](STAFF_WORKFLOWS_SETUP.md),
[Supabase SMTP restrictions](https://supabase.com/docs/guides/auth/auth-smtp).
