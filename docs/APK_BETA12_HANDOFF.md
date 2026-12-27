# Mobile polish beta.12 (local academic build)

Version **0.1.0-beta.12 / code 13**. ARM64, Android 7 / API 24+.
Package: `pk.edu.sathchalo.app`. File: `SathChalo-0.1.0-beta.12-arm64.apk`.
Size: **34,049,207 bytes**. Source: `b6a6726db72844a65f9e674e8560842794d84402`.
SHA256: `66FAA196A12F865DCECE7450F6D71149FDC5C8CB1426C4BAE9230EC430F0D4BB`.

Release build passes in **12m 16s**. Signature, 16 KB alignment, non-debuggable
standalone bundle, architecture/package/version, permissions and 4 known server-credential
exclusions pass. The academic test certificate matches beta.6; install this APK
over the previous version to retain data. No new native module, dependency or
permission was added. Existing camera/mic and foreground location remain;
background location/location service and storage-read permissions remain absent.
Metro, Expo Go and a connection to this PC are unnecessary after installation.

## What changed

- Adaptive camera frames fit available space and portrait/landscape video without
  cropping, with a proportional self-preview and attachment-local web cleanup.
  Deep green/black call surfaces retain centered identity and reachable controls.
- Sign-in and signup use muted 14px placeholders beneath 15px labels, preserving
  comfortable 52px fields. Entry/ringing/banner motion respects reduced motion
  and pauses in background.
- Foreground message/booking banners show generic updates without private text.
  They open authorized content, deduplicate exact revisions, start/resume silently,
  and clear on background/account change/revocation. Current-chat/private-workflow/
  call overlays suppress them. Incoming calls retain explicit media consent;
  existing opt-in background FCM is unchanged.
- Commute insights summarize only returned eligible rides. Local result sorting
  and concise match reasons use existing deterministic AI-01 rules. AI-04 fuel
  assistance reuses a fresh mapped route only when all stops have pins; manual
  distance/price/contribution remain editable. No new model/provider or API fee.
- Existing synchronized maps/calendar, bookings, verification, staff fallback,
  scoped roles, profiles and ratings from beta.11 remain included.

## Validation and limits

All 166 unit tests and 394 backend tests, TypeScript/lint and 34 unique current browser
scenarios pass across the corrected runs. Final focused run 14/14 passes. Initial
test-fixture selectors/motion mock and one call navigation timeout were corrected
or rechecked without weakening app authorization. Screenshots of light/dark auth,
incoming call, generic banner and commute insights were inspected. Four source
commits pass credential scanning; final documentation is scanned separately.

The verified project AVD 5556 accepts the update with -r, confirms code 13 and
retains its signed-in synthetic driver. The own profile and Ratings load without
staff controls; Requests opens
University support and returns Home. No private review, role assignment or user
application decision was performed. Fresh two-phone video-fit/HD/weak-network,
moving-GPS and institutional acceptance remain manual; see [acceptance limits](ACCEPTANCE.md). These
layout/browser checks do not establish decoded physical video or p95 performance.

Main and the public beta.6 release are unchanged. This APK is local, test-signed
academic beta material, with no new tag, public upload or production certification.
