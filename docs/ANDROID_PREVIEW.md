# Install the current Android preview

Latest checked **local** build on `develop`: [beta.11/code12](APK_BETA11_HANDOFF.md),
with university staff operations, shared live routes and the modern date selector. Use the
versioned APK in the project folder; the public beta.6 links below remain valid
for the published release. No public upload or main promotion is implied.

The current published build is **[beta 0.1.0-beta.6](https://github.com/Hassaan-Ahmad906/SathChalo/releases/tag/v0.1.0-beta.6)**.
**[Download APK](https://github.com/Hassaan-Ahmad906/SathChalo/releases/download/v0.1.0-beta.6/SathChalo-0.1.0-beta.6-arm64.apk)**.
Install over the existing app; its certificate matches preceding previews.
File: `SathChalo-0.1.0-beta.6-arm64.apk`,33,776,464 bytes, Android versionCode7.
SHA256: F937FF952F41BAC33A5BAE9D9BB3AC7F16F3FF6F027A044355375155468E9B8A.
See [current checks and limitations](APK_BETA6_HANDOFF.md). Public source/size/server
digest match. Complete public-download verification passes24 December: all
33,776,464 public bytes hash to the SHA256 above. Native resume completed a
validated public range; earlier transfer timeouts are superseded. The checked
local APK remains available.
Beta.6 includes OTP password recovery.

## Retained preview history and build tooling

The15 December artifact results below describe the preceding preview, not beta.6.
Use the current filename above when installing; earlier APKs remain available.

Updated 15 December 2026. The latest phone preview includes AUTH-07/CALL-08/CALL-09/CALL-11.
Its certificate matches the preceding preview for an update that preserves
app data. The owner installed the preceding preview on Redmi Note
13; update that phone with the current checksum below. This is an internal
testing APK, signed with the same generated Android debug certificate. It is
not a production release or a store package.

## Install on your phone

1. On this PC, find `SathChalo-0.1.0-beta.6-arm64.apk` in the project folder:

   ```text
   C:\Users\User\Desktop\Sath Chalo HCI Project
   ```

2. Copy the APK to your phone using USB file transfer.
3. Open the APK with the phone's Files app. If prompted, allow **Install unknown apps** for that file manager and return to **Install**.
4. Open **SathChalo**. Sign in privately with your prepared synthetic account. Internet is required for Supabase and map services.

Expo Go, Metro and a connection to this PC are unnecessary. This package contains ARM64 native libraries only; its manifest minimum is Android 7/API 24. Owner-confirmed Redmi installation is separate from physical media acceptance. If Android reports an incompatible app or a signature conflict, report the message; do not uninstall an existing app and lose its local data to work around it.

## Artifact and verification

| Property | Verified result |
| --- | --- |
| Package / app version | `pk.edu.sathchalo.app` / `0.1.0` |
| Size | 33,622,361 bytes (about 34 MB) |
| SHA256 | `4C51E8C95969CCBC19C48108E707B91FA09984C0DED578FE41B43C6D08B9D878` |
| Bundled app code | 5,274,764 bytes; source d4e0368 includes AUTH-07/CALL-08/CALL-09/CALL-11, feedback, staff workspaces, filters and call/push recovery |
| Build / signing | Release variant, non-debuggable, generated test certificate |
| Permissions | Camera/microphone; no fine/coarse location or storage-read |
| Known server-key check | Configured LiveKit API key/secret and FCM private key absent from bundled code |
| Installation | Same certificate as prior preview verified; install over existing app to preserve data, current phone installation pending |
| Standalone launch | Current x86_64 package restores driver Home with existing data and native ABI confirmed; matching phone bundle verified |
| Physical installation | Prior C7BE911A preview is owner-confirmed on Redmi Note 13; this AUTH-07/CALL-08/CALL-09/CALL-11 update awaits phone installation |

Signature and `zipalign -c -P 16 4` checks pass. This alignment check does not replace a physical 16 KB-page device test. The known-key scan is not an exhaustive proof that all possible secrets are absent. Public Supabase configuration and the restricted MapTiler client key are expected in the mobile bundle.

The first uncompressed-library APK built successfully but failed to open on the x86 emulator's ARM translation: SoLoader searched the wrong direct-APK ABI. Preview builds now use compressed/extracted native libraries. The corrected package passes standalone launch and its Home screenshot was inspected. The original failed artifact was replaced; use the checksum above.

Calling is enabled only during controlled synthetic QA. Actual Redmi-to-PC
video reception passes: 46 decoded frames at 360 x 640, playable remote audio,
browser mute/unmute, protected end and provider cleanup. This is a short
adaptive phone/browser sample, not an HD or full physical acceptance claim.
The owner also confirms receiving the PC video and, in a subsequent connected
voice trial, hearing the known PC test tone on Redmi. Both identities connected
with two issued tickets. Remaining routing/permission/network/revocation/cap
measurements are separate.
Actual FCM delivery/OS receipt
and a generic authenticated notification-screen tap passed on the preceding
preview. This build passes native denial/inbox fallback and explicit opt-in/
opt-out with zero active registrations afterward. Physical rotation/logout and
delivery regression remain. Feedback/staff/filters
are included; operational and release checks remain. See [CURRENT_REPORT.md](CURRENT_REPORT.md).

The final phone build took 2m12s (933 tasks, 58 executed). Signature,
16KB alignment and three known server-credential checks pass; the previous
preview is retained in ignored cache. Current phone installation is pending.
An earlier emulator cold boot
recovered missing Android activity/input services without wiping userdata.

## Rebuild locally

From the project root, with the existing public `.env` and local Android toolchain:

```powershell
npm.cmd run android:windows -- -Mode Build -BuildVariant Preview -Architecture arm64-v8a
powershell.exe -NoProfile -ExecutionPolicy Bypass -File scripts/verify-android-preview.ps1
```

Output: `android/app/build/outputs/apk/release/app-release.apk`. Copy that file to the root preview filename only after verification. Build tooling uses two native workers, one Metro bundling worker and a fresh Gradle JVM with bounded dependency-read timeouts. The preview explicitly requires the generated debug signing configuration; do not substitute a production signing key. Default Debug builds still use the existing development workflow.

APKs, generated native projects, caches and credentials stay ignored by Git. The source/build tooling and test evidence are versioned; this local artifact has not been uploaded to a public release. Update its checksum and validation evidence whenever rebuilding.

## Matching the emulator architecture

The API37 AVD is x86_64. Its preceding phone APK ran using ARM translation;
do not treat that configuration as physical-device performance evidence.
Build a separate standalone emulator preview with:

```powershell
npm.cmd run android:windows -- -Mode Build -BuildVariant Preview -Architecture x86_64
powershell.exe -NoProfile -ExecutionPolicy Bypass -File scripts/verify-android-preview.ps1 -Architecture x86_64
```

The checker defaults to ARM64, accepts only the explicitly selected single ABI,
and retains signature/alignment/non-debuggable/package/permission/known-secret
checks. Wrong-ABI verification is tested to fail. x86 inspection is written
separately, preserving phone inspection metadata. Never overwrite the root phone
APK with the latest Gradle output unless default ARM64 verification passes.

Initial source e840fe0 x86 build passes in 10m55s (933 tasks, 55 executed):
34,995,610 bytes, SHA256
B44998225223F9EB5809704CE1E043AB1E61E6E9BF2CB400DFA46C554DE40B54.
That preceding artifact is archived in ignored cache.

Final source d4e0368 x86 refresh passes in 1m21s (933 tasks, 55 executed):
34,995,582 bytes, SHA256
E6AAE9C1DF9CB15D9803E9BB6065F0F4927594BF56CF73F0F97C1CD133F84D9B.
The current emulator-only artifact is `.cache/android/SathChalo-preview-x86_64.apk`.
Its standalone 5,274,764-byte JS bundle hashes identically to the current phone
bundle. The root phone artifact remains ARM64/4C51E8C9. No APK is committed.

References checked 11 December: [Expo local production builds](https://docs.expo.dev/guides/local-app-production/), [Expo native-library packaging](https://docs.expo.dev/distribution/app-size/), [React Native ARM-translation loader issue](https://github.com/react/react-native/issues/54624), [Android signing](https://developer.android.com/studio/publish/app-signing).
