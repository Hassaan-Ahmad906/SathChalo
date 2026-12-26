# Integrated maps beta.8 (local academic test build)

Version0.1.0-beta.8, Android code9, package`pk.edu.sathchalo.app`, ARM64/API24+.
Checked local artifact: `SathChalo-0.1.0-beta.8-arm64.apk` (33,953,079 bytes).
Source: `07a950d4e91da7a28b8f185ec938bbcf61bbf28a`.
SHA256: `B9D6A999F2207538459F0AE1A318672CA65B910D19703378032C8AE8C6EAC9FE`.
Build succeeds in6m43s,933 tasks/45 executed/888 up-to-date; exit0.
Signature/16KB alignment/non-debuggable standalone5,432,856-byte bundle, package,
ARM64/API24 and four known server-credential absence checks pass. Certificate
matches beta.6. Foreground location/camera/microphone permissions present;
background/location-service/storage-read permissions absent. Install-r succeeds
on the preserved task AVD, installed code9 verified, signed-in driver Home returns.
One warm launch1092ms is a single observation, not p95 or a performance claim.

Changes: linked place search/map pins; exact-pin reverse naming; automatic true
fastest/shortest road comparison with distance/time and an alternative line;
full road bounds; map-based public endpoint/pickup discovery. Existing campus,
approval, booking and private foreground GPS controls remain enforced.
Android uses the existing restricted MapTiler key; web uses server-only ORS,
owner-confirmed Standard free with no payment method. Neither provider supplies
live traffic here. Shortest means its returned driving-network estimate.

Validated source: unit146/146; backend350/350; full ride browser27/27 plus four
focused timing/selection cases; Deno; two real PostgreSQL quota races; hosted
schema1122/1122,15 metadata flags/seven RPC denials and Edge anonymous denial.
Live providers pass four public-landmark checks each, including distinct road
options. Real approved-session PC search/pin/routes/reverse/recalculation pass;
no ride was published. Native suggestion selection, automatic road summary and shortest switching pass;
real dark basemap/road geometry inspected, and the emulator returns to Home. Earlier physical GPS acceptance remains open.

No public release, tag or merge is implied. Public beta.6 and local beta.7 remain
available. New APK will use the same generated academic test certificate and
must install over the preceding build without clearing app data. No store use.
