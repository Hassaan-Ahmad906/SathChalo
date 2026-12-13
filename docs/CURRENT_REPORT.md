# SathChalo current development report

Updated 13 December 2026 (Asia/Karachi). Work resumed at the owner's request.
The application is not release ready.

| Area | Implemented and tested | Remaining |
| --- | --- | --- |
| UI/account | Approved portal, readable spacing, light/dark/system, provisioned sign-in and native secure restoration | Google OAuth or documented provisioned fallback; final account/device regression |
| Verification | Encrypted private student and separate driver/vehicle applications, scoped signed-TOTP review and progress restoration; live synthetic approval | Broader renewal/revocation/retention acceptance |
| Rides/bookings | Publish/search/public pickups, atomic request/accept/reject/cancel, start/complete/history and exact retries; live Android/web lifecycle | Final physical-device regression |
| Matching/maps | Eligible deterministic ranking/explanations, fuel-share calculator, native Free public map pins and list fallback | Rating aggregates; no road-routing or live GPS claim |
| Chat/inbox | Private booking messages, unread/reconnect/block/read-only history; actual Android/web exchange; minimal notifications | Physical-device delivery/latency measurements |
| Push | Private account-safe device registry and FCM HTTP v1 worker deployed; per-device retries, current ownership/eligibility, expiring call alerts, bounded private scheduling and zero-send warmup | Native permission/token lifecycle, actual sends/receipt and updated native build. Push remains disabled |
| Calls | Protected signaling/admission/cleanup and centered UI; paired emulator/browser voice Connected, remote audio attached and browser mute/unmute/end; both peers observed publishing video | Decoded remote video, native routing/denial/weak-network/revocation/cap and physical-device quality/performance. Calling remains disabled outside controlled QA |
| Feedback/staff | Verification workspaces and scoped assignment/audit foundations | Ratings, reports/moderation, coordinator/system-admin screens and rating aggregates |
| Operations | Local toolchain, standalone preview APK, free stack, incremental Git/pushes and credential scans | Retention/quota/history reconciliation, recovery, final integration/security/performance checks, updated APK/demo |

Latest validation: **254/254 backend**, **29/29 real PostgreSQL concurrency**
cases, **4/4 notification browser** cases, TypeScript/lint and Deno worker
check/lint pass. Browser assertions passed; the fixture server required scoped
Windows process cleanup to finish teardown, after which Playwright exited zero.
Hosted push: **10/10 metadata checks**, **7/7 public authorization denials** and
authenticated zero-message warmup pass. These do not prove delivery or HD media.

Twenty-two additive development migrations are applied; reconcile CLI history
before `db push`. The dedicated FCM server credential is in Supabase secrets,
never the app. Firebase Spark/no billing, MapTiler Free and LiveKit Build/free
were confirmed. [Push setup](PUSH_SETUP.md) records pilot limits and fallback.

The existing `SathChalo-0.1.0-preview-arm64.apk` is the earlier internal preview:
32,911,487 bytes; SHA256
`6D782E3308C5CCC6852111AA3272F607F47BB4CF06861ACB7E764E614EDE050B`.
It contains the `ff8a9f7` client, not the latest call ownership fix or native
push. See [ANDROID_PREVIEW.md](ANDROID_PREVIEW.md). Do not call it final.
Localhost availability has not been re-established this session.

Next: complete Android opt-in alerts/account lifecycle and actual delivery;
finish required feedback and staff flows; then integration, operational and
physical-media acceptance and an updated APK. No stretch features or paid
services. The owner's unrelated SUPABASE_VERIFICATION_SETUP.md edit is preserved.
