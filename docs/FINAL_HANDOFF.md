# SathChalo academic beta handoff

Updated 28 December 2026. Published as an academic prerelease after normal [PR #6](https://github.com/Hassaan-Ahmad906/SathChalo/pull/6) merge at `c10156fbbac244ac5b1fd92ebab56d059fcdd57e`. The independent public download matches the checked file's byte count and SHA256.

## Installation

- Version **0.1.0-beta.14 / code 15**, package `pk.edu.sathchalo.app`.
- File `SathChalo-0.1.0-beta.14-arm64.apk`; **34,096,159 bytes**; ARM64, Android 7 / API 24+.
- Actual build source `41abcac2b6408ee0ca9b2d70795542f6b250fb5d`.
- SHA256 `04AA967E76F4A1805F90726B30CFFAF492A08C2410A1AC5161661E14D418ACB5`.
- Academic test certificate matches beta.13; install over the previous beta to retain data. Internet is required; Metro, Expo Go and a PC are unnecessary after installation.

[Download APK](https://github.com/Hassaan-Ahmad906/SathChalo/releases/download/v0.1.0-beta.14/SathChalo-0.1.0-beta.14-arm64.apk) | [Release notes](https://github.com/Hassaan-Ahmad906/SathChalo/releases/tag/v0.1.0-beta.14).

## Delivered project

The functional academic MVP includes university account admission and OTP recovery, separate student/driver/vehicle evidence review, scoped staff portals and fallback, calendars and atomic bookings, linked route maps/shared foreground progress, private messaging, bounded voice/video, ratings/moderation and accessible university work contacts.

Map SDK warming without hidden tile downloads; explicit My location and private current-position centering; linked search/pins and existing shared driver-controlled routing; focused chat and university-support cards with detail sheets; proportionate headings/shadows and reduced-motion-aware interactions. Android permission consent now preserves its public map picker, one-shot positioning requests foreground GPS without extra accuracy-settings prompts, and the camera waits for map readiness. Ordinary backgrounding still clears local location.

Smart commute is optional, explained and session-only: it reads at most 50 authorized completed trips only after an explicit Analyze action and suggests an editable repeated route/time. Existing matching and fuel assistance remain. No external AI model or paid inference is used.

Incoming calls and activity use distinct audible Android channels and generic server notifications requesting PRIVATE visibility. Android controls lock-screen policy and can retain inherited channel visibility; see PUSH_SETUP.md. Optional weekly local commute tips default OFF and remain separate from account alerts. OS permission, notification settings, force-stop state and network still govern delivery; no automatic background camera/microphone join is added.

The reviewed directory contains **286 universities / 497 locations**, with **285 universities / 411 locations selectable**. The official-source supplement adds eight selectable teaching sites; conditional, uncertain and field-facility entries remain inactive. Selection never grants verification or institutional endorsement.

## Final verification

- **190/190 unit tests**, **398/398 backend tests**, TypeScript and lint pass.
- Clean packaged configured browser suite **170/170**; clean production public suite **18/18** plus **1/1** development-only caller preview. The production preview correctly redirects to Welcome.
- Five affected map browser assertions pass after the Android permission correction. The Windows runner needed its verified owned server stopped at teardown; its wrapper exit was nonzero, so this is assertion evidence, not a clean process exit.
- Read-only hosted schema **1,188/1,188**, migration history **39/39**, anonymous authorization boundaries and FCM server OAuth pass. OAuth validation sent zero pushes.
- Fresh synthetic recovery preserves **65 table fingerprints**, RLS/tenant/private denial, exact retries and seats, including **411 selectable locations**. The disposable container is removed.
- Full Git-history credential scan has no findings. APK signature, 16 KB alignment, standalone/non-debuggable bundle, ARM64 / API 24, permissions, four known server-credential exclusions and absence of synthetic QA configuration pass.

Fresh emulator checks are recorded against this exact file in APK_BETA14_HANDOFF.md. The update retains the existing approved synthetic account; it does not reset data or alter approval records.

## Operations and resuming work

Use SETUP.md, PROJECT_STATUS.md and CURRENT_REPORT.md for current state; ACCOUNT_SETUP_GUIDE.md and STAFF_SETUP.md for roles; AUTH_EMAIL_TEMPLATES.md for OTP-compatible templates; LIVE_MAPS.md and PUSH_SETUP.md for map/location/notification limits; DEMO.md for rehearsal; OPERATIONS.md and RECOVERY.md for read-only audits and synthetic recovery. Do not replay applied migrations, bootstrap accounts or signup activation. Preserve the owner's unrelated uncommitted setup-guide edit.

Free/no-billing plans and 30-account/50-ride/100-booking pilot caps remain. Server-only secrets stay in ignored/provider configuration, private evidence stays restricted, five-minute calls have no recording and evidence deletion stays disabled. Existing approval, MFA, tenant and atomic-seat controls are unchanged.

## Known limitations and future acceptance

Physical-phone video fit/received HD, moving GPS/two-device synchronization, device controls, weak-network and repeated latency acceptance remain deferred at the owner's request. Fresh unused-address inbox signup and private staff-MFA rehearsal need owner-controlled sessions. Emulator, browser fixtures and source checks do not replace these checks. No fresh end-to-end FCM receipt or real-phone HD claim is made for this build.

Before real university use, confirm authorized reviewers/contacts, enrollment authority, retention/recovery policy, current provider quotas and privacy approval. This is a test-signed academic beta. No billing, store release, evidence deletion, private credential publication or real identity review is authorized.

Background navigation/tracking, recording, telephony, payments, recurring rides, persisted profiling, profile-photo upload and store distribution are outside this MVP. No asynchronous work or production certification is implied by finalizing this academic handoff.
