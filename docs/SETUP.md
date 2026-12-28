# Setup and secure configuration

## Current baseline - 28 December 2026

Use the checked beta.14/code 15 artifact in [APK_BETA14_HANDOFF.md](APK_BETA14_HANDOFF.md)
and the final [current report](CURRENT_REPORT.md). The configured development
project matches **1,188 schema contracts / 39 migration versions**. All current
map/route/staff migrations are already applied. Do not replay the historical
three-migration setup, bootstrap users again or repeat email-signup activation.
Keep using ignored local configuration and provider-only server secrets.

The latest owner instruction authorizes final app promotion to main and defers
phone testing. Main/develop source promotion and release results are recorded in
[PROJECT_STATUS.md](PROJECT_STATUS.md). Existing dated setup checkpoints below
are retained as history, not instructions to recreate services or enable billing.


Integrated maps (26 December2026): Android keeps the existing MapTiler key and
restriction. PC uses a Standard FREE openrouteservice account (no card/billing),
server-only`ORS_API_KEY` in Supabase secrets,`map-services` Edge function and
migration20261225000300. Keep the key only in ignored
`.cache/supabase/maps-secrets.env`; never in Expo variables or Git. The owner has
confirmed the free plan and the development key is configured. See
[LIVE_MAPS.md](LIVE_MAPS.md) for current HeiGIT endpoints, quotas and acceptance.
Development schema1122/1122 and migration history34/34 match; no DDL replay.

25 December map extension on develop: LIVE_MAPS.md. Development now has33
recorded migrations and1,093 matching metadata contracts; do not replay the
new migrations/expiry setup. OpenFreeMap needs no key; Android directions use
the existing restricted Free public key. Foreground GPS requires a new APK,
device permission and explicit trip consent. No new secret/account/billing or
Auth/SMTP setting. The public released download remains beta.6 until superseded.

Checked local map APK: beta.7/code8, APK_BETA7_HANDOFF.md. Install over beta.6;
certificate matches and the emulator update preserved Home. Native map labels
render with Hardware GPU (`-gpu host`); this API37 AVD's SwiftShader renderer
showed blue label blocks. No AVD data wipe is required. Localhost8083 is the
stable final-source review server; source changes require its documented restart.

Current22 December handoff: use beta.6/code7 from APK_BETA6_HANDOFF.md. Email
signup admission is enabled after explicit owner approval; owner-confirmed PC
reset OTP/new-password Home passes. Follow AUTH_AUDIT.md for exact dashboard
checks and AUTH_EMAIL_TEMPLATES.md for the six template subjects/bodies. Earlier
dated setup notes below are historical; do not replay migrations or repeat the
activation. Remaining inbox/phone/institutional acceptance stays documented.

15 December reviewer support: migration20261215000200 and updated
staff-workflows are deployed; schema1020/1020 and history30/30 match. No new
credential or provider is needed. The assigned reviewer publishes official
office details through Staff workspace → Reviewer contact; students see them
under Account support. Follow [staff workflow setup](STAFF_WORKFLOWS_SETUP.md).
No work email/phone has been invented or copied from staff login data.

Current addition (15 December): .edu.pk Google OAuth is configured, server
restrictions verified and a real private PC sign-in reaches Home. Follow
[GOOGLE_SIGN_IN_SETUP.md](GOOGLE_SIGN_IN_SETUP.md), not the historical initial
Google-disabled checkpoints below. The checked installable beta and known
limits are in [BETA_RELEASE.md](BETA_RELEASE.md). Keep Google External/Testing
audience and free/no-billing plans; no OAuth client secret belongs in Expo.

Last checked: 1 December 2026 (Asia/Karachi). The Expo app dependencies are installed and locked. No backend/cloud service project has been created by this setup task; the private GitHub repository is configured.

## 1. Agree the repository

The user authorized creation of a new private repository: https://github.com/Hassaan-Ahmad906/SathChalo. Use develop, with pull requests into main after the initial shared baseline. Inspect current local/remote state before each task.

Existing Windows Git Credential Manager authentication was verified and used to create the private repository. Git network commands require access to the Windows credential store in this managed environment; an ordinary sandboxed credential lookup failed and the authorized elevated lookup succeeded. No credential was printed or saved in the workspace. Do not paste a password, personal access token or SSH private key into chat.

If creating the repository yourself, create a private repository on GitHub, keep it empty when there is no existing code, and send only its URL. Do not create a second repository when one already exists. Local source and remote access will be checked before the first commit/push.

## 2. Install the local Android toolchain

Android Studio provides Platform-Tools 37.0.3, platform android-37.0 and the Medium_Phone_API_37.0 AVD. Gradle installed the project's Build-Tools 37.0.0 and NDK 27.1.12297006 under the existing Android SDK licence. ADB recognized the booted emulator and sys.boot_completed returned 1. See PROJECT_STATUS.md for the current APK build and launch results.

Use the project-local Windows runner, which selects the local JDK 17 and Android SDK only for that command without changing global Java/PATH:

```powershell
npm.cmd run android:check
npm.cmd run android:windows
npm.cmd run android:studio
```

The runner uses port 8084 for native Metro, keeping the browser preview on 8083 separate. Start the AVD from Android Studio → Device Manager before running. The Studio command opens the generated android folder and supplies its ignored .gradle/config.properties for the GRADLE_LOCAL_JAVA_HOME selection. If IDE settings have a different JDK explicitly selected, choose GRADLE_LOCAL_JAVA_HOME in Settings → Build, Execution, Deployment → Build Tools → Gradle. Custom installation paths can be provided through session-local SATHCHALO_ANDROID_HOME and SATHCHALO_JAVA_HOME.

Gradle 9.4.1 runs with Studio's JBR 25.0.4.1, but React Native's Gradle plugin explicitly uses jvmToolchain(17). The automatic toolchain download stalled, so Microsoft OpenJDK 17.0.21.1+2 was downloaded from Microsoft's official link, verified against SHA-256 364901796b376c427b4a0ff1caebc7ed37c0b055d6a1846b2e2258fc3b166683 and extracted to the ignored .tools/jdk-17.0.21.1+2 directory. The runner prefers this local JDK, then Studio's runtime as a fallback; a clean checkout must install a compatible JDK 17 or allow Gradle's toolchain download. No Java binary is committed. See [Microsoft OpenJDK](https://learn.microsoft.com/en-us/java/openjdk/download), [Gradle compatibility](https://docs.gradle.org/current/userguide/compatibility.html) and [Android JDK selection](https://developer.android.com/build/jdks).

