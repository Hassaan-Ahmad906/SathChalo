# Historical SathChalo beta 0.1.0-beta.1

Current release handoff: [beta.14](APK_BETA14_HANDOFF.md), published 28 December. The artifact and results
below are the retained15 December beta.1 snapshot.

Built and checked 15 December 2026 (Asia/Karachi). Source:
`a17b9d24c2ff0445983941d9b7c496af033d2f1e` on `develop`.

Published as a [GitHub prerelease](https://github.com/Hassaan-Ahmad906/SathChalo/releases/tag/v0.1.0-beta.1).
[Download the APK](https://github.com/Hassaan-Ahmad906/SathChalo/releases/download/v0.1.0-beta.1/SathChalo-0.1.0-beta.1-arm64.apk).
The public download was fetched independently and its byte count/SHA256 match
the checked local file. The published tag points to the source above.

Install **SathChalo-0.1.0-beta.1-arm64.apk** on an ARM64 Android phone, Android
7/API24 or newer. Its certificate matches the preceding preview: update over
that app to retain data. Internet is required; Expo Go and Metro are unnecessary.
The original preview is retained separately. Android versionCode is **2**.

| Artifact | Verified value |
| --- | --- |
| File | `SathChalo-0.1.0-beta.1-arm64.apk` |
| Size | 33,677,024 bytes |
| SHA256 | `5CEE5523344D9B7FF90C2A7D8497B7DBC72C735F961F426347C673C254C43D55` |
| Bundled code | 5,293,712 bytes |
| Build | 21m40s; 933 tasks, 901 executed, 32 up-to-date |
| Signing | Non-debuggable release variant, generated test certificate matching prior APK |
| Checks | Signature, 16KB ZIP alignment, single ARM64 ABI, package/API24, camera/microphone, no location/storage-read, three known server credentials absent |

The beta includes the approved portal, private student and separate driver/
vehicle verification, campus-scoped MFA staff review, maps/list/hard filters,
explainable ranking/contribution estimates, atomic bookings/trips, private chat,
FCM, bounded foreground voice/video, ratings/reports and moderation/appeal/audit/
summary screens.

## Google sign-in

Google sign-in accepts valid email domains ending in **.edu.pk**, including
university subdomains. University email is account eligibility, not enrollment
or driver approval. Home opens after authentication; apply under Requests.
Existing provisioned password/reviewer access remains available.

Owner completed a real university Google sign-in privately; Home was observed.
Aggregate audit confirms a verified Google identity and no automatic student
approval or staff assignment. Direct public password signup is rejected403 by
its active hook, without a session. Both Auth hooks and exact redirects are
configured; schema 999/999 and migration history 29/29 match. Google Cloud remains
External/Testing, so additional beta users must also be Google test users.
See [detailed setup](GOOGLE_SIGN_IN_SETUP.md). No client secret is in the app.

## Validation and limits

Client 118/118, backend 304/304, configured-auth browser 8/8, affected account
support 2/2, entry/layout 10/10 and TypeScript/lint pass. Two new real PostgreSQL
Google signup races pass alongside the previously recorded 38. Full source
history scan at a17b9d2: 92 commits, zero leaks with existing reviewed fingerprints.
Final synthetic recovery passes with 52 identical tables, RLS/private-campus
denials, exact retry and seat restoration; no hosted data export or Storage
binary/Auth/Vault backup claim.

Same-certificate install and signed-in Home restoration pass on the preserved
AVD. Its package installer stalled; a graceful virtual-device shutdown/cold
start and non-streaming update recovered it without wiping data, uninstalling
or bypassing verification. This deadline smoke test uses the actual phone
ARM64 APK through ARM translation on x86. It is launch evidence, not a new
matching-ABI emulator/media/performance pass. The preceding x86_64 preview is
retained separately and is not this beta. Physical Google sign-in on the phone
still needs its own acceptance; the real Google success above was on the PC.

This is a controlled **prerelease with a generated test certificate**, not
production signing, store publication or institutional deployment. Native
phone controls/routing/permissions, poor-network calls and repeated received-HD/
setup/chat p95 remain incomplete. Earlier phone/browser reception, native
camera-denied audio fallback, automatic cap and live revocation have evidence;
no full physical/HD target pass is claimed.

Six moderate SVG/tooling advisories remain at the recorded audit, zero high/
critical. Online Expo compatibility recommends newer versions for eight
baseline packages; this beta keeps the tested lockfile. Institutional consent/
retention/recovery policy, provider usage dashboards and hosted Auth/Vault/
Storage-binary recovery require review before real use. Evidence deletion is
disabled; keep free/no-billing plans, synthetic evidence and pilot quotas.

Main remains unchanged and the PR remains draft. See CURRENT_REPORT.md,
ACCEPTANCE.md and TEST_REPORT.md for full evidence and remaining acceptance.
