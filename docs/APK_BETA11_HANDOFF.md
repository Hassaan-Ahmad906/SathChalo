# University operations beta.11 (local academic build)

Version **0.1.0-beta.11 / code 12**. ARM64, Android 7 / API24+.
Package: `pk.edu.sathchalo.app`. File: `SathChalo-0.1.0-beta.11-arm64.apk`.
Size: **34,030,715 bytes**. Source: `6c7d23f488c93604ca474368984bb265602c6d83`.
SHA256: `DFEDF1B4D39B7737908DE318AE77D7D339B282F7D6A3AE442E933125A178CB53`.

Successful local release build: **12m49s**,933 tasks,45 executed,888 up to date.
Memory pressure slowed optimization; the task AVD was paused without a wipe.
An earlier shell-quoting error prevented the metadata bump; that pre-package
attempt was stopped, corrected and replaced by this successful code12 build.
Previous versioned APKs were not overwritten.

Signature,16KB alignment, non-debuggable5,510,488-byte standalone bundle,
ARM64/API24/package/version and four known server-credential exclusions pass.
The generated academic signing certificate matches beta.6. Existing camera,
microphone and foreground location permissions remain. No background location,
location foreground service, storage-read or new dependency/native module.
Metro, Expo Go and a PC connection are unnecessary for the installed APK.

Adds reviewer -> assigned-campus coordinator -> system-administrator fallback,
with unchanged MFA/evidence/manual approval rules. Separate university coverage,
member and team portals show actual queues, roles, ratings, vehicles and trip
counts. Reasoned restrictions/revocations preserve history and cannot renew
approval. Coordinators manage campus reviewers; administrators manage campus
reviewer/coordinator assignments. Students get a read-only ride profile and
direct access to published university support contacts. Existing maps/calendar
and communication workflows are retained. See STAFF_OPERATIONS.md for exact
permissions, boundaries and the escalation flow.

Final backend394/394, unit159/159, TypeScript/lint/four Deno entrypoints pass.
Seven actual staff SQL races and29 unique browser scenarios across the corrected
runs pass; final coverage2/2 passes. Hosted schema1188/1188/history39/39,
20 metadata flags and17 staff access-denial probes pass. No real student approval,
staff assignment, live Auth/SMTP/billing or service-secret setting changed.

Install over the preceding version without uninstalling or clearing app data.
Data-preserving task AVD install/code12/launch passes. Existing driver Home
is retained; actual native own-profile loading, absence of staff controls and
Requests contact -> university support -> Home navigation pass. One cold start
was4,085ms, not a p95 measurement. No application mutation or private MFA action. Fresh private staff multi-role and physical-device acceptance remains
manual; browser fixtures do not prove actual institutional review or phone UX.
Other moving-phone/GPS/media/network limits remain in ACCEPTANCE.md.

This is a checked local artifact with an academic test certificate. No tag,
public upload, store release or main merge is implied. Beta.10 is preserved.