The Windows runner maps the ignored `.cache/android/cxx` directory to a short drive letter and writes the path to the generated `android/local.properties`. This avoids Ninja's Windows path limit when building React Native and Expo C++ modules. The runner reuses the mapping or creates it when needed after sign-in to Windows. The project stays in its original folder. `npm.cmd run android:windows -- -Mode Build` builds the emulator APK without starting a device. The normal `npm.cmd run android:windows` builds and installs for the selected device. The development overlay is hidden during this launch so it does not cover the Appearance button.

For a USB-connected phone, enable USB debugging, accept the phone's prompt and run `npm.cmd run android:check`. The emulator debug APK contains x86_64 code. An ARM phone needs a development build for the ABI reported by ADB. Start `npm.cmd run android:windows` with the intended device connected, or use `npm.cmd run android:windows -- -Device <name-or-id>` to select it. The app uses the local Metro server on port 8084 during development.

Update 1 December: Android Studio 2026.2.2 is now installed at Program Files/Android/Android Studio; its bundled runtime is Java 25.0.4.1. The SDK at LOCALAPPDATA/Android/Sdk has an emulator and licences. Its acceleration check passes (WHPX installed and usable). ADB, command-line tools, android-37 platform and build-tools 37.0.0 were still missing at the last inspection. Finish the SDK Manager setup before attempting an emulator-installed build. The older JDK/SDK download attempts below are retained as history; do not reinstall Studio unnecessarily or treat its presence as a successful APK build.

app.json now selects automatic appearance, with an explicit application theme picker; the earlier fixed-light configuration is superseded by the user's dark-mode request. SecureStore's config plugin is included to exclude its preferences from backup/transfer, in addition to allowBackup=false. No session or identity secret belongs in browser preference storage.

This is the next required user setup step. The entry UI can already be viewed on the PC with npm.cmd run web. To compile the Android app, complete the Android Studio first-run wizard, install the selected SDK platform/tools, then make JDK 17 and adb available. No backend API key is needed for this step.

The agent attempted portable JDK/SDK setup on 1 December. Downloads were incomplete: the Google command-line archive timed out at 120 seconds after about 29.5 MB of 155.7 MB; the Temurin and Microsoft JDK attempts were stopped after slow partial transfers. All files remain ignored in .cache/downloads. None passed checksum verification, and none was extracted or executed. No global Java settings or SDK directories were changed. Resume a download only if the server supports ranges, or download again through the official provider; verify the complete archive before installation.

Official download evidence for resuming this setup:

