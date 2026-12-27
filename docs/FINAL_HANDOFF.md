# SathChalo academic beta handoff

Updated 28 December 2026. The owner authorized full application promotion to main
and explicitly deferred phone testing. This is an academic beta, not a production
or app-store certification. Historical checkpoints remain dated in PROJECT_STATUS.md.

## Artifact and installation

Version **0.1.0-beta.13 / code 14**, package `pk.edu.sathchalo.app`.
ARM64 Android 7 / API 24 or newer; internet required. Install over the previous
beta to retain data. Metro, Expo Go and a PC are unnecessary after installation.

- File: `SathChalo-0.1.0-beta.13-arm64.apk`; 34,049,351 bytes.
- Build source: `cdb850e5adcde6c0e0e82f45a8c85ef308f8dc90`.
- SHA256: `21533E97A45ED8F0C2444068E820EC58C60D7A8AD6F0DE46A3B86BB4D2338328`.
- Generated academic test certificate, matching previous beta installations.
- Signature, 16 KB alignment, non-debuggable standalone bundle, permissions and
  four known server-credential exclusions were checked on 28 December.
- Current closeout changes are tests/documentation only; runtime sources still
  match this build.

[Download beta.13 APK](https://github.com/Hassaan-Ahmad906/SathChalo/releases/download/v0.1.0-beta.13/SathChalo-0.1.0-beta.13-arm64.apk) | [Release notes](https://github.com/Hassaan-Ahmad906/SathChalo/releases/tag/v0.1.0-beta.13).
Application [PR #3](https://github.com/Hassaan-Ahmad906/SathChalo/pull/3) merged at `5a871b4b6133d11f7e16440696230d421d407e45`.
Final release-documentation changes follow through a separate normal PR.

## Delivered scope

University/campus selection and .edu.pk Google/email authentication; inbox OTP
and recovery; immediate Home with server-controlled privileges; private student
and separate driver/vehicle approval; reviewer/coordinator/admin coverage fallback;
scoped member/team moderation, reports, appeals, ratings and official contacts.

Calendar rides, public meeting points, discovery filters, linked search/map
selection, fastest recommendations and pale alternatives, atomic seats, trip
completion/history, shared driver-controlled routes and opt-in foreground GPS.
Authorized private chat, activity notifications and consented bounded voice/video
calls. Deterministic matching, ride comparisons and editable mapped fuel estimates.
Medium mobile components, dark/light/device appearance and approved Forward branding.

See STAFF_OPERATIONS.md for authority, UNIVERSITY_DIRECTORY.md for the reviewed
national catalogue, LIVE_MAPS.md for mapping/privacy, and TEST_REPORT.md for evidence.
University email ownership alone does not verify enrollment. No staff self-review
or client-side role assignment is permitted. All privileged staff actions require
current scope and authenticator MFA; tenant/private data access stays server enforced.

## Final PC validation

Fresh unit166/166, backend394/394, TypeScript/lint, read-only hosted1188/1188
contracts and39/39 migration history pass. Public19 scenarios pass across initial
17/19 plus corrected2/2; configured167 scenarios pass across initial165/167 plus
corrected2/2. These are passing evidence across corrected runs, not clean single
full-browser runs. All17 anonymous staff and10 map/location boundaries pass.
Full-history credential scanning reports no findings. Prior27 December emulator
update/session/profile/support acceptance is retained separately.

## Operating handoff

Use SETUP.md for local review, ACCOUNT_SETUP_GUIDE.md and STAFF_SETUP.md for accounts,
AUTH_EMAIL_TEMPLATES.md for the implemented OTP templates, and DEMO.md for rehearsal.
Use OPERATIONS.md for read-only schema/history checks, pilot budgets and escalation;
RECOVERY.md distinguishes synthetic database recovery from hosted/storage recovery.
Do not replay existing migrations or signup activation. Keep secrets in ignored
local/provider configuration and private evidence in restricted storage.

Free/no-billing plans remain mandatory. Academic pilot caps are 30 accounts,
50 rides and 100 bookings; pause optional usage before limits, rather than enable
billing. Calls are limited to five minutes with no recording. Evidence deletion
remains disabled. No new provider setting, role assignment or real identity was
changed during closeout. Preserve the unrelated owner's local setup-guide edit.

## Acceptance limits and future operation

The owner explicitly skipped phone testing for this closeout. Fresh physical
video-fit/received-HD, moving GPS/two-device synchronization, device controls,
weak-network and repeated latency measurements remain deferred, not passed.
Prior dated emulator/phone evidence is retained without being relabelled fresh.
Fresh unused-address inbox signup and live private staff-MFA rehearsal need owner
sessions. Automated fixtures cannot prove those private checks.

Before real institutional use, confirm authorized university contacts/reviewers,
enrollment authority, retention/backup policy and current provider dashboards.
See ACCEPTANCE.md for the full checklist. None of these limitations is hidden by
calling this an academic release. Background navigation, recording, telephony,
payments, recurring rides, behavioral personalization, profile-photo upload and
store distribution remain outside this MVP. No paid AI service is required.

Fresh 28 December synthetic recovery passes with 65 identical table fingerprints,
RLS/private/cross-campus denial, exact retry and seat restoration. Its isolated
container was removed; no hosted data or Storage binary backup was involved.

The unauthenticated public APK download was independently verified on 28 December:
34,049,351 bytes and SHA256 match the checked local artifact. GitHub also reports
the matching uploaded-asset digest. Previous release assets are retained.
