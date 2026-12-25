# Calendar beta.9 (local academic test build)

Version0.1.0-beta.9/code10; package`pk.edu.sathchalo.app`, ARM64/API24+.
Checked artifact:`SathChalo-0.1.0-beta.9-arm64.apk`,33,965,099 bytes.
Source:`f8bc92a0249be10dba6e4e39a502ecddb3e471d0`.
SHA256:`EE12DA033BE3699AEE2976C66F3A85FF4B06FD16E7B5AD0EFD9ABF04D8E5EC08`.
Build8m18s,933 tasks/45 executed/888 up-to-date, exit0. Signature/16KB alignment,
non-debuggable5,444,872-byte standalone bundle, ARM64/API24/package/version and
four known server-credential absence checks pass. Certificate matches beta.6.
Foreground location/camera/microphone retained; background/location-service/
storage-read permissions absent. Install-r on the preserved Medium_Phone_API_37.0 task AVD succeeds; installed
code10 verified, synthetic driver session retained. Cold launch2349ms is one
observation. Native next-month selection confirms15/01/2027; changing to20th then
hardware Back preserves15th. Dark calendar inspected; returned Home without
searching/publishing a ride. Current localhost root and rides return200.

Adds a shared modern calendar to ride search/posting, driving-licence expiry,
student reviewer validity and staff assignment expiry. Month/year navigation,
selected/today styling, confirm/cancel,48dp touch targets, light/dark appearance
and narrow-screen date list with fixed navigation. Typed entry remains available.
Pakistan civil dates and leap years are handled without timezone conversion;
existing formats, server validation and approval requirements are retained.
No new dependencies, native modules, permissions, service settings or fees.

Validation: TypeScript/lint, full unit151/151;13 relevant browser regressions
and final six calendar cases pass. Covers licence selection without submission,
ISO reviewer dates without bypassing checks and bounded staff expiry. Grid and
320px dark list visually inspected. Artifact and native interaction checks pass.

beta.8 remains available. No public release/tag/upload or main merge is implied.
Use the same generated academic test certificate and install over the preceding
build without clearing app data. Existing physical GPS/permission acceptance and
dependency advisories remain in the prior handoff and TEST_REPORT.md.