| Archive | Official source | Expected SHA-256 |
| --- | --- | --- |
| commandlinetools-win-15859902_latest.zip | [Android tools](https://developer.android.com/studio#command-tools) | 90ae805d20434428bffcb699c290860f19bb5f66a67e6b330067e3de801fb04a |
| OpenJDK17U-jdk_x64_windows_hotspot_17.0.21.1_2.zip | [Temurin release](https://github.com/adoptium/temurin17-binaries/releases/tag/jdk-17.0.21.1%2B2) | eafba0944f777abdc74d5aad16049c9b5a1275b6ce99e2939ba9f7f3e6f08c87 |
| microsoft-jdk-17.0.21.1-windows-x64.zip | [Microsoft JDK](https://learn.microsoft.com/en-us/java/openjdk/download) | 364901796b376c427b4a0ff1caebc7ed37c0b055d6a1846b2e2258fc3b166683 |

Install either JDK distribution, not both. The Android command-line tools can install SDK packages [without the full Studio download](https://developer.android.com/tools); Android Studio remains the easier graphical AVD setup path. Use a space-free SDK directory such as the standard LOCALAPPDATA/Android/Sdk. Keep JDK selection session-local for this project.

Node 24.11.1 and npm 11.19.1 are already present. Android Studio, SDK and adb were not found in the inspected standard locations. If installed elsewhere, provide the installation/SDK directory rather than reinstalling.

1. Install [Android Studio](https://developer.android.com/studio) and complete its first-run setup wizard. Include Android SDK, platform-tools and command-line tools. An emulator is useful for UI checks; two physical phones are still needed for the media acceptance test.
2. Install a free OpenJDK 17 distribution, such as [Microsoft Build of OpenJDK](https://learn.microsoft.com/en-us/java/openjdk/download). Keep Java 26 installed if needed for other projects. Select JDK 17 for this project's terminal/Gradle build; avoid changing unrelated projects' global Java setup.
3. Use Android Studio's SDK Manager to install the compile platform required by the selected Expo SDK. The current [Expo compatibility table](https://docs.expo.dev/versions/latest/) lists compile SDK 37 for SDK 58. Install the platform/build tools required by the generated Android project rather than assuming a generic guide's older platform is sufficient.
4. Set your user ANDROID_HOME to the SDK location shown in SDK Manager, and add its platform-tools directory to your user PATH. Use Windows Environment Variables or a session-local configuration. These settings contain paths, not credentials.
5. Enable Developer options and USB debugging on a test Android phone. Connect with USB and approve that computer's debugging prompt. For an emulator, create and start an Android Virtual Device in Android Studio.

Safe verification commands in a new PowerShell terminal:

```powershell
node --version
npm.cmd --version
git --version
java -version
adb --version
adb devices -l
```

Expected: a compatible JDK and an authorized device/emulator listed as device. unauthorized requires acceptance on the phone; a command exiting successfully with an empty list does not establish device readiness. Do not publish device serials in logs or docs.

Official setup references: [Expo local debug builds](https://docs.expo.dev/guides/local-app-development/), [Expo Android environment](https://docs.expo.dev/workflow/android-studio-emulator/), [Android build JDK selection](https://developer.android.com/build/jdks).

## 3. Scaffold and validate the selected SDK

The workspace is scaffolded with Expo 58.1.0 / React Native 0.88.1 / React 19.3.0, expo-dev-client and exact direct dependencies in package-lock.json. TypeScript, lint, web export and Expo Doctor checks have passed. Native Android compilation remains unverified until the toolchain is available. See TEST_REPORT.md for browser results.

Native prebuild now passes with the compatible expo-system-ui module installed. The generated configuration contains backup disabled, explicit legacy-storage permission removal, adjustResize and light appearance. The installed React Native catalog selects compile SDK 37, build tools 37.0.0 and NDK 27.1.12297006; the generated wrapper selects Gradle 9.4.1. Install matching packages, platform-tools and emulator/system image using the SDK manager. A successful prebuild does not compile an APK or demonstrate an available emulator. Keep generated android files and downloaded tools out of Git.

MapLibre v11 requires the new architecture and [its native setup](https://maplibre.org/maplibre-react-native/docs/setup/expo/). [LiveKit's Expo integration](https://docs.livekit.io/transport/sdk-platforms/expo/) requires native packages, config plugins and WebRTC initialization. Expo Go cannot validate these integrations.

After scaffolding, appropriate checks include TypeScript, lint, Expo dependency validation/doctor and a local native development build using npx expo run:android. Use project scripts when available. Report separately what was checked in Node and what actually ran on Android.

## 4. Configure services only at their integration milestone

Run `npm.cmd run test:db` to apply the university profile migration in a disposable PostgreSQL instance embedded in Node with PGlite. The test uses synthetic users and mocked Supabase API roles. It does not need Docker, a hosted database or any credentials. The migration belongs under `supabase/migrations`. The auth fixture under `supabase/tests` is for local tests only. Hosted validation still requires a development Supabase project with CLI or dashboard access.

The same command also applies the private student verification migration. To connect the development project once authorized, apply `20261201000100_university_profile_foundation.sql` first and `20261201000200_private_student_verification.sql` second, through the authenticated Supabase CLI or SQL Editor. Apply only the migration files. The SQL fixture simulates provider tables for tests. Confirm the `verification-evidence` bucket is private with a 500,000-byte JPEG/PNG limit. Verify owner-only request visibility and Storage restrictions with synthetic accounts before connecting the mobile form. Obtain server-side secrets through the development project's secret manager at the upload endpoint task. Existing mobile public credentials cannot apply migrations.

All values in .env.example are empty. When needed, create a local ignored .env and configure only the public mobile identifiers. EXPO_PUBLIC_* values are bundled into the app. Never place signing, service-role or encryption keys there.

| Integration | Request when | Safe location and verification |
| --- | --- | --- |
| Supabase Free | Auth/schema task | Public URL and publishable/anon client key in local .env. Service-role, identity encryption/HMAC and DB credentials stay server-side. Verify synthetic sign-in, server checks and private access without printing secrets. |
| Google OAuth | Sign-in task | Configure redirects and Android identifiers in provider dashboards. OAuth client secret stays in backend/provider configuration. Use staff-provisioned fallback if blocked; no paid SMS/SMTP. |
| MapTiler Free | Map-rendering task | Restricted client key in local .env. Verify attribution and map/list fallback. Check routing entitlement; use labelled waypoint/distance estimates if unavailable. |
| LiveKit Build | Foreground call task | Public WebSocket URL in local .env. API key/signing secret in Supabase backend secrets. Verify server-issued scoped tokens and two-device accepted calls. Never hardcode a sample token into the app. |
| Firebase Spark / FCM | Push task | Android client configuration is local and ignored; server service-account credential goes in backend secrets. No Blaze/billing/SMS. Verify real device delivery or label push unverified. |

At each step verify official free terms, eligibility and quotas, keep billing disabled, and record the result. Service account creation is not implied by UI approval; use the required approved setup process when that specific task is reached. No values or account passwords should be sent in chat.

## Configuration checklist

### Provisioned authentication — AUTH-01a

The user configured the ignored .env. `npm.cmd run check:supabase` reports only connectivity/provider booleans; the live check succeeds with password login enabled and Google disabled. The current app requires a publishable key beginning sb_publishable_; never substitute a secret/service-role key. app.config.ts rejects private-key configuration before a bundle is produced.

1. Confirm the project is on Free with billing disabled. No paid leaked-password feature, SMTP or SMS is needed for this slice.
2. In Supabase's Auth settings, set minimum new-password length to 12 and enable the current-password requirement. The client supplies current_password and rejects new passwords outside 12–128 characters, unchanged passwords and mismatched confirmation. The server settings must enforce the matching rules; they have not been changed or verified by this client task. See [password security](https://supabase.com/docs/guides/auth/password-security).
3. For the synthetic pilot, use Authentication → Users → Add user → Create new user. Create a fictitious student account and keep its unique temporary password private. Confirm email for that synthetic account so no email delivery is required. This is an auth test account, not university/student verification.
4. Open http://localhost:8083/sign-in and enter that test account directly in the app. Successful authentication opens Account support, where current/new/confirm password and sign-out use the real Auth API. Rides, student approval and staff privileges are not unlocked.
5. A browser reload discards its in-memory session. Sign in again with the new password after changing it. Native tokens use SecureStore; actual device persistence/logout remain unverified until a native build runs.
6. Google provider/redirect integration is a separate pending step. Do not paste OAuth secrets into chat or put them in .env. Public values alone cannot configure privileged database/RLS changes; use local CLI authentication or the authorized development dashboard for that next task.

Use `npm.cmd run test:unit`, `npm.cmd run test:ui` and `npm.cmd run test:auth` for automated checks. Browser suites explicitly disable dotenv loading and use either empty configuration or a synthetic provider whose HTTPS requests are intercepted; they do not use the user's account. Their output directories are separate. Keep real credentials out of traces, fixtures and screenshots.

- [x] UI approval recorded with Figma baseline.
- [x] Node, npm, Git and Java inspected.
- [x] Private repository created, branch policy recorded and baseline pushed.
- [x] Android Studio/SDK/JDK 17 ready and emulator testing performed; USB phone authorization remains pending.
- [x] Android package ID recorded: pk.edu.sathchalo.app; OAuth/Firebase are not configured.
- [x] Dependency versions locked; Node/browser checks available.
- [x] Native x86_64 debug Android build installed and tested on emulator.
- [ ] Supabase free eligibility, auth and private policies verified.
- [ ] Restricted MapTiler key, attribution and routing entitlement verified.
- [ ] LiveKit free eligibility, tokens, limits and two-phone media verified.
- [ ] Firebase Spark and FCM configured and measured, or blocker recorded.
- [ ] Quota dashboard and 50%/80% guardrails recorded for each integration.

## Synthetic pilot data

Only fictional identities and documents. Document uploads must remain readable after compression to at most 500 KB. Keep identity, vehicle and message data out of source control. Current avatars are initials; adding profile-photo uploads requires an explicit scope/design decision.

### Verification upload admission

Apply migration `20261201000300_verification_upload_admission.sql` after the first two migrations. It replaces the public submission entrypoint with an admission-aware wrapper; the original transaction becomes private. Never deploy an upload endpoint without all three migrations. No client gains Storage access. Hosted migration execution still needs authenticated development-project access.

Use the [step-by-step verification setup guide](SUPABASE_VERIFICATION_SETUP.md) for SQL Editor, CLI login, ignored server key preparation and Edge deployment. Local key preparation has already created the ignored file without printing values; rerunning safely retains it. The guide uses exact CLI versions checked against the npm registry. No hosted deployment has been performed by this session.

At the VER-01c handoff, Metro was restarted on port 8084, the configured Android 37 AVD booted, ADB forwarding was restored and the installed app launch returned Status: ok. No authorized USB phone was connected. The backend changes do not add a mobile upload screen yet; the installed preview continues to show the existing entry/authentication UI.

## Hosted verification check

The user completed the development setup on 2 December 2026. Run `node --env-file=.env scripts/check-verification.mjs` to repeat public reachability and denial checks without exposing keys or reading identity data. Five checks passed; authenticated evidence/policy checks remain separate. The endpoint now also requires `addressConfirmed: true` and `detailsAccurate: true` inside identity JSON. CLI 3.5 uses `--remote=YOUR_PROJECT_REF`; deployment can use `--use-api --yes` with the existing local login rather than Docker. No server secrets were retrieved during the successful deployment.

## Private verification preview

The updated x86_64 debug APK is at `.cache/android/SathChalo-debug-x86_64.apk` and requires local Metro on port 8084. Build and signature verification passed; it is installed and renders the updated app in the emulator. The user must enter the prepared synthetic test account directly into the sign-in form for live submission testing. Keep its password out of chat, scripts and traces. Android Studio and the emulator were reopened after browser validation. Android 37 may show a nearby-devices prompt for ACCESS_LOCAL_NETWORK used by development connectivity. Image capture's camera permission is requested only when choosing Take photo; gallery selection uses the system picker without broad storage access.

Test sequence: sign in → Student verification → save profile/Continue → enter fictitious private details → choose synthetic evidence photos → confirm address → review photos and tick accuracy/consent → submit → expect Review in progress. Rides remain locked. Refresh after an uncertain result; do not repeatedly submit. The native full flow is still pending the user's local sign-in. For a phone, enable USB debugging, connect/authorize it and run `npm.cmd run android:check`; detect its ABI before building a matching APK. The current APK is for the x86_64 emulator.

Run native builds and browser suites sequentially on this PC. The first concurrent run exhausted available RAM. Generated native code, tools, APKs, temporary photos and test traces remain ignored. Staff review, large-image performance, local crash cleanup and server retention/reconciliation still need validation before pilot release.

## Hosted migration record

| Order | Migration | Deployment evidence |
| --- | --- | --- |
| 1 | 20261201000100_university_profile_foundation.sql | User-reported setup; catalog/RLS/grants verified 2 December. |
| 2 | 20261201000200_private_student_verification.sql | User-reported setup; private bucket/schema and server RPC grants verified 2 December. |
| 3 | 20261201000300_verification_upload_admission.sql | User-reported setup; admission/abort functions and restrictive Storage policies verified 2 December. |
| 4 | 20261202000100_scoped_student_review.sql | Applied by authenticated CLI db query on 2 December; five review security flags passed. |
| 5 | 20261204000100_staff_review_access.sql | Applied by authenticated CLI db query on 4 December; four staff-access grant/security flags passed. |
| 6 | 20261204000200_driver_vehicle_foundation.sql | Applied by authenticated CLI db query on 4 December; six driver RLS/grant/security flags passed. |
| 7 | 20261204000300_private_driver_submission.sql | Applied by authenticated CLI db query on 4 December; six private-driver grant/Storage flags passed. |
| 8 | 20261204000400_scoped_driver_review.sql | Applied by authenticated CLI db query on 4 December; five driver-decision grant/RLS flags passed. |
| 9 | 20261204000500_staff_driver_access.sql | Applied by authenticated CLI db query on 4 December; four private-driver access flags passed. |

These SQL Editor/query deployments do not establish CLI migration-history synchronization. Do not rerun successful CREATE migrations or run db push over this existing schema without reconciling deployment history first. No student decision or staff assignment was created by migration 4. Repeat its configuration-only check with `supabase db query --remote=YOUR_PROJECT_REF --read-only --file supabase/checks/staff-review-security.sql --output json` using the pinned CLI command format above.

Staff API/UI are the next step. A separate confirmed synthetic reviewer account and approved campus scope will be needed for live tests; its password and TOTP seed stay in local app/provider setup. Do not assign the student's account to review itself or grant authenticated EXECUTE on the review function to bypass the pending staff endpoint. The endpoint must verify JWT AAL2 before passing the trusted MFA result.

If the emulator restores into a repeated System UI ANR, close only the project AVD and cold-boot it with `emulator -avd Medium_Phone_API_37.0 -no-snapshot -no-boot-anim`. This skips snapshot loading/saving without wiping userdata. Reconnect ADB reverse port 8084 and open the app's development link after boot readiness. Keep the emulator visible for user testing. Do not delete the AVD or clear app data as a routine recovery step.

Verification diagnostics contain fixed failure stages and numeric statuses only. Do not add exception objects, headers, tokens, account IDs, identity values or document paths to logs. The pinned Supabase CLI supports log ranges of at most 24 hours per query; use an explicit valid UTC window when inspecting an older retained period. Missing historical logs do not prove an upload succeeded or failed.

Repeat the fifth migration's metadata-only check with `supabase db query --remote=YOUR_PROJECT_REF --read-only --file supabase/checks/staff-access-security.sql --output json` using the pinned CLI format above. These RPCs are server-only; do not grant them to authenticated users to make a viewer work. Follow STAFF_SETUP.md for the separate reviewer account. A corrected confirmed reviewer received an audited, 14-day assignment for the owner's authorized synthetic campus on 4 December; the student's account received no staff role.

## Private staff-viewer endpoint

`staff-verification` is deployed to the development project with platform JWT verification disabled in config because its handler performs online account and cryptographic JWT verification, including issuer/session/times, signed AAL2, current verified TOTP and the TOTP authentication method. Every operation then uses service-only audited campus authorization. Deploy with pinned Supabase CLI 3.5.0: `functions deploy staff-verification --remote=YOUR_PROJECT_REF --use-api --yes`. It reuses existing server-only IDENTITY_ENCRYPTION_KEY, IDENTITY_KEY_VERSION and VERIFICATION_ALLOWED_ORIGINS; never retrieve them or put them in client configuration.

POST JSON operations are queue, application with requestId, and document with requestId/kind. The server derives reviewer identity; do not send role, reviewer ID, MFA flags or Storage paths. Application identity is decrypted only after authorization; key/ciphertext/owner ID/path stay server-side. Documents return bounded binary data with no-store/private headers, a generic inline filename and an exposed x-preview-expires-at header. JSON results and documents have a maximum 30-second display lease bounded by the verified JWT's expiry. A lease is not a reusable access token: each request rechecks authorization. The upcoming client must clear sensitive state on blur/background/logout/expiry and avoid disk caching or exports. An authorized reviewer can still copy visible material; these controls do not promise DRM.

`npm.cmd run check:verification` now checks nine public reachability/denial cases, including the exact viewer GET 405 and unauthenticated POST 401. It reads no private data and does not establish live MFA or reviewer access. Private queue/viewer/decision client screens remain unfinished.


## Staff review client

The installed development client can load this JS-only update from native Metro 8084; no native dependency or APK rebuild is required for these screens. Sign in with the separate reviewer, verify TOTP privately, then open Review student applications. Use STAFF_SETUP.md for the synthetic review sequence. The route is /staff/review; the staff entry remains /staff. Its entry file moved from app/staff/index.tsx to app/staff.tsx to preserve a stable typed /staff path when adding the child review route.

The viewer deployment now includes a server-generated decisionOperationId in authorized application responses. No new secret is required. Older viewer deployments without that field fail closed in the client rather than submitting an untracked operation. Preview rendering uses bounded memory data, not browser btoa, disk files or public URLs. The browser regression provider helper is shared by staff-auth and staff-review fixtures; both suites are excluded from the unconfigured UI run and included in test:auth. Real reviewer passwords/QR/keys/codes never belong in those fixtures or test traces.


## Driver/vehicle metadata foundation

Migration 6 is applied; do not rerun CREATE statements or db push before reconciling migration history. Repeat only its read-only checks with the pinned CLI: db query --remote=YOUR_PROJECT_REF --read-only --file supabase/checks/driver-security.sql --output json. All six flags passed. No extra secret or provider configuration is required for this metadata slice. No hosted driver approval or test vehicle was provisioned. Client driver/vehicle screens and encrypted evidence/review are still next; do not manually mark rows verified to unblock the app. Future ride transactions must lock current eligibility rows and use the private guard under their trusted transaction.


## Private driver upload database

Migration 7 is applied. Metadata-only check: pinned CLI db query --remote=YOUR_PROJECT_REF --read-only --file supabase/checks/driver-submission-security.sql --output json. All six flags passed; migration-history reconciliation is still required before db push. No new bucket/secret is required. The four canonical files are licence_front, licence_back, vehicle_registration and vehicle_photo, under driver/REQUEST_UUID/KIND.jpg or .png. Never expose those paths publicly or grant authenticated RPC execution. Driver HTTP upload is not deployed yet; do not upload manually or mark metadata approved to bypass that task. Failed-upload cleanup must use abort_driver_verification_upload and must retain files when its result is uncertain/false.


## Driver upload endpoint

submit-driver-verification is deployed with the same server AES/key-version/origin configuration as student verification. Deploy using pinned CLI functions deploy submit-driver-verification --remote=YOUR_PROJECT_REF --use-api --yes. JPEG decoder/SDK dependencies have an integrity lock. No extra secret or bucket is needed and no server key should be retrieved. Platform JWT verification is disabled only because the handler verifies bearer identity online before admission.

The multipart contract contains vehicleId, details JSON and exactly licence_front, licence_back, vehicle_registration, vehicle_photo images. Details include licenceNumber, licenceClass, expiresOn (YYYY-MM-DD), plate and explicit consentAccepted/detailsAccurate/licenceBelongsToMe/vehicleUseAuthorized booleans; registeredOwner is optional private metadata. The trusted snapshot must match class/expiry and the database rejects intervening edits. Client code must use Expo File/Blob upload bytes, not legacy URI-only multipart objects, and refresh status after an uncertain result rather than retrying automatically. Driver UI is not connected yet. check:verification now has eleven public checks; live driver upload remains a separate synthetic test.


## Driver review transaction

Migration 8 is applied. The pinned CLI metadata-only check uses db query --remote=YOUR_PROJECT_REF --read-only --file supabase/checks/driver-review-security.sql --output json; all five flags passed. Never grant this function to authenticated clients or invoke it with a user-supplied MFA flag. The upcoming endpoint must use the existing online/signed TOTP verifier and derive reviewer identity. Do not manually approve driver/vehicle rows to bypass its development. No new secret is required. The transaction records the raw-evidence deletion deadline; a retention worker is still required before release.


## Live reviewer integration record

The owner completed TOTP enrollment privately and native authorized queue/application/document access plus expiry clearing were verified on 4 December. Do not ask for its codes/secret. The server verifier uses the documented signed totp AMR object, AAL2/current factor and scope. Trusted web CORS must expose Date alongside x-preview-expires-at so clock-skew-safe display deadlines work in browsers; native uses the same clock translation. The decision client sends verified with UTC expiry and a checks object for both decisions. No live decision has been made; only synthetic contract/SQL decisions and real authorized reads were tested. Current summary: CURRENT_REPORT.md.


Driver private access migration 9 is applied. Repeat only its read-only metadata checks with the pinned CLI: db query --remote=YOUR_PROJECT_REF --read-only --file supabase/checks/driver-access-security.sql --output json. All four flags passed. Its RPCs are service-only and helpers are inaccessible even to direct service-role calls. No extra secret is needed. The HTTP layer must still verify signed TOTP and normalize preview clocks; do not grant authenticated execution or expose sealed details/paths in the app.


## Driver staff endpoint

Driver staff HTTP is deployed as driver-staff-verification with platform JWT checking disabled only because online account and signed TOTP AAL2 are verified inside every operation. It reuses the existing server encryption key/version and trusted origins; never retrieve or expose those keys. Deploy with pinned CLI functions deploy driver-staff-verification --remote=YOUR_PROJECT_REF --use-api --yes. check:verification now runs thirteen public checks.

POST JSON operations: queue; application with requestId; document with requestId/kind; decision with operationId/requestId, decision verified or rejected, and checks. Approval requires all six driver checks, approvedVehicleTypes and approvedCapacity; rejection requires an allowlisted reasonCode with empty checks and no approval fields. Actor/MFA/path fields are forbidden. Exact database results confirm a decision; uncertain/conflicting responses require queue reconciliation. Client driver screens are still next. No extra key/provider configuration is needed and no driver approval should be provisioned manually to bypass the flow.

## Home portal navigation

Sign in normally: Home is now the landing screen for every authenticated account. Open Requests to apply for student access or view the existing request; use Account for My profile, Approval requests, Password & sign-in and Sign out. Assigned reviewers can open Staff workspace from Home or Account and still confirm MFA there. An approved student needs no further application step. Expired approvals show renewal guidance; restricted accounts retain portal/support access without protected privileges. Ride/driver actions explicitly remain unavailable until their implementation is completed.

No additional setup, migration or credentials are required. On Android, retain the existing development APK and Metro port 8084; this is a JavaScript update. Restart Metro if it has cached the old route list. Browser auth remains in memory: refreshing a protected portal URL requires signing in again. Never enter passwords or authenticator codes in chat.

## Driver application from Requests

Open Requests > Become a driver. The overview is available to signed-in accounts; current student approval is required to apply. Enter licence number, DD/MM/YYYY expiry and class exactly as printed; add both sides. Enter vehicle type, model, color, private registration plate and total occupants including the driver; add registration evidence and vehicle photo. Review, confirm accuracy/authorization/consent and submit once. Updated driver details require review again. Status offers Home and refresh; it never grants driving automatically. Review guidance is shown after rejection.

Use synthetic data/photos only in this development project. Android's system photo picker may require tapping Done after selecting the fixture. If the outcome is uncertain, refresh status before trying again; never manually approve metadata rows or repeat submissions to bypass rate limits. Existing save_driver_draft, save_vehicle_draft, get_my_driver_eligibility and submit-driver-verification are reused; no configuration changes are necessary. Staff driver-review mobile UI and live reviewer decisions remain next.

## Staff driver review

The driver-review client is now available. Use your separate assigned university-admin account: Home > Staff workspace > confirm your existing authenticator privately > Review driver applications. Every read/decision still goes through the deployed signed-TOTP/campus-scoped driver-staff-verification endpoint. The application's licence number and plate are initially masked. Open each private evidence item as needed; the view expires within thirty seconds and clears on leaving/backgrounding. Refresh the queue to reopen a current view.

To approve, manually verify all six checks, choose only vehicle types supported by the licence and select the reviewed total occupants including the driver. Capacity may be lowered but cannot exceed the submitted evidence. The confirmation screen shows the decision before it is sent. Expired or incomplete evidence blocks approval; request resubmission with specific guidance instead. A driver decision never grants student approval. Unknown/conflicting responses clear private data and require queue reconciliation; do not retry blindly. Staff Back returns Home, while account recovery remains an explicit support action.

The owner has already completed authenticator enrollment. Do not ask for the QR/key/code or enroll a replacement to test the app. The live synthetic driver request remains pending with four private evidence objects; queue/application/licence viewing and expiry clearing were verified without a decision. Live approval/rejection still needs the authorized reviewer's deliberate manual action; never directly edit driver/vehicle approval rows. No new keys, deployment or service setup was needed.

## Resume an interrupted staff review

The private preview still clears within thirty seconds or on backgrounding. The app stays on the current review page and retains only non-sensitive review choices for that session. Tap Resume review to check current access and continue. If the application changed, inspect it again and repeat the checks. Leaving the review discards the draft. Unknown decision outcomes require Refresh queue; never blindly repeat an approval. Existing signed-MFA viewers were redeployed; no new configuration is needed.

## Ride foundation development checks

Migration 20261205000100 adds protected publish_ride/search_rides RPCs, rides/public-landmark pickup points and private exact-retry receipts. It was locally tested and applied to the existing development project using the authenticated CLI. There are now eleven applied development migrations (including the atomic booking follow-up); CLI migration history has not been reconciled. Do not blindly rerun migrations or db push on this project. For a fresh disposable database, apply the ordered files normally.

Run npm.cmd run check:rides with the existing ignored public Supabase configuration for ten anonymous-denial checks after the booking follow-up. For privileged read-only deployment validation, run supabase/checks/ride-publication.sql through the existing development CLI/SQL Editor; it prints six booleans only. Never enter server keys in the app or chat. The mobile ride screens, transactional bookings and maps are not connected by this migration. No MapTiler/Firebase/LiveKit setup is needed yet.

## Atomic booking validation

Migration 20261205000200 is applied to development; there are eleven applied migrations and CLI migration history remains unreconciled. Do not blindly rerun CREATE statements or db push. request_booking/accept_booking/reject_booking/cancel_booking are authenticated, owner-derived protected RPCs. Mobile ride/booking screens and scoped reconciliation reads are still follow-up work. Status returned from an exact operation retry is the current booking status.

Run npm.cmd run test:db for the isolated PGlite security/transaction regression and npm.cmd run test:db:race for actual independent-connection PostgreSQL races. The latter requires the already installed Docker engine running and the free official postgres:17.12-alpine image pinned by digest in scripts/test-booking-races.mjs. Docker may download the pinned image on first run; it remains a local test artifact. The runner creates a new network-isolated container, no host ports/mounts, bounded memory/tmpfs-only synthetic database, then removes only that container. It never reads Supabase credentials or connects to hosted data.

Run npm.cmd run check:rides with the existing ignored public configuration for ten anonymous-denial checks. supabase/checks/atomic-bookings.sql returns eight read-only deployment flags through the existing authenticated CLI/SQL Editor. The notification outbox is stored, not dispatched: no Firebase/FCM setup is needed for this task, and no push delivery is claimed. Keep server secrets out of app/chat/Git.

## Trip lifecycle and reconciliation

Migration 20261205000300 adds protected start_ride/complete_ride/cancel_ride and get_ride/list_my_trips/resolve_ride_operation. The resolver requires operation ID plus publication/booking/trip kind; it reports current state and never retries. Trip timestamp constraints and per-event notification deduplication apply. Validate with supabase/checks/trip-lifecycle.sql (seven booleans), npm.cmd run check:rides (sixteen anonymous boundaries), test:db and test:db:race (twelve real overlapping races). Migration history still requires reconciliation before db push. Mobile integration and FCM dispatch remain separate tasks.

## Test mobile rides

Home now exposes Find a ride, Offer a ride and My trips. Find uses a Pakistan departure date and public destination. Open a ride, choose a public pickup, review the agreed PKR and explicitly send a request. Pending does not reserve a seat. My trips shows current and closed entries. Approved drivers can choose a current approved vehicle, public areas/landmarks, future Pakistan departure, passenger seats and manual PKR contribution, then review and consent. Driver trip detail supports explicit accept/decline, cancel-all, start after boarding and completion when safely parked. No payment is collected in the app.

If an action is unconfirmed, use Check latest status or My trips; do not submit a new publication blindly. The app does not automatically retry writes. Sign-in stays private in the installed Android development client; no password/key/code is needed in chat. No new provider configuration or APK dependency is required for this task. Maps/routing, ranking/cost calculator and push/calls are not connected yet. Use public-landmark lists; do not enter a residential address.

The owner's approved synthetic driver passed native publication/cancellation; the test ride is cancelled and retained as history with no open test ride left. Emulator is returned Home. To exercise a real booking, privately prepare separate approved driver/passenger accounts and use their normal app sessions. Never manually edit approval/seat rows to unblock a demo. Current debug APK remains the emulator build; this is not a final physical-phone/release package.

Fuel calculator: Offer a ride > departure/seats > Estimate fuel share. Enter your estimated distance, efficiency and own fuel price; expected occupants includes you and cannot exceed offered passengers plus driver. Use this estimate then edit the final contribution if needed. Review retains assumptions for this session only. No API/key, live price or payment is involved.

Eligible ranking: development migration 20261205000400 is applied (13 total). Do not blindly db push; reconcile prior CLI-query migration history first. Read-only flags: supabase/checks/ride-matching.sql. Public denial check: npm run check:rides (17). No new server secret. MapTiler Free key is locally configured by the owner, restricted to the Android User-Agent; browser retains list fallback. Native map integration/rebuild is still pending.

Find a ride > Ride preferences enables optional pickup/time/budget ranking. Leave preferences blank or hide them for ordinary list search. No additional key is needed for ranking. Live native read-only search is verified; MapTiler Android-style/restriction probes pass, native renderer still pending.

## Native maps (MAP-01)

MapLibre React Native is pinned to 11.5.2 (MIT), GeoJSON types to 7946.0.16; the current Expo 58/RN 0.88 new-architecture stack meets its documented requirements. Add its app.json plugin and build locally; Expo Go and the previous APK cannot load this module. Use npm run android:windows -- -Mode Build -Architecture x86_64 for the emulator. Keep app data on install (-r), never clear/uninstall to work around sign-in.

The owner confirmed MapTiler Free without billing and saved the public key only in ignored .env. Restrict Allowed User-Agent to SathChalo-Academic-Android; leave HTTP origins empty for Android. The renderer applies SathChalo-Academic-Android/0.1 only to HTTPS api.maptiler.com resources. Public place search uses the same header, explicit pk country and at most five results, only on Search places. No GPS/IP geolocation, background search, private home lookup or proxy. Browser uses the landmark fallback with no tile/geocoding request; do not weaken the native restriction for localhost. Native map/log errors must never print resource URLs.

Free third-party native rendering counts API requests, with a 100,000 monthly allowance and service pause at the limit; the required unmodified MapTiler logo and data attribution remain visible/available. No auto-upgrade, card, paid routing, offline region download or billing setting is enabled. Monitor the provider dashboard and retain the manual landmark fallback. Routing and global quota controls remain unverified/open. Sources checked 5 December 2026: https://www.maptiler.com/cloud/pricing/ ; https://docs.maptiler.com/guides/developer/credentials/api-key/ ; https://maplibre.org/maplibre-react-native/docs/setup/getting-started/ ; https://maplibre.org/maplibre-react-native/docs/setup/expo/ .

Offer a ride > Public meeting points > enter a public landmark > Choose public map pin. Find a ride > Ride preferences offers the same optional pin for matching. A city/landmark search moves the map; tap a public place and explicitly Use this public pin. Editing/removing landmark names clears old pins so names cannot silently point somewhere else. Pins are optional, immutable after publication and never derived from private verification records. The existing publication RPC bounds coordinates and recommendation RPC uses only straight-line public-point proximity. Passenger ride map previews/search-map browsing are the next map slice; current ordinary DTOs intentionally omit coordinates.

MAP-01 validation is complete: live native render/public-place lookup/manual tap/pin confirmation/read-only coordinate matching pass. Native x86_64 APK installed with -r and account retained. Explicit credits include official MapTiler/OpenStreetMap links, with Android Back support. Latest Android export and exact APK digest are in TEST_REPORT. On smaller PCs use one Metro/export worker; native Windows CMake pools are 2 compile/1 link. The custom scripts/svg-transformer.cjs resolves the Babel transformer from Expo to survive nested dependency deduplication. Web/native Metro were restarted after this config change. Native ride/search map previews are still next; never expose private verification coordinates.

MAP-02: Find results > Explore pickup maps; trip > View pickup map. All stops retain text alternatives. The read-only map functions are deployed; 14 migrations total. Native preview QA awaits private approved-driver sign-in after a data-preserving cold boot. Routing entitlement probe succeeds on the current Free key, but road routing is not connected and waypoints are explicitly labelled. No new APK is required.

CHAT-01: migration 20261205000600 is applied (15 total). Owner disabled Realtime > Settings > Allow public access. Private topic is sathchalo:user:<current authenticated UUID>, event refresh, empty payload; this is only a fetch hint. Check grants via supabase/checks/private-chat.sql and anonymous denials with npm run check:chat. Do not expose realtime/private schemas through Data API or add permissive broadcast policies. No new key required. Mobile chat integration and actual two-account delivery remain open. Hard pilot caps and versioned message outbox are documented in PROJECT_STATUS.

CHAT-02: open Home > Messages in the installed Android development app or http://localhost:8083. No further client key or APK is needed. Supabase Realtime Allow public access is confirmed off. Live paired QA requires two separately authenticated, approved synthetic students in the same campus, one with approved driver/vehicle status, and a pending/confirmed booking. Use normal synthetic application submission and authorized reviewer MFA/decision; never grant approval from browser metadata or bypass review. The isolated local QA browser uses ignored .cache/browser/live-student-profile and loopback-only debugging port 9226; its app session remains memory-only. Keep passwords/MFA in the visible app, never tool output or Git.

NOTIF-01: migration 20261205000700 is applied to development; sixteen additive migrations now require CLI-history reconciliation before db push. Run npm run check:notifications for two anonymous-denial checks; supabase/checks/notifications.sql supplies six read-only metadata flags. Open the Home bell on the installed Android app. It needs the existing Supabase public configuration and private-channel setting, without another key or APK. Live synthetic pair test is completed, unblocked and closed, with zero open synthetic trips. Keep the prepared student2 account student-only and owner passwords/MFA private.

Upcoming calls setup: choose LiveKit free Build without billing, then Settings > Keys. Put LIVEKIT_URL, LIVEKIT_API_KEY and LIVEKIT_API_SECRET only in ignored .cache/supabase/livekit-secrets.env; only the URL belongs in EXPO_PUBLIC_LIVEKIT_URL. No values are committed. Current official free quota policy: https://docs.livekit.io/deploy/admin/quotas-and-limits/ ; key location: https://community.livekit.io/t/where-to-find-the-livekit-api-key-and-secret/92 ; native Expo setup: https://docs.livekit.io/transport/sdk-platforms/expo/ . No media SDK, provider secret upload or live calling is claimed by the notification task.

CALL-00 native runtime (7 December): the installed x86_64 development APK now includes pinned LiveKit/WebRTC native modules and retains sign-in. Build with scripts/android-windows.ps1 -Mode Build -Architecture x86_64 -Port 8084 after Expo prebuild when native plugins change. Native-only lazy registration keeps the web package separate, never captures media at startup and catches an older APK capability failure. Calls are not connected yet. Official Expo quickstart: https://docs.livekit.io/transport/sdk-platforms/expo/ . Owner-confirmed LiveKit Build/free configuration is validated; three server variables exist in development Supabase secrets. Never copy API signing credentials into EXPO_PUBLIC variables.

CALL-01A: development migration 20261207000100 is applied (seventeen migrations total). Run npm run check:calls for six anonymous-denial checks; supabase/checks/call-signaling.sql supplies eight metadata flags. Do not enable sathchalo_private.media_control manually: provider admission, scheduled revocation and cleanup are not connected yet. Signaling DTOs cannot join a room. The next setup installs/verifies the existing free scheduler and HTTP extension, with secrets remaining server-only.

CALL-01B supersedes that setup state: nineteen migrations are applied, both call endpoints are deployed and free scheduler/Vault setup is verified. Calling remains disabled pending media UI/integration. Read [CALLING_SETUP.md](CALLING_SETUP.md) for admission, expiring worker proofs, health checks, managed queue limits and remaining device acceptance. npm run check:calls now performs sixteen public boundary checks. Never reapply migrations or enable media to bypass missing tests.

8 December CALL-02: twenty migrations applied, including protected client setup visibility and clock/public-trip DTOs. npm run check:calls now runs seventeen public denials. Current UI/bundle is compatible with the installed development APK; no new native dependency. Calls are disabled because actual paired media acceptance failed to reach Connected. See CURRENT_REPORT.md and CALLING_SETUP.md before resuming. Keep the owner-signed test sessions private; never export SecureStore/browser credentials or tokens to reproduce the issue.

## Firebase Free setup (11 December)

See [FIREBASE_SETUP.md](FIREBASE_SETUP.md) for complete console/service-account/JSON/API steps. Owner confirmed Spark/no billing and V1 enabled. Ignored Android configuration matches pk.edu.sathchalo.app; ignored dedicated server JSON passes six structural/project checks. Its accidental double extension was corrected without exposing contents. Do not add this credential to Expo public configuration. Server upload, notification module/device registration, authenticated dispatcher/retries and live delivery remain next; setup validation does not prove push works.

## Standalone phone preview

Use [ANDROID_PREVIEW.md](ANDROID_PREVIEW.md) for the local APK, USB installation, exact checksum and test limits. Rebuild with npm run android:windows -- -Mode Build -BuildVariant Preview -Architecture arm64-v8a, then run scripts/verify-android-preview.ps1. This release-variant package bundles JS and needs neither Metro nor Expo Go; internet is still required for online features. It uses the generated test certificate, not a production signing identity. Corrected preview native-library extraction passes data-preserving signed-in Home launch. Keep generated binaries/credentials ignored. Physical-device calling and push delivery remain unfinished.

FCM-01: migration 20261211000100 is applied (21 development migrations total; reconcile CLI history before db push). npm run check:push verifies three anonymous denial boundaries; supabase/checks/push-registration.sql returns nine read-only flags. Push remains disabled. Native installation proof must be generated randomly and retained only in native SecureStore; never enter a token or proof in chat. Registration/opt-out DTOs contain only safe booleans. Dedicated FCM server JSON is locally validated but not uploaded; native module/dispatcher/delivery are next.

FCM-02A: npm run check:fcm-server performs a private local Android/server project check and fixed Google OAuth authentication only. It reads the ignored service-account file, prints fixed flags and sends zero notifications. The sender module is server-only, uses no extra dependency, and passes seven offline cases plus Deno check/lint. Do not import it into Expo. No server secret has been uploaded or worker deployed yet; queue/retry and native delivery remain next. An OAuth pass does not establish FCM send permission or device delivery.

## Stable localhost review after an unknown-module error

Run npm.cmd run web:review -- -ClearCache from the root, then open http://localhost:8083. This Windows wrapper runs the existing local Expo CLI with CI=1, one worker and localhost host; review mode disables file watching, so restart it for source changes. It restores the calling environment when it exits. A watch-mode restart with --clear alone did not fix the reported SSR module 860/961 error; stable review mode passed fresh browser and Home/sign-in/notifications HTTP 200 checks. No dependency reinstall/update was needed. The ordinary npm run web -- --port 8083 command retains authoring/hot reload. Browser reload clears its memory-only login; sign in privately again. The standalone phone APK needs neither server.

14 December operations: use npm run check:schema, check:history and check:pilot.
All 28 current migrations are recorded after metadata verification; historical
manual-application notes are superseded. Read OPERATIONS.md before applying
future migrations. Current baseline must not be replayed. Final local synthetic
recovery covers 49 identical tables; provider/binary recovery remains separate.

## Bounded packaged browser regression (28 December)

On a memory-constrained PC, use the same application as a synthetic production-
style web export rather than compiling routes during every assertion:

```powershell
$env:SATHCHALO_UI_STATIC='1'
npm.cmd run test:auth -- --workers=2
npm.cmd run test:ui
```

Run the suites sequentially. The helper exports locally with synthetic/empty
Supabase configuration, no dotenv/provider secrets, then serves read-only on
127.0.0.1. Configured tests use8092; public tests use8091. Dynamic private routes
map to their exported templates and still require application authentication.
This does not proxy API calls or bypass any access check. Hidden/traversal files
and writes are denied. It is QA hosting, not a deployment.

The one-time export has a separate startup budget; application authorization,
call expiry and request deadlines are unchanged. For a repeated run, optionally
set SATHCHALO_UI_STATIC_REUSE=1: reuse is refused if runtime app files differ from
the recorded Git source or the public/configured mode changes. Unset these task-
process flags to return to ordinary Metro development. No dependency is added.

The packaged public suite has18 production-screen cases. The nineteenth public
scenario is a development-only call layout; its production route intentionally
redirects to Welcome. Test it separately after unsetting SATHCHALO_UI_STATIC:

```powershell
$env:SATHCHALO_UI_STATIC=$null
npm.cmd run test:ui -- tests/ui/call-review.spec.ts
```

The preview keeps all caller-alignment and control assertions. Only its first
paint receives a45-second cold-compilation allowance; no app timeout changes.
