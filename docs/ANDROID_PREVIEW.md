# Install the current Android preview

Updated 14 December 2026. The latest preview includes AUTH-07/CALL-08 and restores the
approved driver's signed-in Home on the Android emulator after an update that
preserves app data. The owner installed the preceding preview on Redmi Note
13; update that phone with the current checksum below. This is an internal
testing APK, signed with the same generated Android debug certificate. It is
not a production release or a store package.

## Install on your phone

1. On this PC, find `SathChalo-0.1.0-preview-arm64.apk` in the project folder:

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
| Size | 33,621,737 bytes (about 34 MB) |
| SHA256 | `574C5924177B29727AE4DA110C5FC15FACE2C2A645B34D2195DDC7ADC3F403AA` |
| Bundled app code | 5,274,140 bytes; source 8ba5107 includes AUTH-07/CALL-08, feedback, staff workspaces, filters and call/push recovery |
| Build / signing | Release variant, non-debuggable, generated test certificate |
| Permissions | Camera/microphone; no fine/coarse location or storage-read |
| Known server-key check | Configured LiveKit API key/secret and FCM private key absent from bundled code |
| Installation | Existing certificate matched; `adb install -r` preserved app data |
| Standalone launch | Signed-in driver Home restored with Metro 8084 off |
| Physical installation | Prior C7BE911A preview is owner-confirmed on Redmi Note 13; this AUTH-07/CALL-08 update awaits phone installation |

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

The final incremental build took 2m36s (933 tasks, 25 executed). Signature,
16KB alignment, three known server-credential checks and install-over-existing
pass; the previous preview is retained in ignored cache. An emulator cold boot
recovered missing Android activity/input services without wiping userdata.

## Rebuild locally

From the project root, with the existing public `.env` and local Android toolchain:

```powershell
npm.cmd run android:windows -- -Mode Build -BuildVariant Preview -Architecture arm64-v8a
powershell.exe -NoProfile -ExecutionPolicy Bypass -File scripts/verify-android-preview.ps1
```

Output: `android/app/build/outputs/apk/release/app-release.apk`. Copy that file to the root preview filename only after verification. Build tooling uses two native workers, one Metro bundling worker and a fresh Gradle JVM with bounded dependency-read timeouts. The preview explicitly requires the generated debug signing configuration; do not substitute a production signing key. Default Debug builds still use the existing development workflow.

APKs, generated native projects, caches and credentials stay ignored by Git. The source/build tooling and test evidence are versioned; this local artifact has not been uploaded to a public release. Update its checksum and validation evidence whenever rebuilding.

References checked 11 December: [Expo local production builds](https://docs.expo.dev/guides/local-app-production/), [Expo native-library packaging](https://docs.expo.dev/distribution/app-size/), [React Native ARM-translation loader issue](https://github.com/react/react-native/issues/54624), [Android signing](https://developer.android.com/studio/publish/app-signing).
