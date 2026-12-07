# SathChalo current development report

Updated 7 December 2026 (Asia/Karachi). Development is active; the application is not release ready.

PC preview: http://localhost:8083 . Android Studio emulator: installed x86_64 development app, native Metro 8084. Both local servers return HTTP 200. The verified map/calling-SDK APK is installed and the emulator is on signed-in Home. Restart instructions are in [SETUP.md](SETUP.md).

| Area | Working now | Still required |
| --- | --- | --- |
| UI/account | Approved Figma baseline and Home/Requests/Account amendment; readable spacing, centered controls, light/dark/system, provisioned login and secure native restoration | Google OAuth; final physical-device/password-policy checks |
| Verification | Private encrypted student and separate driver/vehicle applications; campus isolation; signed TOTP reviewer queues, evidence, decisions and inline resume | Live synthetic student approval now passes; rejection/renewal/revocation/retention coverage remains |
| Rides/booking | Mobile publish/search/public pickup/request; driver accept/decline/cancel/start/complete; history; atomic seats and exact-retry receipts | Live Android/web request/accept/start/complete passes; two Android/physical-device and broader security regression remain |
| Matching/cost | Eligible deterministic ranking, optional public pickup/time/budget preferences, explanations, ordinary-list fallback; editable driver-inclusive fuel calculator | Integrate real ratings when feedback exists; ratings currently explicitly neutral |
| Maps | Native Free public pins/search, authorized ride/search previews and dashed waypoints, attribution, coordinate matching and manual/web fallback | Optional road-directions UI is not connected; routing entitlement probe succeeds. |
| Communication | Private mobile chat, unread/reconnect/block/read-only, live Android/web exchange, minimal notification center and versioned outbox | Physical-device latency validation; LiveKit voice/video/revocation; FCM dispatch |
| Feedback/staff | Scoped staff assignment/audit foundations and verification workspaces | Ratings, reports/blocking, remaining coordinator/system-admin and suspension flows |
| Operations | Local native toolchain/APK, pinned free stack, incremental Git/pushes and credential checks | Quota/retention/reconciliation controls, full integration/privacy tests, physical-phone media measurements and final signed release APK/demo |

## Validation evidence

- Backend: 197/197 tests pass. Twenty-one actual PostgreSQL 17.12 concurrency races passed with distinct backend PIDs and observed blocking. Nineteen anonymous ride API boundaries return 401; recommendation metadata 5/5 passes. Seventeen additive development migrations are applied; reconcile CLI history before any db push.
- Unit: 58/58 pass, including actual mobile-client/SQL ride and coordinate-ranking contracts, rounding, transport/security boundaries and real SVG/lazy SDK transforms. TypeScript/lint pass.
- Browser: earlier ride regression passed twelve of thirteen; correcting a Windows test-label encoding issue made the remaining case pass. Map integration then passed four affected cases, and the fresh-transformer fallback/recommendation checks passed 2/2. Earlier portal/verification/staff coverage and exact failure/fix details are in [TEST_REPORT.md](TEST_REPORT.md).
- Native: synthetic private verification upload/reviewer reads were checked in earlier slices. Current maps, manual tap, public station search, explicit pin confirmation, coordinate ranking, provider credit links and Android Back behavior pass. The rendered public map was inspected. Two real synthetic publication/cancellation checks now leave two cancelled rides and zero open test rides; the second validates two public pins. No approval/private evidence was changed.
- Build: final x86_64 APK builds and installs without clearing sign-in. APK manifest excludes location and legacy/media storage-read permissions. Android Hermes export with native calling SDK passes (6.2 MB). Installed debug APK: 130542927 bytes; SHA256 AD73B474B61E9DA5603E10959189E050343E3436B2D805E0EDF96C49532270D5. This is not a phone/release build.
- Security/cost: MapTiler Android User-Agent succeeds; alternate User-Agent is denied. Key stays in ignored local configuration. Owner confirms Free/no billing. npm audit reports zero known vulnerabilities after the minimatch 11.0.10 patch; staged secret scan/push are completed per task. No paid resource or production operation.

## Next work

1. Map/list implementation and live multi-pin preview QA are complete.
2. Implement protected private messages, voice/video and notification delivery, then feedback/minimum staff operations.
3. Complete quota/retention/reconciliation, integration/security/physical-device validation and signed APK/demo handoff.

No completion percentage is claimed. Core communication and operational work remains; current test totals do not represent feature completion. Keep develop and draft PR #1 into main; main remains stable. The owner's SUPABASE_VERIFICATION_SETUP.md edit is preserved and excluded from task commits.

MAP-02 adds 3/3 focused browser checks, 4/4 hosted map metadata flags, real client/SQL map validation and a passing Android export. No hosted mutation was performed in this slice.

CHAT-01 hosted metadata 9/9 and anonymous chat checks 10/10 pass. Mobile chat is implemented with seven focused browser cases and a live native private-channel/empty-state check; paired delivery is not yet measured. Native MAP-02 preview/cancel test now passes after reinstalling the verified map-enabled APK with account data retained.

CHAT-02: 32/32 chat/portal/ride browser regression and 3/3 additional retry/reconnect/narrow-layout cases pass; TypeScript/lint and current Android export pass. Student2 synthetic application/authorized review and live paired delivery remain pending the owner private browser/reviewer sessions.

NOTIF-01: backend 185/185, unit 58/58, PostgreSQL races 18/18, notification metadata 6/6 and anonymous denials 2/2 pass. Chat/notification/portal browser 21/21, final static/export and native minimal inbox/link/bell checks pass. Live paired audit confirms five unique messages, no incoming unread, completed booking/ride, no block and zero open synthetic rides. Two physical/native-device p95 and HD calling remain unmeasured. LiveKit free setup is the next owner configuration step; secrets stay in ignored local/provider configuration.

7 December CALL-00: compatible native SDK build and installed local receive-only audio/video offer smoke pass, with no room/capture. Unit 58/58, static checks and focused browser 3/3 pass. LiveKit Free/no-billing and three private backend variable names are confirmed. Voice/video calls still require protected signaling/admission/revocation and actual two-device tests; they are not implemented by this SDK checkpoint.

CALL-01A on 7 December adds tested protected invitation/accept/decline/end/history and exact retries, plus private cleanup production on revocation. Backend 197/197, real races 21/21, hosted metadata 8/8 and anonymous call denials 6/6 pass. Media initiation remains disabled until trusted token admission and autonomous provider cleanup are implemented.
