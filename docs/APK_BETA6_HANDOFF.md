# Beta.6 Android handoff

[Download the APK](https://github.com/Hassaan-Ahmad906/SathChalo/releases/download/v0.1.0-beta.6/SathChalo-0.1.0-beta.6-arm64.apk) · [GitHub prerelease](https://github.com/Hassaan-Ahmad906/SathChalo/releases/tag/v0.1.0-beta.6)

Published 22 December 2026 for controlled academic testing. Install over the
preceding beta to retain app data. Internet is required; Metro, Expo Go and a
connection to this PC are unnecessary. The local file has the same filename in
the project root. Earlier APKs are retained.

| Property | Checked value |
| --- | --- |
| Version | `0.1.0-beta.6`, Android versionCode `7` |
| Package | `pk.edu.sathchalo.app` |
| Architecture / minimum Android | ARM64 / Android 7, API 24 |
| Source | `4008a3e5ae80e12df8b3f2b75fc36de7a8a65dab` on `develop` |
| File | `SathChalo-0.1.0-beta.6-arm64.apk` |
| Size | 33,776,464 bytes |
| SHA256 | `F937FF952F41BAC33A5BAE9D9BB3AC7F16F3FF6F027A044355375155468E9B8A` |
| Bundled code | 5,362,088 bytes; standalone, non-debuggable release variant |
| Build | 5m21s, 933 tasks / 45 executed |
| Signing | Generated test certificate matching the preceding APK; not production signing |

## Included update

Forgot password? now accepts an emailed numeric code and a new SathChalo
password. Recovery uses an isolated temporary session, clears it after the
attempt and returns to normal sign-in. It never opens the portal using that
temporary session. A Google-origin account may set its SathChalo password this
way; the Google password remains unchanged and Google sign-in remains available.

This version also improves expired-code/partial-session cleanup and supplies
six matching email subjects and HTML bodies. Confirm Signup and Reset Password
use `{{ .Token }}`. The four unused email flows have notification-only templates;
they are not newly implemented features. See [audit](AUTH_AUDIT.md) and
[templates](AUTH_EMAIL_TEMPLATES.md) for exact dashboard steps.

The existing national directory/campus signup, approved mobile UI, university
Google/email login, private student evidence, separate driver/vehicle approval,
rides/maps/atomic booking, private chat/FCM/foreground calls, feedback and scoped
staff workflows are included. Signing in opens Home; current approval, campus
authorization and staff MFA still protect their respective features.

## Validation

24 December PC completion: full authenticated browser127/133 initially, then
13/13 corrected affected checks pass, covering all6 failures and all133 unique
scenarios across runs. Fresh TypeScript/lint and56 hosted anonymous boundaries
pass. Changes are test fixtures/expectations and documentation only; app/backend
source and this APK are unchanged. No new phone/inbox acceptance is claimed.

- Final rerun: **131/131 unit tests**, **320/320 backend tests** and **14/14
  affected authentication browser tests**, plus TypeScript and lint. The browser
  run took 3.5 minutes with a 60-second per-test budget and supersedes the earlier
  partial run. These are synthetic/local checks, not phone acceptance.
- APK signature, 16KB ZIP alignment, package/API/ABI/permissions and standalone
  bundle pass. Three configured server credentials are absent from the bundle;
  this is a check of known local keys, not every possible secret.
- Pre-release history scan: 113 commits / 3.84 MB, no findings. App/server secret
  files and generated APKs remain ignored in Git.
- Prior data-preserving AVD update verifies versionCode 7 and restored signed-in
  Home; screenshot inspected. ARM translation on x86 proves launch only.
- Owner privately confirms live PC numeric reset delivery, password update and
  new-password Home, including a Google-origin account. No code or password was
  collected by the agent.
- Public release tag/source, asset size and GitHub server digest match the
  checked artifact. On24 December, complete public-download verification also
  passes:33,776,464 bytes and SHA256 match. A validated1,048,576-byte public
  range was retained; native resumable download fetched the remaining32,727,888
  bytes with HTTP206. The complete downloaded file was hashed independently.
  This supersedes the earlier120/240-second incomplete transfer attempts;
  no APK was rebuilt or release asset replaced.

## Remaining acceptance

1. Complete fresh unused-address university signup/inbox confirmation and
   physical-phone OTP/reset; privately verify old-password rejection and the
   actual live OTP expiry/redirect allowlist. An already registered account is
   not a fresh signup test. Keep email confirmation enabled.
2. Finish broader physical controls/permissions, weak-network behavior and
   repeated chat/call p95 and received-HD measurements. Earlier real phone audio,
   video and Google success are recorded separately; no full HD target pass is
   claimed. No new calls or push events were generated for this release.
3. Confirm institutional enrollment authority, published reviewer work contacts,
   provider quota dashboards and retention/recovery policy before real use.
   Evidence deletion remains disabled. Staff test assignments retain their
   existing expiry; this release does not extend or grant roles.

Keep free/no-billing plans, synthetic evidence and the 30-account/50-ride/
100-booking pilot. Calls are capped at five minutes with no recordings. This
prerelease remains for academic testing. The owner subsequently authorized
promoting the project to `main` through PR #1 on22 December; this does not
authorize store/production deployment. Personalization, recurring rides, payments, live GPS, recordings and
profile-photo upload remain outside the approved MVP.
