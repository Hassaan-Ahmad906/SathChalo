# SathChalo current development report

Updated 15 December 2026 (Asia/Karachi). All approved MVP modules are implemented.
This is a test-signed controlled Android beta; final physical-device,
performance and institutional deployment acceptance remain. See
[acceptance matrix](ACCEPTANCE.md) and [test report](TEST_REPORT.md).

## Published beta

**[Download 0.1.0-beta.1](https://github.com/Hassaan-Ahmad906/SathChalo/releases/download/v0.1.0-beta.1/SathChalo-0.1.0-beta.1-arm64.apk)**
([release notes](https://github.com/Hassaan-Ahmad906/SathChalo/releases/tag/v0.1.0-beta.1)).
Source a17b9d2, Android versionCode2, 33,677,024 bytes; SHA256
5CEE5523344D9B7FF90C2A7D8497B7DBC72C735F961F426347C673C254C43D55.
Public download hash/size match the verified local APK. Signature, alignment,
permissions/known-server-key checks and same-certificate update pass. Native
Home restores with data retained after recovering the emulator installer;
this launch check uses ARM translation, not matching-ABI media/performance.
Actual university Google sign-in reaches Home privately on the PC. Trusted
identity/no automatic approval or staff role audited; direct signup denied403.
Google remains External/Testing. See [beta guide](BETA_RELEASE.md).

## Completed application

| Area | Implemented and observed | Remaining acceptance |
| --- | --- | --- |
| Account/UI | Home after sign-in, comfortable spacing, readable controls, hidden scroll indicators, light/dark/system, secure restoration/logout; live .edu.pk Google sign-in and provisioned fallback | Final phone Google/accessibility/regression |
| Verification | Encrypted private student evidence; separate driver/licence/vehicle approval; scoped signed-TOTP review and synthetic native approvals | Broader renewal/revocation and rejection/resubmission rehearsal |
| Rides/maps/matching | Public landmarks/pins, map/list fallback, hard filters, explainable ranking/fuel estimate, atomic seats and trip history | Final two-account phone regression; no live GPS/road-routing claim |
| Chat | Private authorized messages, unread/history/block; actual Android/browser exchange and driving/closed read-only states | Repeated physical delivery/recovery latency measurements |
| Push | Actual FCM background receipt and generic authenticated tap; native denial/inbox fallback and explicit opt-in/opt-out | Physical rotation/logout and quota-outage regression |
| Calls | Real Redmi/browser audio/video reception; native automatic cap and live revocation; matching-ABI camera-denied audio fallback; proactive in-place audio choice | Final phone routing/permissions/weak-network and repeated setup/received-HD measurements |
| Feedback/staff | Completed-trip rating/report, moderation/appeals and staff/audit screens; actual private-MFA report dismissal and privacy-preserving campus overview | Broader physical negative/restriction cases |
| Operations | Synthetic recovery, deployed private 30-day evidence worker/holds/leases/pause guard; deletion disabled | Institutional policy, provider dashboards and hosted Auth/Vault/Storage-binary recovery |

## Retained preceding preview

`SathChalo-0.1.0-preview-arm64.apk`, **33,622,361 bytes**. SHA256:

```text
4C51E8C95969CCBC19C48108E707B91FA09984C0DED578FE41B43C6D08B9D878
```

Source **d4e0368** includes all MVP modules and AUTH-07/CALL-08/CALL-09/CALL-11.
Latest fix exposes the existing explicit audio choice throughout connected
video, before a network warning. Build **2m12s**, 933 tasks / 58 executed;
bundled code **5,274,764 bytes**. Signature, 16 KB ZIP alignment, expected ARM64
package/API24/permissions and absence of three configured server credentials
pass. This is a generated test certificate, with the same certificate used
for earlier data-preserving updates. The root artifact is exclusively ARM64;
the emulator package is separate. Current phone installation is not confirmed.
See [installation/rebuild guide](ANDROID_PREVIEW.md).

## Tests and live evidence

- Full client **118/118**, TypeScript/lint and latest focused call browser
  **2/2** pass. Latest complete call browser suite is **10/10**. The new
  component-render regression fails before the proactive-choice fix and passes
  after it; ringing, voice and already-audio states remain excluded.
- Latest complete backend **304/304**, prior real PostgreSQL races **38/38**
  plus two new Google races, hosted schema **999/999**, history **29/29**, and
  synthetic recovery with **52 identical tables** pass. Google admission is
  separate from protected student/driver/staff authorization.
- Genuine Android driver accepts, starts and completes a trip; passenger sees
  confirmation, Completed in History, saves one 5-star rating and a clearly
  synthetic private report. Driving pauses communication; completed chat is
  read-only. Read-only audit confirms one rating and the completed records.
- Existing reviewer completes MFA privately, dismisses only that synthetic
  report and opens campus overview. Seven hosted audit flags confirm reviewer,
  decision/audit, unchanged account status and no warning/restriction. Small
  demand groups are suppressed. No new role or account privilege was assigned.
- Matching-ABI native camera denial shows Permission needed without capture;
  explicit Continue with audio connects **both** clients. Two tickets issued,
  caller ends at 31 seconds. Original permission grants/flags restored. This
  supersedes the earlier inconclusive AVD fallback.
- During a verified native outage, PC sends one synthetic checkpoint. Original
  observer used the wrong RPC name and timed out; no resend. After restoration,
  native UI and database each show exactly one message. Functional recovery is
  observed; no recovery/chat latency is inferred from that follow-up.
- Native notification denial retains inbox; explicit On then Off leaves zero
  active registrations. No new push was needed for the final call UI change.

## Media limits

Actual Redmi/browser sample receives 46 frames at **360 x 640**, playable audio
and zero packet loss. Owner confirms phone video and later hearing the PC tone
in a voice call. PC mute/unmute/end and provider cleanup pass. These are short
phone/browser samples, not two physical Android devices, received HD or p95.

Native/browser cutoff occurs **270 seconds after acceptance** (263 from
connected UI), backend reason limit, two tickets and cleanup. A client end
receipt also exists; no worker-only claim. Live authenticated block revokes both
clients/provider room; explicit unblock does not resurrect media. The block
used a programmatic event on an existing chat control under the call modal,
not a reachable physical in-call control.

Earlier numeric AVD **128 kbps / 80–400 ms** test starts both UIs connected and
decodes 16 native frames at 180 x 320, then ends safely before the SDK warning.
It is not a passed adaptive-quality/fallback or HD target. CALL-11 makes audio
choice available proactively without changing room authorization or deadlines.
Final rebuilt integration outcome is recorded in TEST_REPORT.md.

Final d4e0368 trial issues two tickets and confirms both provider identities;
it ends safely at 21 seconds before native Connected confirmation. The test
stops before applying the weak profile, so proactive fallback under bandwidth
loss is **unverified**. No more optional call attempts. All **29** rooms across
both synthetic fixtures are absent, with zero active calls. Wi-Fi/mobile data
on, full speed/zero delay, original grants and screen1 restored; host mic off.

Final aggregate snapshot: **4 accounts, 2 profiles, 9 rides, 6 bookings, 14
evidence objects / 281,091 bytes**, database 19,265,203 bytes; zero active push
devices. Calls use **37/60** monthly invitations, above 50% review and below the
48-invitation discretionary pause. Provider downstream dashboards still need
owner review; no billing or resource plan changed.

## Handoff controls

Stable PC review: **http://localhost:8083**. Web authentication is memory-only;
native sessions use SecureStore. Supabase Free, MapTiler Free, LiveKit Build and
Firebase Spark/no billing remain confirmed. Calls/push are for controlled
synthetic pilot testing only; disable outside it. Evidence deletion stays off.

Full-history credential scan at **a17b9d2: 92 commits, zero leaks**, using only
the existing exact reviewed prose fingerprints. Six moderate SVG/tooling
advisories remain; zero high/critical, trusted bundled SVG only.

Completed work is pushed to `develop`; `main` remains **254408e**, PR #1 remains
draft. Preserve the owner's unrelated `docs/SUPABASE_VERIFICATION_SETUP.md`
edit. Do not label this a production release or claim unmeasured HD/p95 targets.
