# SathChalo current report

Updated 28 December 2026 (Asia/Karachi).

## Academic closeout

The functional academic MVP is implemented. The owner has authorized merging the
complete application to main and finalizing the project, with phone testing skipped
for now. Normal reviewed merges and genuine history are retained. Fresh private
inbox/MFA, institutional and physical acceptance is not substituted with test fixtures.

Application PR #3 is merged on main at `5a871b4b6133d11f7e16440696230d421d407e45`.
[Academic beta.13 is published](https://github.com/Hassaan-Ahmad906/SathChalo/releases/tag/v0.1.0-beta.13). No production rollout, billing change, evidence purge or new staff
assignment is part of this closeout. See PROJECT_STATUS.md for the action record.

## Checked Android artifact

- Version: **0.1.0-beta.13 / code 14**, ARM64 / Android 7 (API 24)+.
- Build source: `cdb850e5adcde6c0e0e82f45a8c85ef308f8dc90`.
- File: `SathChalo-0.1.0-beta.13-arm64.apk`, **34,049,351 bytes**.
- SHA256: `21533E97A45ED8F0C2444068E820EC58C60D7A8AD6F0DE46A3B86BB4D2338328`.
- Fresh signature, 16 KB alignment, standalone/non-debuggable, package/ABI/permission
  and four known server-credential exclusions pass on 28 December.
- The academic test certificate matches earlier builds. Install over the old beta
  to retain data; internet is required, but Metro/Expo Go/a PC are not.
- Prior 27 December emulator update/session/profile/support acceptance is retained;
  no new phone or media test is performed today. See APK_BETA13_HANDOFF.md.

[Download current beta.13 APK](https://github.com/Hassaan-Ahmad906/SathChalo/releases/download/v0.1.0-beta.13/SathChalo-0.1.0-beta.13-arm64.apk).
Historical APKs remain available. The published tag names the actual build source.

## Implemented scope

| Area | Functionality |
| --- | --- |
| Accounts | `.edu.pk` Google/email signup, university/campus selection, inbox OTP/resend, provisioned staff access, recovery and immediate Home |
| Verification | Private student identity/address evidence, manual review, rejection/resubmission and separate licence/vehicle approval |
| National directory | Reviewed 286 university / 487 location records; 285 universities and 403 locations selectable; no implied endorsement |
| Rides | Calendars, public meeting points, hard filters, atomic seats, cancellations, started/completed trips and history |
| Maps | Linked search/map selection, fastest recommendation, pale alternatives, shared driver-controlled routes and consented foreground progress |
| Communication | Authorized chat/history/unread/reconnect/block, generic push/foreground banners and consented limited voice/video |
| Assistance | Explained deterministic preference matching, eligible-result comparisons and editable mapped fuel estimates |
| Feedback / staff | Ratings/reports/appeals, reviewer/coordinator/admin fallback, scoped member/team controls, coverage and published university support |
| Appearance | Medium typography/components, light/dark/device appearance, approved Forward logos and optional motion |
| Operations | Private storage/RLS, server authorization, source/deployment agreement, bounded quotas and retained audit/history |

Reviewer availability means current eligible assignments, not online presence.
Coordinator fallback is campus-bound; global administrator fallback applies only
when neither campus role covers the applicant. No self-review, automatic student
approval or client-assigned staff role is permitted. See STAFF_OPERATIONS.md.

## Current checks

- Fresh full unit suite: **166/166**; full backend suite: **394/394**.
- TypeScript/lint pass. Public browser: all 19 scenarios have passing evidence
  across initial 17/19 and corrected 2/2. Configured browser: all 167 scenarios have passing evidence across initial 165/167
  and corrected 2/2 runs.
- Read-only hosted audit: **1,188/1,188 contracts**, **39/39 migration versions**,
  no differences, repair or replay. All 17 anonymous staff authorization probes pass.
- Full Git history scan reports no findings. Runtime app sources still match the
  existing APK build source; current changes are test harness/documentation only.
- Pilot aggregates: 8 accounts, 2 student profiles, 12 rides, 7 bookings, 14 evidence
  objects/281,091 bytes and 27,424,435 database bytes; zero active calls/push devices.
  All measured application budgets are below 50%. This is not a provider billing audit.

## Deferred and excluded

Phone video-fit/received-HD, moving GPS, device controls, weak-network and repeated
latency measurements are explicitly deferred by the owner. Fresh unused-address
inbox signup and live private-MFA staff rehearsal require owner-controlled sessions.
Official university contacts, enrollment authority, retention/recovery policy and
provider dashboards require stakeholder review before real deployment.

Evidence deletion remains disabled; no real identity evidence was used in QA.
Free/no-billing plans and pilot caps remain. Background navigation/tracking,
recording, telephony, payments, recurring rides, behavioral personalization,
profile-photo upload and store publication remain outside this MVP. Foreground
GPS is implemented, not a future feature. See ACCEPTANCE.md and OPERATIONS.md.

Fresh 28 December synthetic recovery passes with 65 identical table fingerprints,
RLS/private/cross-campus denial, exact retry and seat restoration. Its isolated
container was removed; no hosted data or Storage binary backup was involved.

The unauthenticated public APK download was independently verified on 28 December:
34,049,351 bytes and SHA256 match the checked local artifact. GitHub also reports
the matching uploaded-asset digest. Previous release assets are retained.
