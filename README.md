# SathChalo

Current development state (14 December): the updated standalone APK includes
feedback, scoped staff workspaces and hard search filters. Actual Android FCM
send, background receipt and authenticated inbox-only tap pass. Synthetic
database export/restore passes. Private 30-day evidence retention is deployed
with deletion disabled. Operational and final device/media checks remain. This is not a
release-ready build. See [current report](docs/CURRENT_REPORT.md),
[push setup](docs/PUSH_SETUP.md) and [preview APK guide](docs/ANDROID_PREVIEW.md)
for current evidence; dated development notes below are historical.

Verified carpooling for university students across Pakistan. The PUCIT team is building student/driver review, shared rides, private booking-linked messaging and foreground voice/video calling.

The UI was approved on **30 November 2026**. The repository is [Hassaan-Ahmad906/SathChalo](https://github.com/Hassaan-Ahmad906/SathChalo); its owner made it public on 4 December. See the [credential review](docs/SECURITY_REVIEW.md). Implemented: welcome/sign-in, account support with Supabase provisioned-password authentication and password change, Light/Dark/System appearance, reusable components and local brand assets. Student verification onboarding and its private backend have a successful synthetic native submission. Staff student/driver review and private driver applications are implemented; ride publication/discovery and atomic booking have tested backend foundations. Mobile ride publication, discovery, bookings and trip management are connected; real communication remains unfinished and authentication does not grant those permissions. Current scope amendments are in [SCOPE_UPDATES.md](docs/SCOPE_UPDATES.md).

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

Open http://localhost:8083. This is a local development preview, not a production website. Both welcome actions open sign-in. Configure the public Supabase URL/publishable key in an ignored .env; use a synthetic account created in Supabase Authentication. Sign-in opens Home immediately. Requests contains student and driver applications/status; Account contains profile, password support and sign-out. Approved students see their status without repeated application prompts. Home access does not grant protected privileges. Verified students can apply to drive with licence and vehicle evidence; Home now opens Find a ride, Offer a ride and My trips; protected actions still require current approvals. Google OAuth is not configured yet. A browser reload forgets the in-memory auth session; native sessions use SecureStore. The header's appearance icon opens System/Light/Dark choices. Scrollbar indicators are hidden while necessary content scrolling remains available. The explicitly labelled /design-review/voice-call route previews call layout in development only and connects no media.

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

Student verification: sign in → Student verification → save your profile → Continue. The private flow collects identity/address details, applicable document sides, address evidence and explicit consent, then submits for manual review. Drafts stay out of browser storage; selected photos are processed locally and sent to the authenticated private endpoint. See the [Supabase development guide](docs/SUPABASE_VERIFICATION_SETUP.md). A synthetic native submission returned 201, persisted pending with five private evidence objects and locked the profile. Successful-draft and startup orphan cleanup were verified while preserving the gallery original. Staff TOTP setup/challenge, pending queue, application/private document viewer and approve/resubmit screens are implemented. Deployed endpoints independently require verified TOTP AAL2 and current campus scope; identity decrypts only on the server and evidence uses a no-store binary proxy. Private client state clears on navigation, background, expiry or denied access. Driver/vehicle metadata, encrypted four-document uploads and signed-MFA private review/decision endpoints are deployed; driver mobile onboarding/review screens are implemented. Backend tests pass 155/155. Live reviewer enrollment and private reads are verified. Live reviewer decisions, two-account native booking, hosted reconciliation/retention and communication remain unfinished.

The backend now protects seat requests, driver acceptance/rejection and cancellation with transactional seat counts, private exact-retry receipts and minimal notification/outbox records. Twelve real concurrent PostgreSQL races pass. Mobile ride/booking screens are connected; notification delivery remains unfinished. See the current report and setup for the local Docker test and remaining work.

Protected trip cancellation/start/completion and participant-only trip/history/operation reconciliation are implemented in the backend. Twelve real PostgreSQL races pass. Mobile ride/trip screens are connected with approved public-landmark list fallback. Maps, ranking/cost and private communication remain next.

Use Home > Find a ride / Offer a ride / My trips. A native synthetic driver ride was published and cancelled through the app; no open test ride remains. Unit 37/37, ten ride browser scenarios, related portal checks and Android JS export pass. The app uses actual backend data, explicit confirmations and status reconciliation; no map, rating, AI score or push delivery is simulated.

Offer a ride includes Estimate fuel share: enter distance, efficiency, fuel price and expected occupants including the driver. The result is an editable estimate, not a live fuel-price/route service or payment. The calculator needs no additional API or setup.

Eligible ride recommendations are connected to optional public pickup/time/budget preferences with privacy-whitelisted explanations and ordinary-list fallback. Matching describes commute preference fit, never safety.

Find a ride supports optional public pickup/time/budget recommendations with explanations and a departure-list availability fallback. Unit 42/42; see TEST_REPORT for browser/native evidence and open map/media work.

Android public map pins: in Offer meeting points or Find preferences, enter a public landmark and choose an optional pin. Live MapLibre/MapTiler rendering, manual place search, attribution and explicit confirmation are tested. No GPS/home lookup; web uses the landmark list. Ride/search map previews and routing remain open. See [current report](docs/CURRENT_REPORT.md) for completed work and remaining core features.

Ride/search public map previews are connected through separately authorized read-only RPCs, with complete text stops and honest dashed-waypoint presentation. Native live multi-pin QA awaits the owner session; see the current report for limits.

Protected booking-chat backend is implemented: current participant/campus checks, deduplicated sends, unread cursors, blocks, private empty refresh hints and versioned minimal outbox. The mobile inbox/thread is the next slice; no live chat/call/FCM completion is claimed yet.

Messages now opens from Home and ride booking cards. Private booking-linked text history, unread counts, reconnect recovery, block controls and read-only states are connected; live two-account delivery validation remains in progress. See docs/CURRENT_REPORT.md.

The Home bell now opens minimal booking/message notifications. Live Android/web synthetic booking, chat, unread recovery, blocking and completed history pass; voice/video and FCM dispatch remain unfinished. See docs/CURRENT_REPORT.md for measured results and remaining work.

The 7 December Android development build includes a verified native calling runtime. Protected call signaling and live two-device voice/video are still being implemented; the SDK check does not establish working calls.

Trusted call admission and scheduled cleanup are now deployed to development, with calling disabled until its screens and paired media tests are ready. See [calling setup](docs/CALLING_SETUP.md) and the [current report](docs/CURRENT_REPORT.md) for verified behavior and remaining acceptance.

8 December: calling screens and client controls are implemented; final browser 27/27, unit 67/67 and backend 221/221 checks pass. The live paired call did not reach Connected, so calling remains disabled pending diagnosis. This is not a release-ready app. See the current report for the session closeout and remaining work.
