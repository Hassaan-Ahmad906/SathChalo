# SathChalo account setup

15 December setup checkpoint: the owner-provided separate coordinator and
system-administrator accounts are confirmed and now have audited assignments
until29 December2026. Coordinator scope is Demo Main Campus at Demo Lahore
University (fictional); system-admin scope is global staff management. Neither
receives campus reviewer authority from these roles. Each must sign in, open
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
| Transport coordinator | Separate confirmed staff account | `coordinator` for the exact university/campus; TOTP MFA | Campus counts and aggregate demand; no private identity evidence or application approval |
| Platform administrator | Separate confirmed administrative account | `system_admin`; TOTP MFA | Assign campus staff and inspect staff/audit activity; no student/driver approval solely from this role |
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
6. Each reviewer enrolls/confirms their own authenticator, then publishes their
   official office/work email or phone under Staff workspace → Reviewer contact.

Use only real institutional authorizations for deployment. A university head's
title alone does not confer an application role. Public catalogue inclusion
does not imply that the institution has appointed a reviewer or endorses this
project. No private staff/student email list is committed in this guide.

## New email registration

Provisioned email/password login is supported. Public self-service email
registration has not been enabled in beta.2. The existing before-create hook
permits university Google registration and preserves existing provisioned
accounts. Do not turn off email confirmation or weaken that hook to get a demo
working. Custom SMTP/readiness and verified `.edu.pk` signup require the
pending follow-up; credentials belong only in Supabase's secure settings.

References: [staff setup](STAFF_SETUP.md), [staff workflows](STAFF_WORKFLOWS_SETUP.md),
[Supabase SMTP restrictions](https://supabase.com/docs/guides/auth/auth-smtp).
