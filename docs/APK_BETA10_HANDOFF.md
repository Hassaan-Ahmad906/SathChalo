# Shared live-route beta.10 (local academic test build)

Version **0.1.0-beta.10 / code 11**. Package `pk.edu.sathchalo.app`, ARM64,
Android 7 / API 24 or newer. File: `SathChalo-0.1.0-beta.10-arm64.apk`.
Size: 33,987,303 bytes. Source: `ade2c8eba327a99092390f2c21587743e978bb27`.
SHA256: `F011049FD7C1E56F9E729C8776E72B732F4A0D30966776DADA8ED81DEE853113`.

Standalone release build passes in 6m 21s: 933 tasks, 45 executed, 888 up to date.
Signature, 16KB alignment, non-debuggable standalone bundle, package/version,
ARM64/API24 and four known server-credential exclusion checks pass. The generated
academic test signing certificate matches beta.6. Existing foreground location,
camera and microphone permissions remain; no background location, location
foreground service or storage-read permission. No dependency/native-module change.

Fastest starts as the recommendation. Alternative paths are muted; passengers
have no route chooser. Driver planning offers a compact Route options sheet.
Started trips use one private server route/revision for both confirmed parties;
only the current driver changes the stored selection. Public pins alone go to
the provider. Consented foreground driver positions drive approximate remaining
distance/time and completed-road styling. Follow/self controls and labelled stops
and participant markers improve orientation. No traffic ETA, automatic off-route
recalculation, background navigation or unrestricted free-service usage claim.

Full unit 155/155, backend 372/372, ride browser 35/35, TypeScript, lint, Deno and
two real PostgreSQL route races pass. Hosted development contracts 1,156/1,156,
migration history 35/35, metadata and anonymous access boundaries pass. The four
implementation/package commits pass a redacted secret scan. Two-view browser
synchronization uses fixtures; physical two-phone GPS remains manual acceptance.
See TEST_REPORT.md and LIVE_MAPS.md for boundaries and free quotas.

Install over the preceding APK without uninstalling or clearing data. Verified
data-preserving install on the identified Medium_Phone_API_37.0 AVD retains Home;
installed version/code and launch pass (one 921ms wait, not a p95 measurement).
Actual native public Lahore/Kasur search, road geometry/estimate and passenger
route-control absence pass; returned Home without publishing. Real
private-account synchronization, native active-trip rendering, moving-phone accuracy, permission/resume,
coverage and weak-network acceptance remain open. Do not treat emulator or
fixture checks as physical-device acceptance.

Beta.9 is preserved. This file records a local checked artifact, not a public
release/tag/upload or main merge. Draft PR #3 contains the incremental source.
