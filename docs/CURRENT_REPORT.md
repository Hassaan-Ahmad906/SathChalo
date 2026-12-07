# SathChalo current development report

Updated 7 December 2026 (Asia/Karachi). Development is active; the application is not release ready.

PC preview: http://localhost:8083 . Android emulator uses the installed x86_64 development app and Metro 8084. The calling SDK build preserves the signed-in driver account. It is a development APK, not the final phone/release build.

| Area | Implemented and tested | Remaining |
| --- | --- | --- |
| UI/account | Approved Figma baseline, Home/Requests/Account portal, readable spacing, centered controls, light/dark/system, provisioned sign-in and secure native restoration | Google OAuth or documented provisioned fallback; final device/account regression |
| Verification | Encrypted private student and separate driver/vehicle applications; campus isolation; signed-TOTP reviewer decisions and inline resume; real synthetic student approval | Broader rejection/renewal/revocation/retention acceptance |
| Rides/booking | Publish/search/public pickups, request/accept/reject/cancel, start/complete/history, atomic seats and exact retries; live Android/web lifecycle | Physical-device and final regression |
| Matching/cost | Eligible deterministic ranking and explanations, optional pickup/time/budget preferences, list fallback and driver-inclusive contribution calculator | Connect eligible feedback aggregates; ratings currently neutral |
| Maps | Native Free public pins/search, authorized map previews, attribution and manual/web fallback | Optional road directions; dashed waypoints are accurately labelled |
| Chat/notifications | Private chat, unread/reconnect/block/read-only; actual five-message Android/web exchange; minimal notification inbox and versioned outbox | FCM dispatch and physical-device latency measurements |
| Calls | Compatible native SDK, protected invitations/acceptance, trusted accepted-room tickets, least-privilege tokens, scheduled provider cleanup and revocation retries | Approved incoming/outgoing/active UI and actual paired media/revocation/permission/cap tests; media remains disabled |
| Feedback/staff | Verification workspaces and scoped assignment/audit foundations | Ratings, reports/moderation, coordinator/system-admin and suspension screens |
| Operations | Local Android toolchain, development APK, free stack, incremental Git/pushes and credential scans | Retention/quota/reconciliation, integration/privacy/performance tests, signed release APK and demo |

Validation for the current backend: 221/221 checks pass; client unit 58/58; three offline Deno SDK tests and both calling endpoint type checks pass. TypeScript/lint pass. Actual PostgreSQL concurrency outcomes and precise fixes are recorded in TEST_REPORT.md. Hosted calling checks pass: admission metadata 8/8, scheduler/worker flags 10/10 and sixteen public boundary denials. Nineteen additive development migrations are applied; reconcile CLI history before db push.

The real scheduled worker is healthy when explicitly awakened, with no idle Edge keepalive dispatch. Only thirty-second proofs enter the managed HTTP queue; the permanent seed stays in Vault. The queue's managed ACL is not sealed, and its schema is confirmed unavailable through the app API. Calling stays disabled until the media client and live acceptance are complete. Details: [CALLING_SETUP.md](CALLING_SETUP.md).

Earlier native and browser evidence includes private verification, approved review, two-public-pin map rendering/credits, paired booking/trip completion, five unique bidirectional messages, unread recovery, block/unblock, active-driver restriction, completed read-only history and minimal notification links. Aggregate audit leaves zero open synthetic rides. These tests do not establish physical-phone performance or working voice/video.

Installed x86_64 APK: 130542927 bytes, SHA256 AD73B474B61E9DA5603E10959189E050343E3436B2D805E0EDF96C49532270D5. Camera/microphone permissions support the approved call feature; location, storage-read and screen-share permissions are absent. Android Hermes export with calling SDK passes (6.2 MB). No media resolution, HD, p95 or release-readiness claim is made.

Next: connect approved foreground call screens and prove actual media/revocation; implement FCM, feedback and minimum staff; finish operational controls and release acceptance. No completion percentage is invented. Keep incremental work on develop and draft PR #1 into main. The owner's SUPABASE_VERIFICATION_SETUP.md edit remains preserved and excluded from task commits. No billing or production change.
