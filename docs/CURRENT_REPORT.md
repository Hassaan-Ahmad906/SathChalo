# SathChalo current development report

Updated 13 December 2026 (Asia/Karachi). Work resumed at the owner's request.
The application is not release ready.

| Area | Implemented and tested | Remaining |
| --- | --- | --- |
| UI/account | Approved portal, readable spacing, light/dark/system, provisioned sign-in and native secure restoration | Google OAuth or documented provisioned fallback; final account/device regression |
| Verification | Encrypted private student and separate driver/vehicle applications, scoped signed-TOTP review and progress restoration; live synthetic approval | Broader renewal/revocation/retention acceptance |
| Rides/bookings | Publish/search/public pickups, hard origin/time/seat/price/rating/distance filters, atomic bookings, trip lifecycle/history and exact retries; live Android/web lifecycle | Final native filter and physical-device regression |
| Matching/maps | Eligible deterministic ranking with completed-trip rating aggregates, fuel-share calculator, native Free public pins/list fallback | Final native feedback integration; no road-routing or live GPS claim |
| Chat/inbox | Private booking messages, unread/reconnect/block/read-only history; actual Android/web exchange; minimal notifications | Physical-device delivery/latency measurements |
| Push | Private registry/worker deployed; explicit Android opt-in and lifecycle; actual synthetic booking FCM send, background OS receipt, generic content and authenticated inbox-only tap pass | OS denial/opt-out, rotation/logout and physical delivery acceptance. Push remains disabled outside controlled QA |
| Calls | Protected signaling/admission/cleanup and centered UI; paired emulator/browser voice Connected, remote audio attached and browser mute/unmute/end; both peers observed publishing video | Decoded remote video, native routing/denial/weak-network/revocation/cap and physical-device quality/performance. Calling remains disabled outside controlled QA |
| Feedback/staff | Ratings/private reports and trip/chat screens deployed; versioned rating ranking; verification, moderation/appeals, campus summaries and staff/audit workspaces deployed | Live staff integration and updated Android client acceptance |
| Operations | Local toolchain, free stack, incremental Git/pushes, credential scans; actual synthetic local dump/restore with 47 identical tables and preserved authorization/seat invariants | Retention/quota/history reconciliation, hosted/provider/binary recovery acceptance, final integration/security/performance checks, APK/demo |

Latest validation: **254/254 backend**, **29/29 real PostgreSQL concurrency**
cases, **4/4 notification browser** cases, TypeScript/lint and Deno worker
check/lint pass. Browser assertions passed; the fixture server required scoped
Windows process cleanup to finish teardown, after which Playwright exited zero.
Hosted push: **10/10 metadata checks**, **7/7 public authorization denials** and
authenticated zero-message warmup pass. These do not prove delivery or HD media.

Native client: **87/87 unit** and static checks pass. Nineteen distinct
auth/portal/inbox scenarios pass across the first browser run and focused rerun;
the initial build-overlapping run had two timeouts. Local ARM64 build succeeds
and install-over-existing preserves sign-in; approved Home and Phone alerts
render without Metro. Native permission is observed granted and one private
installation registered; actual sending/receipt remains open.

Feedback: eight SQL, three client/SQL and three real PostgreSQL races pass;
client unit 90/90 and static checks pass. All 28 distinct chat/ride/feedback
scenarios pass across initial/focused rerun after redundant driver status labels
were removed. Hosted feedback metadata 10/10 and public denials 4/4 pass. Full
workspace regression now passes 280/280 backend and 96/96 client tests;
TypeScript and lint pass.

Staff: nine SQL, nine HTTP, six new client and four real PostgreSQL staff races
pass. All 24 distinct affected browser scenarios pass across initial/focused
rerun after correcting the assignment expiry date format. Hosted metadata
10/10 and public authorization denials 9/9 pass. No real staff privilege was
assigned. New screens still need live staff/native integration acceptance.

Discovery filters: five SQL, two actual-client/SQL and twenty ride browser
scenarios pass; TypeScript/lint and five hosted metadata flags pass. Hard
filters run before ranking/limit and never fall back to unfiltered results.

Twenty-six additive development migrations are applied; reconcile CLI history
before `db push`. The dedicated FCM server credential is in Supabase secrets,
never the app. Firebase Spark/no billing, MapTiler Free and LiveKit Build/free
were confirmed. [Push setup](PUSH_SETUP.md) records pilot limits and fallback.

The updated `SathChalo-0.1.0-preview-arm64.apk` is an internal preview:
33,618,861 bytes; SHA256
`6B5F498012C79B35FBD7A75B36B5395C81737A2302C6B3458E04041636DAFB41`.
It contains source bf3cf39: feedback, staff workflows, filters and call/push fixes. The test certificate
matches the earlier preview; its prior APK is retained in ignored cache.
See [ANDROID_PREVIEW.md](ANDROID_PREVIEW.md). Do not call it final.
Stable localhost:8083 returns HTTP 200 without unknown-module/resolution errors.
The separate Student2 test window is ready for the owner's private sign-in.

Live 13 December: Student2 signed in; one actual booking produced one successful
FCM receipt and the Android generic OS notification/tap passed. The fresh video
test connected natively and decoded remote audio, but remote video did not
decode; it was explicitly ended after 46 seconds. Emulator diagnostics report
codec/EGL flags; the cause is not established. A documented software-graphics
fallback is being tested and physical USB-device preparation requested.

Next: updated APK and actual push delivery;
then integration, operational and
physical-media acceptance and an updated APK. No stretch features or paid
services. The owner's unrelated SUPABASE_VERIFICATION_SETUP.md edit is preserved.
