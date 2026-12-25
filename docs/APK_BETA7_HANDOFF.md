# Android map beta.7

Version0.1.0-beta.7/code8 prepares the25 December map extension. Build and
artifact checks are pending in this preparation commit; no downloadable new
artifact or physical acceptance is claimed yet. Released beta.6 is preserved.

Features and limits: [LIVE_MAPS.md](LIVE_MAPS.md). New native module/foreground
permission requires installation of this APK; older betas cannot gain GPS via
web/JavaScript updates. No background-location permission or location service.
This remains a release-variant academic APK signed with the existing generated
test certificate, not production/store signing.

Build from the committed source using the installed free local toolchain:

```powershell
npx.cmd expo prebuild --platform android --no-install
powershell.exe -NoProfile -ExecutionPolicy Bypass -File scripts/android-windows.ps1 -Mode Build -Architecture arm64-v8a -BuildVariant Preview
powershell.exe -NoProfile -ExecutionPolicy Bypass -File scripts/verify-android-preview.ps1 -ExpectForegroundLocation
```

After verified packaging, copy only the resulting APK to the workspace filename
SathChalo-0.1.0-beta.7-arm64.apk. Keep APKs/generated native output out of Git.
Install over beta.6 to preserve data, after confirming the certificate matches.
On a confirmed near-departure/active trip, open Live trip map, consent and tap
Share my live location. Sharing stops when leaving that screen/backgrounding.
Road directions are manual and use the existing direct restricted Free key.

Physical moving-phone/two-device GPS, native permission UX/accuracy, road
coverage and battery acceptance remain open; no background tracking or traffic
ETA promise. Keep earlier email/media/institutional acceptance limits visible.
