# Integrated maps beta.8 (local academic test build)

Version0.1.0-beta.8, Android code9, package`pk.edu.sathchalo.app`, ARM64/API24+.
Packaging is in progress; do not distribute an unchecked artifact.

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
Live provider and updated APK manifest/signature/alignment/secret/launch checks
will be recorded after completion. Earlier physical GPS acceptance remains open.

No public release, tag or merge is implied. Public beta.6 and local beta.7 remain
available. New APK will use the same generated academic test certificate and
must install over the preceding build without clearing app data. No store use.
