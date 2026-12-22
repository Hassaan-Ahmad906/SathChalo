# SathChalo current report

Updated22 December2026 (Asia/Karachi). The functional MVP is implemented as a
controlled academic beta. Email signup is activated with owner approval; private
PC password recovery is owner-confirmed. Fresh signup, physical/performance and
institutional acceptance remain; this is not a production-ready declaration.

## Local authentication update — beta.6

22 December audit/fix source4008a3e: new isolated OTP password recovery, improved
expired-code cleanup and six complete template/subject files. Owner confirmed
Gmail SMTP and signup OTP template saved, then explicitly approved only email
signup activation. That switch is now ON, confirmation required; other live
settings unchanged. After replacing the Reset Password template, the owner
confirms numeric-code receipt, password update and new-password Home on the PC.
Fresh unused-address signup, old-password rejection and phone OTP/reset remain
unverified.
Unit131, full backend319 plus focused email4, browser12/14 initially then corrected
focused2/2, layout3/3 and TypeScript/lint pass. History110 commits scanned clean.
Beta.6/code7 is built locally; see AUTH_AUDIT.md for checksum and exact steps.

## Published beta.5 build

[Download beta.5](https://github.com/Hassaan-Ahmad906/SathChalo/releases/download/v0.1.0-beta.5/SathChalo-0.1.0-beta.5-arm64.apk). Public source/size/server digest match.


Beta.5/code6, source e983e3788e04bf964247b0c6f194364d54e64487 on develop.
ARM64/API24+,33,764,760 bytes; SHA256
144E42934AB9BCF231EC0B47DEE2BA05BFAC5213C6F15A366577F93AE313E904.
Build4m48s/933 tasks,49 executed. Signature/alignment/known-secret absence and
same-certificate update pass. Preserved AVD installs/restores Home; ARM translation
is launch evidence, not matching-ABI media/performance. See APK_BETA5_HANDOFF.md.

## Completed functionality

| Area | Current implementation |
| --- | --- |
| Accounts | .edu.pk Google, provisioned email/password, immediate Home, native secure restoration/logout, separate signup/sign-in |
| New email signup | .edu.pk email/password, inbox OTP confirmation, resend cooldown; implemented/deployed; admission ON after owner approval, real delivery pending |
| National directory | Reviewed HEC snapshot286 universities/487 locations;285 universities/403 locations selectable; preserved pilot IDs/scopes |
| Signup campus | Searchable university/campus choice, account-bound local preference, new-profile prefill without automatic approval |
| Verification | Private encrypted student evidence, separate driver/licence/vehicle review, scoped signed-TOTP reviewer decisions and official support publication |
| Rides | Map/list/public landmarks, hard filters/explainable matching/contribution estimates, atomic bookings, cancellations, trip lifecycle/history |
| Communication | Private authorized chat/unread/history/block, generic FCM, foreground voice/video with current eligibility, limits and revocation |
| Feedback/staff | Completed-trip ratings/reports, campus moderation/appeals, coordinator aggregates, system staff assignments/audit |
| UI | Dark/light/device appearance, readable mobile controls, contained navigation selection, branding, aligned profile/progress and chat blocks |
| Operations | Least-privilege RLS/private storage, schema/history audit, synthetic recovery, bounded/disabled evidence deletion and free-tier guards |

## Current validation

Latest authentication validation:131 client unit tests and full backend319/319
plus updated email/activation4/4 pass. Browser initial12/14, corrected focused
signup/recovery2/2 and existing narrow-phone/Google layout3/3 pass. TypeScript/lint
pass. Prior hosted schema1035/1035 and history31/31 match. Public admission is
now ON after the approved activation; confirmation remains required. Read-only
readiness checks created no accounts or emails. Staged credential scans are clean.
Owner privately confirms live PC numeric recovery and new-password sign-in.

Follow-up QA: Docker recovered. Three independent PostgreSQL signup races pass
(email first, Google first and duplicate email retry). Expanded dump/restore
compares55 identical tables and retains catalogue403 selectable locations,
email admission OFF, confirmed-email token policy, private denial and seat/retry
invariants. Test-owned containers are disposed; hosted data is untouched.

Owner confirms Android Google sign-in resolved17 December after beta.4. Prior
real phone/browser audio/video reception, native cutoff/revocation, native
permission fallback, actual trip/rating/report/staff review and chat recovery
remain recorded in TEST_REPORT.md and ACCEPTANCE.md. They are not repeated
beta.5 physical acceptance. No fresh media calls were made in this update.

## Remaining activation and acceptance

1. Accept fresh unused-address university signup and physical-phone OTP/reset;
   privately check old-password rejection and live TTL/redirect allowlist. PC reset
   OTP/password update/new-password Home are owner-confirmed. Confirmation must
   stay on. See AUTH_AUDIT.md.
2. Complete broader physical phone regression, received-HD720p/repeated p95 and
   weak-network targets. Prior received sample was360x640, not HD acceptance.
3. Real institutional contacts, enrollment authority, retention/recovery policy
   and downstream provider quota dashboards need stakeholder acceptance before
   real deployment. Evidence deletion remains disabled.

PC preview: http://localhost:8083 (stable review mode; restart after edits).
No paid service, billing, public production rollout, main merge or role weakening
was introduced. Staff assignments remain explicitly scoped; no user can select a
staff role. FR-10 personalization/FR-11 recurrence, payments, recordings, telephony,
live GPS and app-store publication remain outside this approved MVP.
