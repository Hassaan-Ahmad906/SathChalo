# SathChalo

Verified carpooling for university students across Pakistan. The PUCIT team is building student/driver review, shared rides, private booking-linked messaging and foreground voice/video calling.

The UI was approved on **30 November 2026**. The repository is [Hassaan-Ahmad906/SathChalo](https://github.com/Hassaan-Ahmad906/SathChalo); its owner made it public on 4 December. See the [credential review](docs/SECURITY_REVIEW.md). Implemented: welcome/sign-in, account support with Supabase provisioned-password authentication and password change, Light/Dark/System appearance, reusable components and local brand assets. Student verification onboarding and its private backend have a successful synthetic native submission. Staff student/driver review and private driver applications are implemented; ride publication/discovery and atomic booking have tested backend foundations. Mobile rides/bookings and real communication remain unfinished; authentication does not grant those permissions. Current scope amendments are in [SCOPE_UPDATES.md](docs/SCOPE_UPDATES.md).

- [Approved Figma design](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=22-106)
- [Current status and approval record](docs/PROJECT_STATUS.md)
- [Current development report](docs/CURRENT_REPORT.md)
- [Development plan](docs/IMPLEMENTATION_PLAN.md)
- [Windows setup](docs/SETUP.md)
- [Architecture and privacy boundaries](docs/ARCHITECTURE.md)
- [Technical decisions](docs/DECISIONS.md)
- [Test evidence](docs/TEST_REPORT.md)
- [Development reviewer and authenticator setup](docs/STAFF_SETUP.md)
- [Product specification V4.0](docs/PROJECT_SPEC.md)
- [Execution workflow](docs/MASTER_PROMPT.md)
- [Design baseline and full frame index](docs/UI_BASELINE.md)
- [Implemented screens and asset provenance](docs/UI_IMPLEMENTATION.md)

## Run the PC preview

From this folder in PowerShell:

```powershell
npm.cmd ci
npm.cmd run web -- --port 8083
```

Open http://localhost:8083. This is a local development preview, not a production website. Both welcome actions open sign-in. Configure the public Supabase URL/publishable key in an ignored .env; use a synthetic account created in Supabase Authentication. Sign-in opens Home immediately. Requests contains student and driver applications/status; Account contains profile, password support and sign-out. Approved students see their status without repeated application prompts. Home access does not grant protected privileges. Verified students can apply to drive with licence and vehicle evidence; ride booking remains visibly unavailable while unfinished. Google OAuth is not configured yet. A browser reload forgets the in-memory auth session; native sessions use SecureStore. The header's appearance icon opens System/Light/Dark choices. Scrollbar indicators are hidden while necessary content scrolling remains available. The explicitly labelled /design-review/voice-call route previews call layout in development only and connects no media.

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

For Windows Android testing, start the AVD in Android Studio's Device Manager and run `npm.cmd run android:windows`. Use `npm.cmd run android:check` to verify Java, ADB and device readiness, and `npm.cmd run android:studio` to open the generated project. The runner uses native Metro port 8084. The local debug APK has built and run on the Android 37 emulator. See [setup and current build evidence](docs/SETUP.md) for USB phone testing. Physical media quality remains unverified.

## Stack and operating limits

React Native and TypeScript with Expo local Android development builds; Supabase Auth/PostgreSQL/private Storage/Realtime/Edge Functions; MapLibre/MapTiler; LiveKit WebRTC; FCM; deterministic TypeScript ranking and contribution calculation.

Use the approved no-cost services and verify current eligibility before setup. No paid AI APIs, billing-enabled cloud projects, call recordings or in-app payment collection. The pilot is limited to 30 synthetic accounts, 50 rides and 100 bookings. Profile-photo uploads have not been added; the approved UI uses initials.

## Collaboration

Use `develop` with pull requests into `main`. The initial documentation baseline seeds both branches in the new empty repository; subsequent changes go through develop and PR review. Each completed logical task must be reviewed, validated, documented, committed and immediately pushed before the next task is marked complete.

Never put secrets or actual student documents in Git, chat, screenshots or logs. `.env.example` contains only empty public-client configuration fields. Configure server-only secrets in the provider's secret manager when that integration is reached.

Student verification: sign in → Student verification → save your profile → Continue. The private flow collects identity/address details, applicable document sides, address evidence and explicit consent, then submits for manual review. Drafts stay out of browser storage; selected photos are processed locally and sent to the authenticated private endpoint. See the [Supabase development guide](docs/SUPABASE_VERIFICATION_SETUP.md). A synthetic native submission returned 201, persisted pending with five private evidence objects and locked the profile. Successful-draft and startup orphan cleanup were verified while preserving the gallery original. Staff TOTP setup/challenge, pending queue, application/private document viewer and approve/resubmit screens are implemented. Deployed endpoints independently require verified TOTP AAL2 and current campus scope; identity decrypts only on the server and evidence uses a no-store binary proxy. Private client state clears on navigation, background, expiry or denied access. Driver/vehicle metadata, encrypted four-document uploads and signed-MFA private review/decision endpoints are deployed; driver mobile onboarding/review screens remain next. Backend tests pass 115/115. Live reviewer enrollment and private reads are verified. Live decisions, driver integration, hosted reconciliation/retention and ride/communication features remain unfinished.

The backend now protects seat requests, driver acceptance/rejection and cancellation with transactional seat counts, private exact-retry receipts and minimal notification/outbox records. Seven real concurrent PostgreSQL races pass. Mobile ride/booking screens and notification delivery remain unfinished; no booking controls are presented as live yet. See the current report and setup for the local Docker test and remaining work.

Protected trip cancellation/start/completion and participant-only trip/history/operation reconciliation are implemented in the backend. Twelve real PostgreSQL races pass. Mobile ride/trip screens are the active next integration task.
