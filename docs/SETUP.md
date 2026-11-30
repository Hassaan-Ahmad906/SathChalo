# Setup and secure configuration

Last checked: 30 November 2026 (Asia/Karachi). The Expo app dependencies are installed and locked. No backend/cloud service project has been created by this setup task; the private GitHub repository is configured.

## 1. Agree the repository

The user authorized creation of a new private repository: https://github.com/Hassaan-Ahmad906/SathChalo. Use develop, with pull requests into main after the initial shared baseline. Inspect current local/remote state before each task.

Existing Windows Git Credential Manager authentication was verified and used to create the private repository. Git network commands require access to the Windows credential store in this managed environment; an ordinary sandboxed credential lookup failed and the authorized elevated lookup succeeded. No credential was printed or saved in the workspace. Do not paste a password, personal access token or SSH private key into chat.

If creating the repository yourself, create a private repository on GitHub, keep it empty when there is no existing code, and send only its URL. Do not create a second repository when one already exists. Local source and remote access will be checked before the first commit/push.

## 2. Install the local Android toolchain

This is the next required user setup step. The entry UI can already be viewed on the PC with npm.cmd run web. To compile the Android app, complete the Android Studio first-run wizard, install the selected SDK platform/tools, then make JDK 17 and adb available. No backend API key is needed for this step.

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

MapLibre v11 requires the new architecture and [its native setup](https://maplibre.org/maplibre-react-native/docs/setup/expo/). [LiveKit's Expo integration](https://docs.livekit.io/transport/sdk-platforms/expo/) requires native packages, config plugins and WebRTC initialization. Expo Go cannot validate these integrations.

After scaffolding, appropriate checks include TypeScript, lint, Expo dependency validation/doctor and a local native development build using npx expo run:android. Use project scripts when available. Report separately what was checked in Node and what actually ran on Android.

## 4. Configure services only at their integration milestone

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

- [x] UI approval recorded with Figma baseline.
- [x] Node, npm, Git and Java inspected.
- [x] Private repository created, branch policy recorded and baseline pushed.
- [ ] Android Studio/SDK/JDK 17 ready and device recognized.
- [ ] Android package ID recorded before OAuth/Firebase setup.
- [x] Dependency versions locked; Node/browser checks available.
- [ ] Native Android build proven.
- [ ] Supabase free eligibility, auth and private policies verified.
- [ ] Restricted MapTiler key, attribution and routing entitlement verified.
- [ ] LiveKit free eligibility, tokens, limits and two-phone media verified.
- [ ] Firebase Spark and FCM configured and measured, or blocker recorded.
- [ ] Quota dashboard and 50%/80% guardrails recorded for each integration.

## Synthetic pilot data

Only fictional identities and documents. Document uploads must remain readable after compression to at most 500 KB. Keep identity, vehicle and message data out of source control. Current avatars are initials; adding profile-photo uploads requires an explicit scope/design decision.
