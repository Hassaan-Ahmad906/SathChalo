# SathChalo current development report

Updated 11 December 2026 (Asia/Karachi). The owner resumed project completion and requested a phone APK. The application is not release ready.

PC preview address: http://localhost:8083 (not running during standalone APK validation). The phone preview is being validated with Metro off. The first ARM64 package built and installed, but hit the documented SoLoader direct-APK lookup issue on the x86 emulator's ARM translation; corrected preview packaging is pending. App data has been preserved. Do not distribute that first package as launch-tested.

| Area | Implemented and tested | Remaining |
| --- | --- | --- |
| UI/account | Approved Figma baseline, Home/Requests/Account portal, readable spacing, centered controls, light/dark/system, provisioned sign-in and secure native restoration | Google OAuth or documented provisioned fallback; final device/account regression |
| Verification | Encrypted private student and separate driver/vehicle applications; campus isolation; signed-TOTP reviewer decisions and inline resume; real synthetic student approval | Broader rejection/renewal/revocation/retention acceptance |
| Rides/booking | Publish/search/public pickups, request/accept/reject/cancel, start/complete/history, atomic seats and exact retries; live Android/web lifecycle | Physical-device and final regression |
| Matching/cost | Eligible deterministic ranking and explanations, optional pickup/time/budget preferences, list fallback and driver-inclusive contribution calculator | Connect eligible feedback aggregates; ratings currently neutral |
| Maps | Native Free public pins/search, authorized map previews, attribution and manual/web fallback | Optional road directions; dashed waypoints are accurately labelled |
| Chat/notifications | Private chat, unread/reconnect/block/read-only; actual five-message Android/web exchange; minimal notification inbox and versioned outbox | FCM dispatch and physical-device latency measurements |
| Calls | Native SDK, protected signaling/admission/cleanup, centered incoming/outgoing interface, guarded media lifecycle and controls, shared private refresh connection | Live paired test did not reach Connected. Voice/video delivery, native permissions/routes, revocation/cap and physical-device acceptance remain unverified. Calling is disabled. |
| Feedback/staff | Verification workspaces and scoped assignment/audit foundations | Ratings, reports/moderation, coordinator/system-admin and suspension screens |
| Operations | Local Android toolchain, development APK, free stack, incremental Git/pushes and credential scans | Retention/quota/reconciliation, integration/privacy/performance tests, signed release APK and demo |

Validation: backend 221/221; client unit 67/67; final call/chat/notification/portal browser regression 27/27; three offline Deno SDK tests and both calling endpoint type checks pass. TypeScript/lint pass. Twenty-three real PostgreSQL races passed in the admission task; no lock-writing SQL changed in the client context migration. Hosted client metadata 6/6 and seventeen public denials pass, alongside prior admission/worker checks. Twenty additive development migrations are applied; reconcile CLI history before db push.

The real scheduled worker is healthy when explicitly awakened, with no idle Edge keepalive dispatch. Only thirty-second proofs enter the managed HTTP queue; the permanent seed stays in Vault. The queue's managed ACL is not sealed, and its schema is confirmed unavailable through the app API. Calling was enabled only for controlled synthetic QA and disabled afterward because live connection acceptance did not pass. Cleanup remains scheduled. Details: [CALLING_SETUP.md](CALLING_SETUP.md).

Earlier native and browser evidence includes private verification, approved review, two-public-pin map rendering/credits, paired booking/trip completion, five unique bidirectional messages, unread recovery, block/unblock, active-driver restriction, completed read-only history and minimal notification links. Aggregate audit leaves zero open synthetic rides. These tests do not establish physical-phone performance or working voice/video.

Installed x86_64 APK: 130542927 bytes, SHA256 AD73B474B61E9DA5603E10959189E050343E3436B2D805E0EDF96C49532270D5. Camera/microphone permissions support the approved call feature; location, storage-read and screen-share permissions are absent. Android Hermes export with calling SDK passes (6.2 MB). No media resolution, HD, p95 or release-readiness claim is made.

Current work: finish the standalone phone preview, repeat paired media acceptance with the permission-flow correction, then FCM, feedback/minimum staff and operational/release checks. The owner confirmed Firebase Spark/no billing and FCM V1 enabled. Local Android/server files pass six structural/project checks; the double server-file extension was corrected inside the ignored cache. No credential value was printed or committed. Push implementation/deployment/delivery remains unfinished. Full owner instructions are in FIREBASE_SETUP.md. Keep develop and draft PR #1 into main; preserve the owner's SUPABASE_VERIFICATION_SETUP.md edit. No completion percentage, billing or production change.

Closeout audit: calling disabled, zero active calls, test ride/booking cancelled and all scoped LiveKit rooms absent. Three synthetic call records remain for diagnosis; no history was rewritten. Emulator Home and localhost preview remain available.
