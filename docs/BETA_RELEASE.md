# SathChalo beta 0.1.0-beta.1

Candidate prepared at the owner's request on 15 December 2026. Publication is
pending checked APK/native launch and private Google sign-in acceptance.

This beta includes the approved signed-in portal, private student and separate
driver/vehicle verification, scoped MFA staff review, ride discovery/maps/hard
filters, explainable matching/contribution calculator, atomic booking/trips,
private chat, FCM, bounded foreground voice/video, ratings/reports and staff
moderation/appeal/audit/summary screens. Google sign-in now permits valid .edu.pk
email domains; it does not automatically approve student or driver access.

Google Cloud stays External/Testing with configured test users, existing free
plans and no billing. See GOOGLE_SIGN_IN_SETUP.md. Existing provisioned-account
sign-in remains available. No store fee, production rollout or main merge.

## Release checks

- Source/branch and APK checksum must be recorded after the actual build.
- ARM64 phone build, signature, 16KB ZIP alignment, versionCode2, expected
  permissions and known-server-credential absence must pass.
- Install the matching emulator ABI over the same certificate, retain app data,
  confirm standalone Home and a safe callback without reading credentials.
- Complete one allowed Google sign-in privately; record only safe acceptance
  flags, not the email/name, password, session or callback code.
- Publish only a clearly marked prerelease with the exact APK/source and
  limitations. Retain the previous preview; do not commit binaries or keys.

## Known limits

Generated test certificate: synthetic/controlled testing only, not a production
signing or institutional deployment claim. Google Testing audience restricts
who can authenticate. .edu.pk domain ownership is not proof of enrollment.

Phone/browser voice/video reception, native camera-denied audio fallback,
automatic cap and revocation are observed. Poor-network calling and repeated
received-HD/setup/chat p95 are still unverified; the final preceding emulator
video attempt ended before native Connected confirmation. No full physical
acceptance claim. Six moderate SVG/tooling advisories remain, zero high/critical
at the recorded audit. Latest online compatibility check recommends newer
baseline patches; dependency versions stay locked for the verified beta build.

Institutional identity/retention/consent policy, provider usage dashboards and
hosted Auth/Vault/Storage-binary recovery require review before real use.
Evidence deletion remains disabled. Calls/push are controlled pilot features,
with existing quotas and safety deadlines retained. See CURRENT_REPORT.md,
ACCEPTANCE.md and TEST_REPORT.md for detailed evidence.
