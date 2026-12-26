# SathChalo current report

## 25 December map extension

Inline Android/web maps, public endpoints, shortest/fastest routing and confirmed
foreground GPS implemented. Development schema1,093/history33 match; unit143,
backend336 plus location12, four SQL races and affected browser coverage pass.
See LIVE_MAPS.md for exact privacy/quotas/evidence. Local beta.7/code8 is built,
checked and installed on the preserved AVD; public release remains beta.6.
APK_BETA7_HANDOFF.md records source/checksum/install. Native dark maps render
correctly with Hardware GPU; SwiftShader label artifacts are emulator-specific
in the comparative test. Final localhost8083 returns200. Moving-phone/two-device GPS and native road
coverage remain open. No background tracking, traffic-aware ETA, billing,
Auth/SMTP or staff-scope changes.

## 24 December PC closeout

The owner cannot perform private inbox/phone tests now, so this session completed
PC-verifiable work only. The authenticated browser run exercised133 scenarios:
127 passed and6 failed in27.4m. Failures were stale test expectations/fixtures:
Google callback wait, four old dark-color assertions and the missing staff-support
read mock. After correction,13/13 targeted cases pass in3.3m and cover all6
failures. All133 scenarios have passing evidence across those runs; no single
clean133-case run is claimed. Application/backend source remains unchanged.

Fresh TypeScript/lint,56/56 hosted anonymous boundaries,1,035 schema contracts and
31 migration records pass. Complete public beta.6 download/hash now passes.
Operations/recovery/staff guides identify the current deployment and implemented
features. No new APK is needed. Fresh unused-address signup, phone OTP/controls,
HD/p95/weak-network and institutional acceptance remain manual and unclaimed.

Main handoff approved22 December: README now provides the APK, installation,
feature summary, student/driver/staff workflow, setup, validation and operating
limits. The owner authorizes PR #1 promotion from develop to main with history
preserved. The authoritative merge record is
https://github.com/Hassaan-Ahmad906/SathChalo/pull/1 .

Updated24 December2026 (Asia/Karachi). The functional MVP is implemented as a
controlled academic beta. Email signup is activated with owner approval; private
PC password recovery is owner-confirmed. Fresh signup, physical/performance and
institutional acceptance remain; this is not a production-ready declaration.

## Latest authentication update — beta.6

22 December audit/fix source4008a3e: new isolated OTP password recovery, improved
expired-code cleanup and six complete template/subject files. Owner confirmed
Gmail SMTP and signup OTP template saved, then explicitly approved only email
signup activation. That switch is now ON, confirmation required; other live
settings unchanged. After replacing the Reset Password template, the owner
confirms numeric-code receipt, password update and new-password Home on the PC.
Fresh unused-address signup, old-password rejection and phone OTP/reset remain
unverified.
Final release regression:131/131 unit,320/320 backend,14/14 affected authentication
browser (3.5 minutes), TypeScript/lint pass. The complete affected browser rerun
supersedes the earlier12/14 initial run; it used a60-second per-test budget.
Current pre-release history scan:113 commits/3.84 MB, no findings. Beta.6/code7
is built and rechecked; see APK_BETA6_HANDOFF.md for publication and checksum.

## Current Android APK

[Download beta.6](https://github.com/Hassaan-Ahmad906/SathChalo/releases/download/v0.1.0-beta.6/SathChalo-0.1.0-beta.6-arm64.apk).
Published as an academic prerelease; public source/size/server digest match.
Complete public-download verification passes24 December:33,776,464 public bytes
hash to the SHA256 below. Native resume completed the earlier validated public
range; no release asset or app source changed. Earlier transfer timeouts are
superseded. Both the public download and checked local APK are available.
Version0.1.0-beta.6/code7, source4008a3e5ae80e12df8b3f2b75fc36de7a8a65dab.
ARM64/API24+,33,776,464 bytes; SHA256
F937FF952F41BAC33A5BAE9D9BB3AC7F16F3FF6F027A044355375155468E9B8A.
Generated test signing, same certificate as prior beta. Signature/alignment/
standalone/known-server-key absence pass; preserved AVD update/restored Home was
verified. ARM translation is launch evidence, not phone media/performance.
Earlier betas are retained; beta.5 has no password-recovery screen.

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

Latest PC validation is the24 December broad133-case run plus13/13 targeted
follow-up, covering every initial failure. Prior131/131 unit and320/320 backend
passes remain applicable to unchanged application/backend source. Fresh
TypeScript/lint pass. Earlier native/narrow-phone evidence remains separate. Prior hosted schema1035/1035 and history31/31 match. Public admission is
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
The owner explicitly approved the academic source handoff to main through PR #1
on22 December; ongoing work retains develop and normal pull requests. No paid
service, billing, production rollout or role weakening is part of this handoff. Staff assignments remain explicitly scoped; no user can select a
staff role. FR-10 personalization/FR-11 recurrence, payments, recordings, telephony,
live GPS and app-store publication remain outside this approved MVP.
