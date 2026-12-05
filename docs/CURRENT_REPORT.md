# SathChalo current development report

Updated 5 December 2026 (Asia/Karachi). Development is active; the application is not release ready.

PC preview: http://localhost:8083 . Android Studio emulator: installed x86_64 development app, native Metro 8084. Both local servers return HTTP 200. The emulator is at sign-in after a data-preserving cold boot; private approved-driver sign-in is pending. Restart instructions are in [SETUP.md](SETUP.md).

| Area | Working now | Still required |
| --- | --- | --- |
| UI/account | Approved Figma baseline and Home/Requests/Account amendment; readable spacing, centered controls, light/dark/system, provisioned login and secure native restoration | Google OAuth; final physical-device/password-policy checks |
| Verification | Private encrypted student and separate driver/vehicle applications; campus isolation; signed TOTP reviewer queues, evidence, decisions and inline resume | Live manual approve/reject integration coverage; renewal/revocation/retention completion |
| Rides/booking | Mobile publish/search/public pickup/request; driver accept/decline/cancel/start/complete; history; atomic seats and exact-retry receipts | Two-account native booking/acceptance/completion; broader device/security regression |
| Matching/cost | Eligible deterministic ranking, optional public pickup/time/budget preferences, explanations, ordinary-list fallback; editable driver-inclusive fuel calculator | Integrate real ratings when feedback exists; ratings currently explicitly neutral |
| Maps | Native restricted Free MapTiler rendering, explicit public pin/manual Pakistan place search, attribution, coordinate matching/publication and web/manual fallback | Authorized ride/search previews and dashed waypoints implemented; live signed-in multi-pin QA pending. Routing probe succeeds; optional directions UI is not connected. |
| Communication | Owner-isolated booking notification records and private retry outbox | Private realtime chat, unread/reconnect/block controls; LiveKit authorized voice/video/revocation; notification center/dispatch/FCM |
| Feedback/staff | Scoped staff assignment/audit foundations and verification workspaces | Ratings, reports/blocking, remaining coordinator/system-admin and suspension flows |
| Operations | Local native toolchain/APK, pinned free stack, incremental Git/pushes and credential checks | Quota/retention/reconciliation controls, full integration/privacy tests, physical-phone media measurements and final signed release APK/demo |

## Validation evidence

- Backend: 168/168 tests pass. Twelve actual PostgreSQL 17.12 concurrency races passed with distinct backend PIDs and observed blocking. Nineteen anonymous ride API boundaries return 401; recommendation metadata 5/5 passes. Fourteen additive development migrations are applied; reconcile CLI history before any db push.
- Unit: 48/48 pass, including actual mobile-client/SQL ride and coordinate-ranking contracts, rounding, transport/security boundaries and real SVG/lazy SDK transforms. TypeScript/lint pass.
- Browser: earlier ride regression passed twelve of thirteen; correcting a Windows test-label encoding issue made the remaining case pass. Map integration then passed four affected cases, and the fresh-transformer fallback/recommendation checks passed 2/2. Earlier portal/verification/staff coverage and exact failure/fix details are in [TEST_REPORT.md](TEST_REPORT.md).
- Native: synthetic private verification upload/reviewer reads were checked in earlier slices. Current maps, manual tap, public station search, explicit pin confirmation, coordinate ranking, provider credit links and Android Back behavior pass. The rendered public map was inspected. Earlier real driver publication/cancellation left one cancelled synthetic ride and zero open test rides. No hosted trip/approval mutation was performed for matching/maps.
- Build: final x86_64 APK builds and installs without clearing sign-in. APK manifest excludes location and legacy/media storage-read permissions. Android Hermes export passes (4 MB). Installed debug APK: 124987034 bytes; SHA256 A8812C36F32AE3E07FF81A144F15A02F1C74986F79194E7F1414C9D3ED9651E6. This is not a phone/release build.
- Security/cost: MapTiler Android User-Agent succeeds; alternate User-Agent is denied. Key stays in ignored local configuration. Owner confirms Free/no billing. npm audit reports zero known vulnerabilities after the minimatch 11.0.10 patch; staged secret scan/push are completed per task. No paid resource or production operation.

## Next work

1. Complete the pending live preview check when the owner signs in; map/list implementation is complete.
2. Implement protected private messages, voice/video and notification delivery, then feedback/minimum staff operations.
3. Complete quota/retention/reconciliation, integration/security/physical-device validation and signed APK/demo handoff.

No completion percentage is claimed. Core communication and operational work remains; current test totals do not represent feature completion. Keep develop and draft PR #1 into main; main remains stable. The owner's SUPABASE_VERIFICATION_SETUP.md edit is preserved and excluded from task commits.

MAP-02 adds 3/3 focused browser checks, 4/4 hosted map metadata flags, real client/SQL map validation and a passing Android export. No hosted mutation was performed in this slice.
