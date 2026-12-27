# Medium layout and branding beta.13

## 28 December final academic publication

[Download the current APK](https://github.com/Hassaan-Ahmad906/SathChalo/releases/download/v0.1.0-beta.13/SathChalo-0.1.0-beta.13-arm64.apk) | [Release notes](https://github.com/Hassaan-Ahmad906/SathChalo/releases/tag/v0.1.0-beta.13).
Application PR #3 is merged to main; the earlier README-only branch restriction
below is historical and superseded by the owner's explicit final merge request.
Fresh unit166/backend394, TypeScript/lint, hosted1188/39 and19 public/167 configured
browser scenarios pass across corrected runs; isolated recovery passes65 tables.
Phone testing is explicitly deferred, not passed. The source, checksum and
academic certificate below remain unchanged; no rebuild was needed for test/docs
closeout. See FINAL_HANDOFF.md and ACCEPTANCE.md for remaining acceptance limits.

Version **0.1.0-beta.13 / code 14**. ARM64, Android 7 / API 24+.
File: `SathChalo-0.1.0-beta.13-arm64.apk`. Size: **34,049,351 bytes**.
Source: `cdb850e5adcde6c0e0e82f45a8c85ef308f8dc90`.
SHA256: `21533E97A45ED8F0C2444068E820EC58C60D7A8AD6F0DE46A3B86BB4D2338328`.

Release build: **5m 57s**. Signature, 16 KB alignment, non-debuggable standalone
bundle, package/version, permissions and 4 known server-credential exclusions pass.
The academic test certificate matches previous builds; install over the existing
app to retain data. No new dependency, native module or permission. Existing
camera/microphone and foreground location remain; background location/location
service and storage-read permissions remain absent. No Metro or PC connection is
needed after installation.

## Presentation changes

- Medium hierarchy: 32px display, 24px title, 18px heading; readable 15px body and
  labels, 13px captions and 14px auth placeholders remain. Native font scaling stays on.
- 48px buttons/navigation, 50px fields/selectors, smaller card gaps/padding and
  medium inbox/notification/recovery rows reduce bulk. Page margins, essential
  scrolling, accessible targets, readable partner identity and video area remain.
- Approved mint Forward logo is used in shared headers, calls, proportional
  240px startup, launcher/favicon and README. Complete source artwork remains
  upright and uncropped; historical SC artwork is not an active brand reference.
- README separates the latest local APK from the older public download and
  summarizes actual student/staff flow, setup, free scope and acceptance limits.
  Owner approved publishing README only to main; application work stays develop.

## Checks and acceptance

Fresh TypeScript/lint, three targeted call/audio/layout unit checks and eleven
browser checks pass. These cover welcome/startup/reduced motion/favicon, scroll
access, light/dark sign-in, narrow portal/chat and call identity/targets. Screenshots
were inspected. Prior full 166-unit/394-backend evidence is recorded in TEST_REPORT.md;
backend/auth behavior is unchanged and those full suites were not rerun for styling.
New source commits pass redacted credential scanning.

Verified project AVD 5556 accepts the update with -r, confirms code 14 and retains
the signed-in driver. Own Ratings loads without staff controls, Requests opens
university support, and Home remains available. No private review or application
decision was performed. Fresh physical video/HD/moving-GPS/network and institutional
acceptance remain manual; see [acceptance](ACCEPTANCE.md). This is an academic,
test-signed local APK, not a production or app-store release.

The unauthenticated public APK download was independently verified on 28 December:
34,049,351 bytes and SHA256 match the checked local artifact. GitHub also reports
the matching uploaded-asset digest. Previous release assets are retained.
