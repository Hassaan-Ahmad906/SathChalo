# Android map beta.7

Built and checked locally25 December2026. This academic map beta is not yet a
published GitHub release; the public beta.6 artifact is preserved. Install the
workspace file below on an ARM64 Android phone (Android7/API24 or newer).

[Draft review PR #3](https://github.com/Hassaan-Ahmad906/SathChalo/pull/3) holds
the incremental develop-to-main changes. Local PC preview: http://localhost:8083.
Main/release publication awaits review; the local APK is ready to install/test.

| Property | Verified value |
| --- | --- |
| File | `SathChalo-0.1.0-beta.7-arm64.apk` |
| Version | `0.1.0-beta.7`, Android code `8` |
| Source | `cdc49febd908ff178aee1678975264394a9b6734` on `develop` |
| Size | `33,938,099` bytes |
| SHA256 | `D6DA2B5461AB152B6A2D9F38E747B905279AA7D93795D4B49E3FDE5E11BD2472` |
| Package / ABI | `pk.edu.sathchalo.app` / ARM64 |
| Signature | Valid; same certificate as beta.6; generated academic test certificate |
| Binary | Non-debuggable, standalone bundled JS,16KB ZIP alignment passes |
| Location | Foreground fine/coarse; no background/location-service permission |
| Other checks | No storage-read permission; all three known configured server credentials absent |

Cold native rebuild: Gradle BUILD SUCCESSFUL36m56s,933 tasks/901 executed.
Final source incremental build: SUCCESS3m43s,933 tasks/25 executed. Final bundle
5,417,876 bytes. Corrected the inspection parser for Android37 apksigner's
`V2 Signer` public-certificate prefix; comparison then passes. Emulator install
with `-r` retains the signed-in Home session, code8 confirmed; cold launch5010ms
is one observation, not a p95 measurement. The native dark map loads real
OpenFreeMap roads and readable country/place labels under hardware graphics.
The same API37 emulator showed blue label blocks with SwiftShader; `-gpu host`
using Intel Iris Xe resolves them without an APK change. No AVD data was wiped.
For emulator review use Hardware graphics (or the supported `-gpu host` flag).
No physical moving-GPS/two-device result is claimed.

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
