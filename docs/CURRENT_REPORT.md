# SathChalo current report

Updated 28 December 2026 (Asia/Karachi). Published as an academic prerelease after normal [PR #6](https://github.com/Hassaan-Ahmad906/SathChalo/pull/6) merge at `c10156fbbac244ac5b1fd92ebab56d059fcdd57e`. The independent public download matches the checked file's byte count and SHA256.

## Checked Android artifact

- Version **0.1.0-beta.14 / code 15**, package `pk.edu.sathchalo.app`.
- File `SathChalo-0.1.0-beta.14-arm64.apk`; **34,096,159 bytes**; ARM64, Android 7 / API 24+.
- Actual build source `41abcac2b6408ee0ca9b2d70795542f6b250fb5d`.
- SHA256 `04AA967E76F4A1805F90726B30CFFAF492A08C2410A1AC5161661E14D418ACB5`.
- Academic test certificate matches beta.13; install over the previous beta to retain data. Internet is required; Metro, Expo Go and a PC are unnecessary after installation.

[Download current APK](https://github.com/Hassaan-Ahmad906/SathChalo/releases/download/v0.1.0-beta.14/SathChalo-0.1.0-beta.14-arm64.apk).

## Delivered scope

University/campus .edu.pk Google/email authentication, inbox OTP/recovery and immediate Home; private student and separate driver/vehicle verification; campus-scoped reviewer/coordinator/admin fallback and moderation; atomic seats, calendars, filters, shared routes and consented foreground progress; authorized chat, notifications, bounded voice/video, ratings/reports/appeals and public work contacts.

Map SDK warming without hidden tile downloads; explicit My location and private current-position centering; linked search/pins and existing shared driver-controlled routing; focused chat and university-support cards with detail sheets; proportionate headings/shadows and reduced-motion-aware interactions. Android permission consent now preserves its public map picker, one-shot positioning requests foreground GPS without extra accuracy-settings prompts, and the camera waits for map readiness. Ordinary backgrounding still clears local location.

Smart commute is optional, explained and session-only: it reads at most 50 authorized completed trips only after an explicit Analyze action and suggests an editable repeated route/time. Existing matching and fuel assistance remain. No external AI model or paid inference is used.

Incoming calls and activity use distinct audible Android channels and generic server notifications requesting PRIVATE visibility. Android controls lock-screen policy and can retain inherited channel visibility; see PUSH_SETUP.md. Optional weekly local commute tips default OFF and remain separate from account alerts. OS permission, notification settings, force-stop state and network still govern delivery; no automatic background camera/microphone join is added.

The reviewed directory contains **286 universities / 497 locations**, with **285 universities / 411 locations selectable**. The official-source supplement adds eight selectable teaching sites; conditional, uncertain and field-facility entries remain inactive. Selection never grants verification or institutional endorsement.

## Current evidence

- **190/190 unit tests**, **398/398 backend tests**, TypeScript and lint pass.
- Clean packaged configured browser suite **170/170**; clean production public suite **18/18** plus **1/1** development-only caller preview. The production preview correctly redirects to Welcome.
- Five affected map browser assertions pass after the Android permission correction. The Windows runner needed its verified owned server stopped at teardown; its wrapper exit was nonzero, so this is assertion evidence, not a clean process exit.
- Read-only hosted schema **1,188/1,188**, migration history **39/39**, anonymous authorization boundaries and FCM server OAuth pass. OAuth validation sent zero pushes.
- Fresh synthetic recovery preserves **65 table fingerprints**, RLS/tenant/private denial, exact retries and seats, including **411 selectable locations**. The disposable container is removed.
- Full Git-history credential scan has no findings. APK signature, 16 KB alignment, standalone/non-debuggable bundle, ARM64 / API 24, permissions, four known server-credential exclusions and absence of synthetic QA configuration pass.

Native acceptance: see [the exact artifact handoff](APK_BETA14_HANDOFF.md). All tests use synthetic identities/data; retained dated phone evidence is separate.

Pilot read-only aggregate: 8 accounts, 2 profiles, 12 rides, 7 bookings, 14 evidence objects / 281,091 bytes, 29,660,851 database bytes; no active calls or registered push devices after the native opt-out checks. Measured budgets remain below 50%; this is not a provider billing audit.

## Acceptance and operating limits

Physical-phone video fit/received HD, moving GPS/two-device synchronization, device controls, weak-network and repeated latency acceptance remain deferred at the owner's request. Fresh unused-address inbox signup and private staff-MFA rehearsal need owner-controlled sessions. Emulator, browser fixtures and source checks do not replace these checks. No fresh end-to-end FCM receipt or real-phone HD claim is made for this build.

Before real university use, confirm authorized reviewers/contacts, enrollment authority, retention/recovery policy, current provider quotas and privacy approval. This is a test-signed academic beta. No billing, store release, evidence deletion, private credential publication or real identity review is authorized.

Keep free/no-billing plans and pilot caps of 30 accounts, 50 rides, 100 bookings. Five-minute calls have no recording. Background navigation/tracking, telephony, payments, recurring rides, persisted behavioral profiling, profile-photo upload and store distribution remain outside this MVP. Session-only opt-in Smart commute is implemented. See ACCEPTANCE.md, OPERATIONS.md and RECOVERY.md.
