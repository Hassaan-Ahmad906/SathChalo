# SathChalo

**[Download beta 0.1.0-beta.1](https://github.com/Hassaan-Ahmad906/SathChalo/releases/download/v0.1.0-beta.1/SathChalo-0.1.0-beta.1-arm64.apk)** · [Release notes](https://github.com/Hassaan-Ahmad906/SathChalo/releases/tag/v0.1.0-beta.1) · [Beta guide](docs/BETA_RELEASE.md).

Google sign-in accepts valid .edu.pk email domains; live PC Home entry passes.
Student, driver and staff approval remain separate. This checked, test-signed
beta still has physical-device/media/performance acceptance limits.

Current development state (15 December): the updated standalone APK includes
feedback, scoped staff workspaces and hard search filters. Actual Android FCM
send, background receipt and authenticated inbox-only tap pass. Synthetic
database export/restore passes. Private 30-day evidence retention is deployed
with deletion disabled. Operational and final device/media checks remain. This is not a
release-ready build. Actual Redmi-to-browser received video/audio now pass;
remaining physical/control acceptance is recorded separately. See [current report](docs/CURRENT_REPORT.md),
[push setup](docs/PUSH_SETUP.md) and [preview APK guide](docs/ANDROID_PREVIEW.md)
for current evidence.

Verified carpooling for university students across Pakistan. The PUCIT team is building student/driver review, shared rides, private booking-linked messaging and foreground voice/video calling.

The UI was approved on **30 November 2026**. The public repository is [Hassaan-Ahmad906/SathChalo](https://github.com/Hassaan-Ahmad906/SathChalo). The signed-in portal, private student and separate driver/vehicle verification, campus-scoped staff review, atomic ride bookings, maps/matching, chat, alerts, feedback and minimum staff workspaces are implemented. Physical phone/browser voice/video reception now has observed and owner-confirmed samples; remaining controls and release acceptance remain open. Authentication never grants protected privileges. See [scope amendments](docs/SCOPE_UPDATES.md) and [credential review](docs/SECURITY_REVIEW.md).

- [Approved Figma design](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=22-106)
- [Current status and approval record](docs/PROJECT_STATUS.md)
- [Current development report](docs/CURRENT_REPORT.md)
- [Development plan](docs/IMPLEMENTATION_PLAN.md)
- [Windows setup](docs/SETUP.md)
- [Install/rebuild the standalone Android preview](docs/ANDROID_PREVIEW.md)
- [Free Firebase setup, step by step](docs/FIREBASE_SETUP.md)
- [Architecture and privacy boundaries](docs/ARCHITECTURE.md)
- [Technical decisions](docs/DECISIONS.md)
- [Test evidence](docs/TEST_REPORT.md)
- [V4 T01–T27 acceptance index](docs/ACCEPTANCE.md)
- [Synthetic recovery drill](docs/RECOVERY.md)
- [Private evidence retention](docs/EVIDENCE_RETENTION.md)
- [Migration history, pilot budgets and handoff operations](docs/OPERATIONS.md)
- [Development reviewer and authenticator setup](docs/STAFF_SETUP.md)
- [Scoped reports, appeals and staff workflows](docs/STAFF_WORKFLOWS_SETUP.md)
- [Product specification V4.0](docs/PROJECT_SPEC.md)
- [Execution workflow](docs/MASTER_PROMPT.md)
- [Design baseline and full frame index](docs/UI_BASELINE.md)
- [Implemented screens and asset provenance](docs/UI_IMPLEMENTATION.md)

## Run the PC preview

From this folder in PowerShell:

```powershell
npm.cmd ci
npm.cmd run web:review -- -ClearCache
```

Review mode uses one worker and disables file watching to avoid the observed Expo SSR unknown-module error. Restart the server after code changes. Use `npm.cmd run web -- --port 8083` when actively authoring with hot reload; the stable review command is recommended for testing sessions. It changes no account, credential or Android configuration.

Open http://localhost:8083. This is a local development preview, not a production website. Get started opens Create account with university Google registration; I have an account opens sign-in with Google and the provisioned-password fallback. Both screens let you switch between these paths. Configure the public Supabase URL/publishable key in an ignored .env; use a synthetic account created in Supabase Authentication. Sign-in opens Home immediately. Requests contains student and driver applications/status; Account contains profile, password support and sign-out. Approved students see their status without repeated application prompts. Home access does not grant protected privileges. Verified students can apply to drive with licence and vehicle evidence; Home now opens Find a ride, Offer a ride and My trips; protected actions still require current approvals. Google sign-in now supports eligible .edu.pk accounts in the configured Testing audience. A browser reload forgets the in-memory auth session; native sessions use SecureStore. The header's appearance icon opens System/Light/Dark choices. Scrollbar indicators are hidden while necessary content scrolling remains available. The explicitly labelled /design-review/voice-call route previews call layout in development only and connects no media.

Assigned university reviewers can open student and driver applications from Staff workspace after confirming their authenticator. Private previews clear on expiry, while the current page and review choices stay in memory. Resume review checks access again; changed applications reset the checks. Driver approval requires explicit checks, supported vehicle types and reviewed capacity. See [setup](docs/SETUP.md) and [current validation](docs/CURRENT_REPORT.md) for the live-test limits and remaining work.

```powershell
npm.cmd run typecheck
npm.cmd run lint
npm.cmd run test:ui
npm.cmd run test:auth
npm.cmd run test:unit
npm.cmd run test:db
npm.cmd run test:db:race
npm.cmd run check:supabase
npm.cmd run check:rides
npm.cmd run export:web
```

UI checks use an installed Chrome browser without downloading a browser or using your personal browser profile. On this managed Windows environment, allow normal process-tree access for the test run so it can stop its own Metro helper. Exports, screenshots, dependency caches and reports are ignored by Git.

For Windows Android testing, start the AVD in Android Studio's Device Manager and run `npm.cmd run android:windows`. Use `npm.cmd run android:check` to verify Java, ADB and device readiness, and `npm.cmd run android:studio` to open the generated project. The runner uses native Metro port 8084. The local debug APK has built and run on the Android 37 emulator. See [setup and current build evidence](docs/SETUP.md) for USB phone testing. Phone/browser reception is demonstrated; HD and repeated quality targets remain unmeasured.

## Stack and operating limits

React Native and TypeScript with Expo local Android development builds; Supabase Auth/PostgreSQL/private Storage/Realtime/Edge Functions; MapLibre/MapTiler; LiveKit WebRTC; FCM; deterministic TypeScript ranking and contribution calculation.

Use the approved no-cost services and verify current eligibility before setup. No paid AI APIs, billing-enabled cloud projects, call recordings or in-app payment collection. The pilot is limited to 30 synthetic accounts, 50 rides and 100 bookings. Profile-photo uploads have not been added; the approved UI uses initials.

## Collaboration

Use `develop` with pull requests into `main`. The initial documentation baseline seeds both branches in the new empty repository; subsequent changes go through develop and PR review. Each completed logical task must be reviewed, validated, documented, committed and immediately pushed before the next task is marked complete.

Never put secrets or actual student documents in Git, chat, screenshots or logs. `.env.example` contains only empty public-client configuration fields. Configure server-only secrets in the provider's secret manager when that integration is reached.

## Current validation and assessment

Latest complete runs: 304 backend tests, 118 client tests, 38 actual PostgreSQL concurrency cases and 10 calling UI scenarios pass. The latest connected-video audio-choice change also passes two focused calling UI scenarios and an actual render regression. Deployed schema matches 999 contracts, all 29 migration versions are recorded, and synthetic export/restore preserves 52 tables plus authorization and booking invariants. TypeScript/lint pass. Actual private-MFA report resolution/campus overview, matching-ABI denied-camera audio fallback and native missed-message recovery are observed. See [test evidence](docs/TEST_REPORT.md) for actual outcomes and limits.

The current standalone ARM64 APK includes a17b9d2: refresh/logout recovery, bounded media cleanup and proactive audio-only fallback, plus feedback, staff and filters. Signature, alignment and known server-key checks pass. The preceding preview is owner-confirmed on Redmi Note 13; update that phone with the current APK. Actual phone/browser video reception (360 x 640), audio, PC mute/unmute, end and cleanup pass; final physical/network acceptance remains. See [APK guide](docs/ANDROID_PREVIEW.md) for the checksum and [assessment walkthrough](docs/DEMO.md) for demonstration steps.

University Google OAuth is configured; actual private PC Home entry and no automatic privilege are verified. The staff-provisioned sign-in fallback remains available. Phone/browser video reception is observed/owner-confirmed, and the owner confirms an audible PC test tone on Redmi in a connected voice call. Live staff report resolution/campus overview, native denied-camera audio fallback and outage recovery now pass. Final physical controls/network and repeated HD/latency checks remain; the latest emulator video trial ends safely before native Connected confirmation, so poor-network fallback is not marked passed. Provider quota review remains. Six moderate SVG dependency/tooling advisories remain; no high/critical entries were reported. Evidence deletion remains disabled pending operating-policy approval. Keep the PR draft and main stable until acceptance and owner release approval.

Run the read-only operational checks with `npm run check:schema`, `npm run check:history` and `npm run check:pilot`. The real synthetic recovery drill is `npm run test:recovery`. Read [operations](docs/OPERATIONS.md) before any deployment or maintenance. Historical implementation checkpoints remain in PROJECT_STATUS.md and TEST_REPORT.md rather than serving as current setup instructions.
